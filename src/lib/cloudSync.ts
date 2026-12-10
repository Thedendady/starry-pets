import {
  SHARED_BACKUP_KEY,
  fetchBackupRecords,
  fetchSingleBackupRecord,
  isStoreZeroDataMode,
  isSupabaseConfigured,
  loadLocalBackupMeta,
  saveLocalBackupMeta,
  upsertBackupRecord,
  type BackupRecordKey,
} from './supabase';
import { useGameStore } from '../store/useGameStore';
import type { BackupConflictInfo, GameState } from '../types/game';

/** 온라인 자동 백업 디바운스 지연 (1초) */
const BACKUP_DEBOUNCE_MS = 1000;

let initialized = false;
let unsubscribeStore: (() => void) | null = null;
let backupTimer: number | null = null;
let isApplyingRestore = false;
let isFlushing = false;
let lastSnapshots: Record<string, string> = {};

function isNavigatorOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

function parseTimestamp(iso: string | null | undefined): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

/** 프로필 스냅샷에 실질적 진행 기록이 있는지 판별 */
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
  if ((p.towerHighestFloor ?? 0) > 0 || (p.towerTotalRuns ?? 0) > 0) return true;
  return false;
}

/** 현재 스토어가 관리하는 모든 백업 키(자녀 프로필 ID들 + shared)의 JSON 스냅샷 수집 */
function captureCurrentSnapshots(): Record<string, string> {
  const store = useGameStore.getState();
  const keys = store.getAllBackupKeys();
  const next: Record<string, string> = {};
  for (const key of keys) {
    const payload = store.getBackupRecordPayload(key);
    if (payload) {
      next[key] = JSON.stringify(payload);
    }
  }
  return next;
}

/**
 * 순수 충돌 감지 함수 (단위 테스트에서도 직접 검증 가능)
 * - 서버 데이터가 존재하고, 마지막으로 이 기기와 동기화된 시각 이후 서버가 다른 기기에서 갱신되었으며,
 *   로컬과 서버 내용이 다르면 충돌로 판정한다.
 */
export function detectBackupConflict(params: {
  profileId: string;
  localState: Record<string, unknown>;
  localUpdatedAt: string | null;
  lastSyncedServerAt: string | null;
  remoteState: Record<string, unknown> | null;
  remotePreviousState: Record<string, unknown> | null;
  remoteUpdatedAt: string | null;
}): BackupConflictInfo | null {
  if (!params.remoteState || !params.remoteUpdatedAt) return null;
  const remoteMs = parseTimestamp(params.remoteUpdatedAt);
  const lastSyncedMs = parseTimestamp(params.lastSyncedServerAt);
  if (remoteMs <= 0) return null;

  const sameContent =
    JSON.stringify(params.localState) === JSON.stringify(params.remoteState);
  if (sameContent) return null;

  // 마지막 동기화 이후 서버가 변경된 경우 (또는 첫 동기화인데 서버·로컬 양쪽 모두 진행도가 있는 경우)
  const serverAdvancedAfterSync = lastSyncedMs > 0 && remoteMs > lastSyncedMs;
  const bothHaveIndependentProgress =
    lastSyncedMs === 0 &&
    params.profileId !== SHARED_BACKUP_KEY &&
    hasMeaningfulProgress(params.localState) &&
    hasMeaningfulProgress(params.remoteState);

  if (serverAdvancedAfterSync || bothHaveIndependentProgress) {
    return {
      profileId: params.profileId,
      localUpdatedAt: params.localUpdatedAt,
      remoteUpdatedAt: params.remoteUpdatedAt,
      remoteState: params.remoteState,
      previousState: params.remotePreviousState,
    };
  }
  return null;
}

/** 미백업 상태(pendingBackup=true)의 변경된 profile_id들을 충돌 검사 후 previous_state_json 보관과 함께 upsert */
export async function flushPendingBackups(options?: {
  forceOverwriteKey?: BackupRecordKey;
}): Promise<boolean> {
  if (isStoreZeroDataMode || !isSupabaseConfigured || !isNavigatorOnline()) return false;
  if (isFlushing) return false;

  const startMeta = loadLocalBackupMeta();
  if (!startMeta.pendingBackup || startMeta.dirtyKeys.length === 0) {
    useGameStore.getState().setBackupUiMeta({
      pendingBackup: false,
      isSyncing: false,
      lastSyncedAt: startMeta.lastSyncedAt,
    });
    return true;
  }

  isFlushing = true;
  useGameStore.getState().setBackupUiMeta({ isSyncing: true });

  const uploadedAtByKey: Record<string, string> = {};
  const failedKeys = new Set<BackupRecordKey>();
  let detectedConflict: BackupConflictInfo | null = null;

  try {
    const store = useGameStore.getState();

    for (const key of startMeta.dirtyKeys) {
      const payload = store.getBackupRecordPayload(key);
      if (!payload) continue;

      // 덮어쓰기 직전 서버 현재 행 조회 -> 충돌 감지 및 previous_state_json 복원 지점 보관
      const existing = await fetchSingleBackupRecord(key);
      if (!existing.ok) {
        failedKeys.add(key);
        continue;
      }

      if (options?.forceOverwriteKey !== key && existing.row) {
        const conflict = detectBackupConflict({
          profileId: key,
          localState: payload,
          localUpdatedAt: startMeta.updatedAtByKey[key] ?? null,
          lastSyncedServerAt: startMeta.lastSyncedAtByKey[key] ?? null,
          remoteState: existing.row.state_json,
          remotePreviousState: existing.row.previous_state_json,
          remoteUpdatedAt: existing.row.updated_at,
        });
        if (conflict) {
          detectedConflict = conflict;
          failedKeys.add(key);
          continue;
        }
      }

      const previousStateToArchive = existing.row ? existing.row.state_json : null;
      const updatedAt = startMeta.updatedAtByKey[key] ?? new Date().toISOString();
      const ok = await upsertBackupRecord(key, payload, updatedAt, previousStateToArchive);
      if (ok) {
        uploadedAtByKey[key] = updatedAt;
      } else {
        failedKeys.add(key);
      }
    }

    const latestMeta = loadLocalBackupMeta();
    const mergedUpdatedAt = { ...latestMeta.updatedAtByKey };
    const mergedLastSyncedAtByKey = { ...latestMeta.lastSyncedAtByKey };
    const remainingDirty: BackupRecordKey[] = [];
    let nextLastSyncedAt = latestMeta.lastSyncedAt;

    for (const [k, sentAt] of Object.entries(uploadedAtByKey)) {
      mergedLastSyncedAtByKey[k] = sentAt;
      nextLastSyncedAt = sentAt;
    }

    for (const key of latestMeta.dirtyKeys) {
      if (failedKeys.has(key)) {
        remainingDirty.push(key);
        continue;
      }
      const sentAt = uploadedAtByKey[key];
      const latestAt = latestMeta.updatedAtByKey[key];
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
      lastSyncedAtByKey: mergedLastSyncedAtByKey,
      lastSyncedAt: nextLastSyncedAt,
    });

    useGameStore.getState().setBackupUiMeta({
      pendingBackup: stillPending,
      isSyncing: false,
      lastSyncedAt: nextLastSyncedAt,
      conflict: detectedConflict,
    });

    const hasFreshDirty = remainingDirty.some((k) => !failedKeys.has(k));
    if (hasFreshDirty && !detectedConflict && isNavigatorOnline()) {
      scheduleDebouncedBackup();
    }

    return !stillPending && !detectedConflict;
  } finally {
    isFlushing = false;
    useGameStore.getState().setBackupUiMeta({ isSyncing: false });
  }
}

/** 충돌 해결: 로컬 유지(강제 업로드) / 서버 복원 / 이전 지점(previous_state_json) 복원 */
export async function resolveBackupConflict(
  choice: 'keep-local' | 'use-server' | 'restore-previous',
): Promise<boolean> {
  const store = useGameStore.getState();
  const conflict = store.backupConflict;
  if (!conflict) return false;

  const key = conflict.profileId;
  const meta = loadLocalBackupMeta();

  if (choice === 'keep-local') {
    const nextUpdatedAt = { ...meta.updatedAtByKey, [key]: new Date().toISOString() };
    saveLocalBackupMeta({
      ...meta,
      pendingBackup: true,
      dirtyKeys: Array.from(new Set([...meta.dirtyKeys, key])),
      updatedAtByKey: nextUpdatedAt,
    });
    store.setBackupUiMeta({ conflict: null });
    return flushPendingBackups({ forceOverwriteKey: key });
  }

  const targetState =
    choice === 'restore-previous' ? conflict.previousState : conflict.remoteState;
  if (!targetState) return false;

  isApplyingRestore = true;
  try {
    const ok = store.applyRestoredBackup(key, targetState);
    if (!ok) return false;

    const nowIso =
      choice === 'use-server' ? conflict.remoteUpdatedAt : new Date().toISOString();

    if (choice === 'restore-previous' && isSupabaseConfigured && isNavigatorOnline()) {
      await upsertBackupRecord(key, targetState, nowIso, conflict.remoteState);
    }

    const remainingDirty = meta.dirtyKeys.filter((k) => k !== key);
    saveLocalBackupMeta({
      pendingBackup: remainingDirty.length > 0,
      dirtyKeys: remainingDirty,
      updatedAtByKey: { ...meta.updatedAtByKey, [key]: nowIso },
      lastSyncedAtByKey: { ...meta.lastSyncedAtByKey, [key]: nowIso },
      lastSyncedAt: nowIso,
    });
    lastSnapshots = captureCurrentSnapshots();
    store.setBackupUiMeta({
      pendingBackup: remainingDirty.length > 0,
      lastSyncedAt: nowIso,
      conflict: null,
    });
    return true;
  } finally {
    isApplyingRestore = false;
  }
}

/** 학부모 설정창에서 서버에 보관된 직전 복원 지점(previous_state_json) 즉시 복원 */
export async function restorePreviousBackupPoint(
  profileId?: BackupRecordKey,
): Promise<{ ok: boolean; reason?: string }> {
  if (isStoreZeroDataMode || !isSupabaseConfigured || !isNavigatorOnline()) {
    return { ok: false, reason: '오프라인이거나 클라우드 백업이 비활성 상태입니다.' };
  }
  const store = useGameStore.getState();
  const key = profileId ?? store.activeProfileKey;
  const res = await fetchSingleBackupRecord(key);
  if (!res.ok || !res.row) {
    return { ok: false, reason: '서버에 저장된 백업 데이터를 찾지 못했습니다.' };
  }
  if (!res.row.previous_state_json) {
    return { ok: false, reason: '보관된 이전 복원 지점이 아직 없습니다.' };
  }

  isApplyingRestore = true;
  try {
    const applied = store.applyRestoredBackup(key, res.row.previous_state_json);
    if (!applied) {
      return { ok: false, reason: '이전 복원 지점 데이터 형식이 올바르지 않습니다.' };
    }
    const nowIso = new Date().toISOString();
    await upsertBackupRecord(key, res.row.previous_state_json, nowIso, res.row.state_json);

    const meta = loadLocalBackupMeta();
    const remainingDirty = meta.dirtyKeys.filter((k) => k !== key);
    saveLocalBackupMeta({
      pendingBackup: remainingDirty.length > 0,
      dirtyKeys: remainingDirty,
      updatedAtByKey: { ...meta.updatedAtByKey, [key]: nowIso },
      lastSyncedAtByKey: { ...meta.lastSyncedAtByKey, [key]: nowIso },
      lastSyncedAt: nowIso,
    });
    lastSnapshots = captureCurrentSnapshots();
    store.setBackupUiMeta({
      pendingBackup: remainingDirty.length > 0,
      lastSyncedAt: nowIso,
      conflict: null,
    });
    return { ok: true };
  } finally {
    isApplyingRestore = false;
  }
}

/** 1초 디바운스로 변경된 profile_id 자동 백업 예약 */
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

/** 앱 최초 실행 시 온라인 상태 처리: 미백업 우선 업로드(충돌 감지 포함) / 원격 최신 복원 / DB 미존재 키 시드 백업 */
async function restoreLatestBackupsOnStartup(): Promise<void> {
  if (isStoreZeroDataMode || !isSupabaseConfigured || !isNavigatorOnline()) return;

  const meta = loadLocalBackupMeta();
  if (meta.pendingBackup && meta.dirtyKeys.length > 0) {
    await flushPendingBackups();
    return;
  }

  useGameStore.getState().setBackupUiMeta({ isSyncing: true });
  try {
    const rows = await fetchBackupRecords();
    if (rows === null) return;

    const store = useGameStore.getState();
    const nextUpdatedAt = { ...meta.updatedAtByKey };
    const nextLastSynced = { ...meta.lastSyncedAtByKey };
    let nextLastSyncedAt = meta.lastSyncedAt;
    const rowMap = new Map(rows.map((r) => [r.profile_id, r]));
    let restoredAny = false;

    isApplyingRestore = true;
    try {
      // 공용(shared) 먼저 복원하여 프로필 목록(profiles)이 먼저 반영되도록 함
      const orderedRows = [...rows].sort((a, b) =>
        a.profile_id === SHARED_BACKUP_KEY ? -1 : b.profile_id === SHARED_BACKUP_KEY ? 1 : 0,
      );

      for (const row of orderedRows) {
        const remoteMs = parseTimestamp(row.updated_at);
        const localMs = parseTimestamp(nextUpdatedAt[row.profile_id]);
        if (remoteMs <= localMs) {
          if (remoteMs > 0) nextLastSynced[row.profile_id] = row.updated_at;
          continue;
        }

        if (row.profile_id !== SHARED_BACKUP_KEY && localMs === 0) {
          const localPayload = store.getBackupRecordPayload(row.profile_id);
          if (hasMeaningfulProgress(localPayload) && !hasMeaningfulProgress(row.state_json)) {
            continue;
          }
        }

        const applied = store.applyRestoredBackup(row.profile_id, row.state_json);
        if (applied) {
          nextUpdatedAt[row.profile_id] = row.updated_at;
          nextLastSynced[row.profile_id] = row.updated_at;
          nextLastSyncedAt = row.updated_at;
          restoredAny = true;
        }
      }

      if (restoredAny) {
        saveLocalBackupMeta({
          pendingBackup: false,
          dirtyKeys: [],
          updatedAtByKey: nextUpdatedAt,
          lastSyncedAtByKey: nextLastSynced,
          lastSyncedAt: nextLastSyncedAt,
        });
        useGameStore.getState().setBackupUiMeta({
          pendingBackup: false,
          lastSyncedAt: nextLastSyncedAt,
        });
        lastSnapshots = captureCurrentSnapshots();
      }
    } finally {
      isApplyingRestore = false;
    }

    // DB에 아직 행이 없는 현재 로컬 키들은 초기 백업 시드 수행
    const localKeys = useGameStore.getState().getAllBackupKeys();
    const missingInCloud = localKeys.filter(
      (key) => !rowMap.has(key) && useGameStore.getState().getBackupRecordPayload(key) !== null,
    );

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
        lastSyncedAtByKey: nextLastSynced,
        lastSyncedAt: nextLastSyncedAt,
      });
      useGameStore.getState().setBackupUiMeta({ pendingBackup: true });
      await flushPendingBackups();
    }
  } finally {
    useGameStore.getState().setBackupUiMeta({ isSyncing: false });
  }
}

/** 학부모 설정창 수동 동기화 재시도 버튼 핸들러 */
export async function triggerManualBackupSync(): Promise<{
  ok: boolean;
  conflict: boolean;
  offline: boolean;
}> {
  if (isStoreZeroDataMode || !isSupabaseConfigured || !isNavigatorOnline()) {
    return { ok: false, conflict: false, offline: true };
  }
  const meta = loadLocalBackupMeta();
  if (meta.pendingBackup && meta.dirtyKeys.length > 0) {
    const ok = await flushPendingBackups();
    return {
      ok,
      conflict: Boolean(useGameStore.getState().backupConflict),
      offline: false,
    };
  }
  // 대기 변경분이 없어도 현재 활성 키를 강제 재점검/백업
  await restoreLatestBackupsOnStartup();
  const st = useGameStore.getState();
  return {
    ok: !st.pendingBackup && !st.backupConflict,
    conflict: Boolean(st.backupConflict),
    offline: false,
  };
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
 */
export function initAutoBackup(): () => void {
  if (typeof window === 'undefined') return () => {};

  // 스토어 무수집 모드 또는 클라우드 미설정 시 일체의 외부 네트워크 동기화·리스너를 비활성화
  if (isStoreZeroDataMode || !isSupabaseConfigured) {
    useGameStore.getState().setBackupUiMeta({
      pendingBackup: false,
      isSyncing: false,
      lastSyncedAt: null,
      conflict: null,
    });
    return () => {};
  }

  const initialMeta = loadLocalBackupMeta();
  useGameStore.getState().setBackupUiMeta({
    pendingBackup: initialMeta.pendingBackup,
    lastSyncedAt: initialMeta.lastSyncedAt,
  });

  if (initialized) return () => {};
  initialized = true;
  lastSnapshots = captureCurrentSnapshots();

  unsubscribeStore = useGameStore.subscribe(() => {
    if (isApplyingRestore) return;

    const currentSnapshots = captureCurrentSnapshots();
    const changedKeys: BackupRecordKey[] = [];

    for (const [key, nextJson] of Object.entries(currentSnapshots)) {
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
      ...prevMeta,
      pendingBackup: true,
      dirtyKeys: nextDirty,
      updatedAtByKey: nextUpdatedAt,
    });
    useGameStore.getState().setBackupUiMeta({ pendingBackup: true });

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
