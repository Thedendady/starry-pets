import {
  ALL_BACKUP_RECORD_KEYS,
  fetchBackupRecords,
  isSupabaseConfigured,
  loadLocalBackupMeta,
  saveLocalBackupMeta,
  upsertBackupRecord,
  type BackupRecordKey,
} from './supabase';
import { useGameStore } from '../store/useGameStore';
import type { GameState } from '../types/game';

/** 온라인 자동 백업 디바운스 지연 (1초) */
const BACKUP_DEBOUNCE_MS = 1000;

let initialized = false;
let unsubscribeStore: (() => void) | null = null;
let backupTimer: number | null = null;
let isApplyingRestore = false;
let isFlushing = false;
let lastSnapshots: Partial<Record<BackupRecordKey, string>> = {};

function isNavigatorOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

function parseTimestamp(iso: string | null | undefined): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

/** 프로필 스냅샷에 실질적 진행 기록이 있는지 판별 (빈 원격 데이터가 기존 로컬 진행을 덮지 않도록 보호) */
function hasMeaningfulProgress(payload: Record<string, unknown> | null | undefined): boolean {
  if (!payload) return false;
  const p = payload as Partial<GameState>;
  if ((p.totalProblemsSolved ?? 0) > 0) return true;
  if ((p.stars ?? 0) > 15) return true;
  if (Array.isArray(p.pets) && p.pets.length > 1) return true;
  if (Array.isArray(p.pets) && p.pets.some((pet) => (pet.exp ?? 0) > 0 || pet.stage !== 'egg')) {
    return true;
  }
  if (Array.isArray(p.equipmentInventory) && p.equipmentInventory.length > 0) return true;
  if (Array.isArray(p.ownedDecorIds) && p.ownedDecorIds.length > 4) return true;
  if ((p.highestStageCleared ?? 0) > 0) return true;
  return false;
}

/** 현재 스토어의 record_key별 JSON 문자열 스냅샷 갱신 */
function captureCurrentSnapshots(): Partial<Record<BackupRecordKey, string>> {
  const store = useGameStore.getState();
  const next: Partial<Record<BackupRecordKey, string>> = {};
  for (const key of ALL_BACKUP_RECORD_KEYS) {
    const payload = store.getBackupRecordPayload(key);
    if (payload) {
      next[key] = JSON.stringify(payload);
    }
  }
  return next;
}

/** 미백업 상태(pendingBackup=true)의 변경된 record_key만 Supabase에 즉시 upsert */
export async function flushPendingBackups(): Promise<boolean> {
  if (!isSupabaseConfigured || !isNavigatorOnline()) return false;
  if (isFlushing) return false;

  const startMeta = loadLocalBackupMeta();
  if (!startMeta.pendingBackup || startMeta.dirtyKeys.length === 0) {
    useGameStore.getState().setPendingBackup(false);
    return true;
  }

  isFlushing = true;
  const uploadedAtByKey: Partial<Record<BackupRecordKey, string>> = {};
  const failedKeys = new Set<BackupRecordKey>();

  try {
    const store = useGameStore.getState();

    for (const key of startMeta.dirtyKeys) {
      const payload = store.getBackupRecordPayload(key);
      if (!payload) continue;
      const updatedAt = startMeta.updatedAtByKey[key] ?? new Date().toISOString();
      const ok = await upsertBackupRecord(key, payload, updatedAt);
      if (ok) {
        uploadedAtByKey[key] = updatedAt;
      } else {
        failedKeys.add(key);
      }
    }

    // 업로드 도중 발생한 신규 변경분이 유실되지 않도록 최신 로컬 메타를 기준으로 잔여 dirtyKeys 산출
    const latestMeta = loadLocalBackupMeta();
    const mergedUpdatedAt = { ...latestMeta.updatedAtByKey };
    const remainingDirty: BackupRecordKey[] = [];

    for (const key of latestMeta.dirtyKeys) {
      if (failedKeys.has(key)) {
        remainingDirty.push(key);
        continue;
      }
      const sentAt = uploadedAtByKey[key];
      const latestAt = latestMeta.updatedAtByKey[key];
      // 업로드 완료 후 새로 수정된 키라면 다음 턴에 다시 백업되도록 유지
      if (!sentAt || (latestAt && latestAt !== sentAt)) {
        remainingDirty.push(key);
      } else {
        mergedUpdatedAt[key] = sentAt;
      }
    }

    const stillPending = remainingDirty.length > 0;
    saveLocalBackupMeta({
      pendingBackup: stillPending,
      dirtyKeys: remainingDirty,
      updatedAtByKey: mergedUpdatedAt,
    });
    useGameStore.getState().setPendingBackup(stillPending);

    // 업로드 도중 새 변경이 추가된 경우(실패가 아닌 신규 dirty) 즉시 1초 디바운스로 재예약
    const hasFreshDirty = remainingDirty.some((k) => !failedKeys.has(k));
    if (hasFreshDirty && isNavigatorOnline()) {
      scheduleDebouncedBackup();
    }

    return !stillPending;
  } finally {
    isFlushing = false;
  }
}

/** 1초 디바운스로 변경된 record_key 자동 백업 예약 */
function scheduleDebouncedBackup() {
  if (typeof window === 'undefined') return;
  if (backupTimer !== null) {
    window.clearTimeout(backupTimer);
  }
  backupTimer = window.setTimeout(() => {
    backupTimer = null;
    void flushPendingBackups();
  }, BACKUP_DEBOUNCE_MS);
}

/** 앱 최초 실행 시 온라인 상태 처리: 미백업 우선 업로드 / 원격 최신 복원 / DB 미존재 키 최초 시드 백업 */
async function restoreLatestBackupsOnStartup(): Promise<void> {
  if (!isSupabaseConfigured || !isNavigatorOnline()) return;

  const meta = loadLocalBackupMeta();
  // 오프라인에서 저장된 미백업 변경분이 있으면 덮어쓰지 않고 즉시 클라우드로 자동 백업
  if (meta.pendingBackup && meta.dirtyKeys.length > 0) {
    await flushPendingBackups();
    return;
  }

  const rows = await fetchBackupRecords(ALL_BACKUP_RECORD_KEYS);
  // 네트워크/권한 오류(null)인 경우 로컬 데이터를 유지하고 중단
  if (rows === null) return;

  const store = useGameStore.getState();
  const nextUpdatedAt = { ...meta.updatedAtByKey };
  const rowMap = new Map(rows.map((r) => [r.record_key, r]));
  let restoredAny = false;

  isApplyingRestore = true;
  try {
    for (const row of rows) {
      const remoteMs = parseTimestamp(row.updated_at);
      const localMs = parseTimestamp(nextUpdatedAt[row.record_key]);
      if (remoteMs <= localMs) continue;

      // 로컬에 백업 기록이 없던 최초 복원 시, 원격이 빈 새 게임이고 로컬에 진행도가 있으면 보호
      if (row.record_key !== 'shared' && localMs === 0) {
        const localPayload = store.getBackupRecordPayload(row.record_key);
        if (hasMeaningfulProgress(localPayload) && !hasMeaningfulProgress(row.state_json)) {
          continue;
        }
      }

      const applied = store.applyRestoredBackup(row.record_key, row.state_json);
      if (applied) {
        nextUpdatedAt[row.record_key] = row.updated_at;
        restoredAny = true;
      }
    }

    if (restoredAny) {
      saveLocalBackupMeta({
        pendingBackup: false,
        dirtyKeys: [],
        updatedAtByKey: nextUpdatedAt,
      });
      useGameStore.getState().setPendingBackup(false);
      lastSnapshots = captureCurrentSnapshots();
    }
  } finally {
    isApplyingRestore = false;
  }

  // DB에 아직 행이 없는 현재 활성 키(예: 최초 Supabase 연결 시 theo, shared)는 현재 로컬 상태로 초기 백업 수행
  const activeKeys: BackupRecordKey[] = [store.activeProfileKey, 'shared'];
  const missingInCloud = activeKeys.filter((key) => {
    if (rowMap.has(key)) return false;
    return store.getBackupRecordPayload(key) !== null;
  });

  if (missingInCloud.length > 0) {
    const nowIso = new Date().toISOString();
    const seedUpdatedAt = { ...nextUpdatedAt };
    for (const key of missingInCloud) {
      seedUpdatedAt[key] = nowIso;
    }
    saveLocalBackupMeta({
      pendingBackup: true,
      dirtyKeys: missingInCloud,
      updatedAtByKey: seedUpdatedAt,
    });
    useGameStore.getState().setPendingBackup(true);
    await flushPendingBackups();
  }
}

function handleOnline() {
  if (!isSupabaseConfigured || !isNavigatorOnline()) return;
  const meta = loadLocalBackupMeta();
  if (meta.pendingBackup && meta.dirtyKeys.length > 0) {
    if (backupTimer !== null) {
      window.clearTimeout(backupTimer);
      backupTimer = null;
    }
    void flushPendingBackups();
  }
}

function handleVisibilityChange() {
  if (typeof document === 'undefined' || document.visibilityState !== 'visible') return;
  handleOnline();
}

/**
 * 오프라인 우선 로컬 저장 + 온라인 복귀 자동 백업 초기화 (App 마운트 시 1회 호출)
 * - Supabase 환경변수 미설정 시 오류 없이 기존 localStorage 단독 모드로 조용히 동작한다.
 */
export function initAutoBackup(): () => void {
  if (typeof window === 'undefined') return () => {};

  const initialMeta = loadLocalBackupMeta();
  useGameStore.getState().setPendingBackup(initialMeta.pendingBackup);

  if (initialized) return () => {};
  initialized = true;
  lastSnapshots = captureCurrentSnapshots();

  // 상태 변경 감지 -> localStorage 즉시 저장 후 변경된 record_key만 pendingBackup=true 마킹 및 온라인 시 1초 디바운스 백업
  unsubscribeStore = useGameStore.subscribe(() => {
    if (isApplyingRestore) return;

    const currentSnapshots = captureCurrentSnapshots();
    const changedKeys: BackupRecordKey[] = [];

    for (const key of ALL_BACKUP_RECORD_KEYS) {
      const nextJson = currentSnapshots[key];
      if (!nextJson) continue;
      if (nextJson !== lastSnapshots[key]) {
        changedKeys.push(key);
      }
    }

    if (changedKeys.length === 0) return;
    lastSnapshots = currentSnapshots;

    const nowIso = new Date().toISOString();
    const prevMeta = loadLocalBackupMeta();
    const nextDirty = Array.from(new Set([...prevMeta.dirtyKeys, ...changedKeys]));
    const nextUpdatedAt = { ...prevMeta.updatedAtByKey };
    for (const key of changedKeys) {
      nextUpdatedAt[key] = nowIso;
    }

    saveLocalBackupMeta({
      pendingBackup: true,
      dirtyKeys: nextDirty,
      updatedAtByKey: nextUpdatedAt,
    });
    useGameStore.getState().setPendingBackup(true);

    if (isSupabaseConfigured && isNavigatorOnline()) {
      scheduleDebouncedBackup();
    }
  });

  window.addEventListener('online', handleOnline);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  if (isSupabaseConfigured && isNavigatorOnline()) {
    void restoreLatestBackupsOnStartup();
  }

  return () => {
    if (backupTimer !== null) {
      window.clearTimeout(backupTimer);
      backupTimer = null;
    }
    window.removeEventListener('online', handleOnline);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    if (unsubscribeStore) {
      unsubscribeStore();
      unsubscribeStore = null;
    }
    initialized = false;
  };
}
