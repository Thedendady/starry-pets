import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  FAMILY_SYNC_TABLE,
  getLocalSyncUpdatedAt,
  getStoredFamilySyncCode,
  getSyncDeviceId,
  isSupabaseConfigured,
  saveStoredFamilySyncCode,
  setLocalSyncUpdatedAt,
  supabase,
} from './supabase';
import { useGameStore } from '../store/useGameStore';
import type { GameState } from '../types/game';

interface FamilySyncRow {
  family_code: string;
  state_json: Partial<GameState> | null;
  updated_at: string;
  device_id: string;
}

const UPLOAD_DEBOUNCE_MS = 800;

let initialized = false;
let activeChannel: RealtimeChannel | null = null;
let unsubscribeStore: (() => void) | null = null;
let uploadTimer: number | null = null;
let isApplyingRemote = false;
let pendingUpload = false;
let lastKnownPayloadJson = '';
let currentFamilyCode = getStoredFamilySyncCode();

/** 저장 데이터에 실질적 진행 기록이 있는지 판별 (최초 연동 시 새 게임이 기존 데이터를 덮어쓰지 않도록 보호) */
function hasMeaningfulProgress(payload: Partial<GameState> | null | undefined): boolean {
  if (!payload) return false;
  if ((payload.totalProblemsSolved ?? 0) > 0) return true;
  if ((payload.stars ?? 0) > 15) return true;
  if (Array.isArray(payload.pets) && payload.pets.length > 1) return true;
  if (Array.isArray(payload.pets) && payload.pets.some((p) => (p.exp ?? 0) > 0 || p.stage !== 'egg')) return true;
  if (Array.isArray(payload.equipmentInventory) && payload.equipmentInventory.length > 0) return true;
  if (Array.isArray(payload.ownedDecorIds) && payload.ownedDecorIds.length > 4) return true;
  if ((payload.highestStageCleared ?? 0) > 0) return true;
  return false;
}

function parseTimestamp(iso: string | null | undefined): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function getCurrentPayloadJson(): { payload: Record<string, unknown>; json: string } {
  const payload = useGameStore.getState().getSyncPayload();
  return { payload, json: JSON.stringify(payload) };
}

function applyRemoteSnapshot(remoteState: Partial<GameState>, remoteUpdatedAt: string) {
  isApplyingRemote = true;
  try {
    const ok = useGameStore.getState().applyCloudState(remoteState);
    if (ok) {
      setLocalSyncUpdatedAt(remoteUpdatedAt);
      lastKnownPayloadJson = getCurrentPayloadJson().json;
      pendingUpload = false;
      useGameStore.getState().setCloudSyncMeta({
        status: 'synced',
        lastSyncedAt: remoteUpdatedAt,
      });
    }
  } finally {
    isApplyingRemote = false;
  }
}

/** 현재 로컬 스냅샷을 Supabase에 upsert */
async function uploadCurrentState(familyCode: string): Promise<boolean> {
  if (!supabase || !isSupabaseConfigured) {
    useGameStore.getState().setCloudSyncMeta({ status: 'offline' });
    return false;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    pendingUpload = true;
    useGameStore.getState().setCloudSyncMeta({ status: 'offline' });
    return false;
  }

  useGameStore.getState().setCloudSyncMeta({ status: 'syncing' });
  const { payload, json } = getCurrentPayloadJson();
  const nowIso = new Date().toISOString();
  const deviceId = getSyncDeviceId();

  try {
    const { error } = await supabase
      .from(FAMILY_SYNC_TABLE)
      .upsert(
        {
          family_code: familyCode,
          state_json: payload,
          updated_at: nowIso,
          device_id: deviceId,
        },
        { onConflict: 'family_code' },
      );

    if (error) {
      pendingUpload = true;
      useGameStore.getState().setCloudSyncMeta({ status: 'offline' });
      return false;
    }

    lastKnownPayloadJson = json;
    setLocalSyncUpdatedAt(nowIso);
    pendingUpload = false;
    useGameStore.getState().setCloudSyncMeta({
      status: 'synced',
      lastSyncedAt: nowIso,
    });
    return true;
  } catch {
    pendingUpload = true;
    useGameStore.getState().setCloudSyncMeta({ status: 'offline' });
    return false;
  }
}

/** 앱 시작 또는 코드 변경 시 원격 최신 state_json 조회 및 updated_at 최신 우선 병합 */
async function pullAndMerge(familyCode: string): Promise<void> {
  if (!supabase || !isSupabaseConfigured) {
    useGameStore.getState().setCloudSyncMeta({
      status: 'offline',
      familyCode,
    });
    return;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    useGameStore.getState().setCloudSyncMeta({
      status: 'offline',
      familyCode,
    });
    return;
  }

  useGameStore.getState().setCloudSyncMeta({
    status: 'syncing',
    familyCode,
  });

  try {
    const { data, error } = await supabase
      .from(FAMILY_SYNC_TABLE)
      .select('family_code, state_json, updated_at, device_id')
      .eq('family_code', familyCode)
      .maybeSingle<FamilySyncRow>();

    if (error) {
      useGameStore.getState().setCloudSyncMeta({ status: 'offline' });
      return;
    }

    // 1) 클라우드에 아직 데이터가 없으면(최초 연동) 기존 로컬 데이터를 클라우드로 자동 업로드
    if (!data || !data.state_json || typeof data.state_json !== 'object') {
      await uploadCurrentState(familyCode);
      return;
    }

    const remoteMs = parseTimestamp(data.updated_at);
    const localIso = getLocalSyncUpdatedAt();
    const localMs = parseTimestamp(localIso);
    const localPayload = useGameStore.getState().getSyncPayload() as Partial<GameState>;
    const localHasProgress = hasMeaningfulProgress(localPayload);
    const remoteHasProgress = hasMeaningfulProgress(data.state_json);

    // 2) updated_at 최신 우선 병합 (단, 클라우드가 빈 새 게임이고 로컬에 진행도가 있으면 로컬 보존 업로드)
    if (!remoteHasProgress && localHasProgress) {
      await uploadCurrentState(familyCode);
      return;
    }

    if (remoteMs > localMs || (!localHasProgress && remoteHasProgress)) {
      applyRemoteSnapshot(data.state_json, data.updated_at);
    } else if (localMs > remoteMs) {
      await uploadCurrentState(familyCode);
    } else {
      lastKnownPayloadJson = getCurrentPayloadJson().json;
      useGameStore.getState().setCloudSyncMeta({
        status: 'synced',
        lastSyncedAt: data.updated_at,
      });
    }
  } catch {
    useGameStore.getState().setCloudSyncMeta({ status: 'offline' });
  }
}

/** 기존 Realtime 채널 정리 */
function teardownRealtimeChannel() {
  if (activeChannel && supabase) {
    void supabase.removeChannel(activeChannel);
  }
  activeChannel = null;
}

/** Supabase Realtime 구독으로 타 기기 변경 사항 즉시 반영 */
function subscribeRealtime(familyCode: string) {
  teardownRealtimeChannel();
  if (!supabase || !isSupabaseConfigured) return;

  const myDeviceId = getSyncDeviceId();
  activeChannel = supabase
    .channel(`starry-pets-sync:${familyCode}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: FAMILY_SYNC_TABLE,
        filter: `family_code=eq.${familyCode}`,
      },
      (payload) => {
        const nextRow = payload.new as FamilySyncRow | undefined;
        if (!nextRow || !nextRow.state_json) return;
        // 현재 기기가 방금 업로드한 에코 이벤트는 무시 (무한 루프 차단)
        if (nextRow.device_id === myDeviceId) return;

        const remoteMs = parseTimestamp(nextRow.updated_at);
        const localMs = parseTimestamp(getLocalSyncUpdatedAt());
        if (remoteMs >= localMs) {
          applyRemoteSnapshot(nextRow.state_json, nextRow.updated_at);
        }
      },
    )
    .subscribe((status) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        useGameStore.getState().setCloudSyncMeta({ status: 'offline' });
      }
    });
}

/** 800ms 디바운스 자동 업로드 예약 */
function scheduleDebouncedUpload() {
  if (typeof window === 'undefined') return;
  if (uploadTimer !== null) {
    window.clearTimeout(uploadTimer);
  }
  pendingUpload = true;
  if (supabase && isSupabaseConfigured) {
    useGameStore.getState().setCloudSyncMeta({ status: 'syncing' });
  }
  uploadTimer = window.setTimeout(() => {
    uploadTimer = null;
    void uploadCurrentState(currentFamilyCode);
  }, UPLOAD_DEBOUNCE_MS);
}

function handleOnline() {
  if (!supabase || !isSupabaseConfigured) return;
  if (pendingUpload) {
    void uploadCurrentState(currentFamilyCode);
  } else {
    void pullAndMerge(currentFamilyCode);
  }
  subscribeRealtime(currentFamilyCode);
}

function handleOffline() {
  useGameStore.getState().setCloudSyncMeta({ status: 'offline' });
}

/**
 * 클라우드 양방향 동기화 초기화 (App 마운트 시 1회 호출)
 * - 환경변수 미설정 시 오류 없이 localStorage 단독(오프라인 대기) 모드로 안전 동작
 */
export function initCloudSync(): () => void {
  if (typeof window === 'undefined') return () => {};
  currentFamilyCode = getStoredFamilySyncCode();
  useGameStore.getState().setCloudSyncMeta({
    familyCode: currentFamilyCode,
    status: isSupabaseConfigured ? 'syncing' : 'offline',
  });

  if (initialized) {
    return () => {};
  }
  initialized = true;
  lastKnownPayloadJson = getCurrentPayloadJson().json;

  // Zustand 상태 변경 구독 -> 800ms 디바운스 클라우드 자동 저장
  unsubscribeStore = useGameStore.subscribe(() => {
    if (isApplyingRemote) return;
    const { json } = getCurrentPayloadJson();
    if (json === lastKnownPayloadJson) return;
    lastKnownPayloadJson = json;
    setLocalSyncUpdatedAt(new Date().toISOString());

    if (!supabase || !isSupabaseConfigured) {
      useGameStore.getState().setCloudSyncMeta({ status: 'offline' });
      return;
    }
    scheduleDebouncedUpload();
  });

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);

  if (supabase && isSupabaseConfigured) {
    void pullAndMerge(currentFamilyCode).finally(() => {
      subscribeRealtime(currentFamilyCode);
    });
  }

  return () => {
    if (uploadTimer !== null) {
      window.clearTimeout(uploadTimer);
      uploadTimer = null;
    }
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
    teardownRealtimeChannel();
    if (unsubscribeStore) {
      unsubscribeStore();
      unsubscribeStore = null;
    }
    initialized = false;
  };
}

/** 부모 모드에서 가족 동기화 코드 변경 시 즉시 저장·병합·재구독 */
export async function changeFamilySyncCode(rawCode: string): Promise<string> {
  const normalized = saveStoredFamilySyncCode(rawCode);
  currentFamilyCode = normalized;
  useGameStore.getState().setCloudSyncMeta({ familyCode: normalized });

  if (uploadTimer !== null) {
    window.clearTimeout(uploadTimer);
    uploadTimer = null;
  }

  if (supabase && isSupabaseConfigured) {
    await pullAndMerge(normalized);
    subscribeRealtime(normalized);
  } else {
    useGameStore.getState().setCloudSyncMeta({ status: 'offline' });
  }
  return normalized;
}

/** 부모 모드 수동 즉시 동기화 */
export async function triggerManualCloudSync(): Promise<boolean> {
  if (!supabase || !isSupabaseConfigured) {
    useGameStore.getState().setCloudSyncMeta({ status: 'offline' });
    return false;
  }
  if (pendingUpload) {
    return uploadCurrentState(currentFamilyCode);
  }
  await pullAndMerge(currentFamilyCode);
  return useGameStore.getState().cloudSyncStatus === 'synced';
}
