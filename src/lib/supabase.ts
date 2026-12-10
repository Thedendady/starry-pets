import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** 실제 Supabase DB 스키마 및 테이블명 (public.starry_pets_backups) */
export const BACKUP_SCHEMA = 'public';
export const BACKUP_TABLE = 'starry_pets_backups';
/** 자녀 프로필 ID (기본 theo, eden 및 사용자 추가 프로필) + 공용 설정(shared) */
export type ProfileRecordKey = string;
export type BackupRecordKey = string;
export const SHARED_BACKUP_KEY = 'shared';

export interface BackupRecordRow {
  family_id: string;
  profile_id: BackupRecordKey;
  state_json: Record<string, unknown>;
  previous_state_json: Record<string, unknown> | null;
  updated_at: string;
}

export interface LocalBackupMeta {
  pendingBackup: boolean;
  dirtyKeys: BackupRecordKey[];
  /** 로컬에서 마지막으로 수정된 시각(ISO) */
  updatedAtByKey: Record<string, string>;
  /** 서버와 마지막으로 정상 동기화(조회/업로드)된 서버 updated_at 기준점(충돌 감지용) */
  lastSyncedAtByKey: Record<string, string>;
  /** 학부모 설정창 표시용 최근 백업 완료 시각(ISO) */
  lastSyncedAt: string | null;
}

const BACKUP_META_STORAGE_KEY = 'starry-pets-backup-meta-v2';

/** Google Play 스토어 출시용 개인정보 무수집 빌드 모드 여부 */
export const isStoreZeroDataMode =
  String(import.meta.env.VITE_STORE_ZERO_DATA ?? '').trim().toLowerCase() === 'true';

const rawUrl = isStoreZeroDataMode
  ? ''
  : (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey = isStoreZeroDataMode
  ? ''
  : (
      (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
      (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
      (import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY as string | undefined) ||
      ''
    ).trim();

/** 스토어 무수집 모드가 아니고 환경변수(VITE_SUPABASE_URL + 공개 키) 모두 설정된 경우에만 클라우드 백업 활성화 */
export const isSupabaseConfigured =
  !isStoreZeroDataMode && Boolean(rawUrl && rawAnonKey);

/**
 * Supabase 클라이언트 인스턴스 (Anonymous Auth 세션 유지로 가족 단위 family_id = auth.uid() 격리)
 * - 스토어 무수집 모드(VITE_STORE_ZERO_DATA=true) 또는 환경변수 미설정 시 createClient()를 호출하지 않고 null 반환
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'starry-pets-sb-auth',
      },
    })
  : null;

export function isValidBackupKey(v: unknown): v is BackupRecordKey {
  return typeof v === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(v);
}

let cachedFamilyIdPromise: Promise<string | null> | null = null;

/** Supabase Anonymous Auth 세션 확보 후 가족 격리 키(family_id = auth.uid()) 반환 */
export async function ensureAnonymousFamilyId(): Promise<string | null> {
  if (isStoreZeroDataMode || !supabase || !isSupabaseConfigured) return null;

  try {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (!sessionError && sessionData.session?.user?.id) {
      return sessionData.session.user.id;
    }

    if (!cachedFamilyIdPromise) {
      cachedFamilyIdPromise = (async () => {
        try {
          const { data, error } = await supabase.auth.signInAnonymously();
          if (error) {
            console.error('[StarryPets Backup] Anonymous Auth 로그인 실패', {
              code: error.code,
              status: error.status,
              message: error.message,
            });
            return null;
          }
          return data.user?.id ?? data.session?.user?.id ?? null;
        } catch (err) {
          console.error('[StarryPets Backup] Anonymous Auth 예외', {
            message: err instanceof Error ? err.message : String(err),
          });
          return null;
        } finally {
          cachedFamilyIdPromise = null;
        }
      })();
    }

    return await cachedFamilyIdPromise;
  } catch (err) {
    console.error('[StarryPets Backup] 세션 확인 예외', {
      message: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

/** 로컬 백업 메타데이터 조회 */
export function loadLocalBackupMeta(): LocalBackupMeta {
  const empty: LocalBackupMeta = {
    pendingBackup: false,
    dirtyKeys: [],
    updatedAtByKey: {},
    lastSyncedAtByKey: {},
    lastSyncedAt: null,
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(BACKUP_META_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<LocalBackupMeta>;
    const dirtyKeys = Array.isArray(parsed.dirtyKeys)
      ? parsed.dirtyKeys.filter(isValidBackupKey)
      : [];

    const sanitizeMap = (obj: unknown): Record<string, string> => {
      const out: Record<string, string> = {};
      if (obj && typeof obj === 'object') {
        for (const [k, val] of Object.entries(obj as Record<string, unknown>)) {
          if (isValidBackupKey(k) && typeof val === 'string' && val.length > 0) {
            out[k] = val;
          }
        }
      }
      return out;
    };

    return {
      pendingBackup: Boolean(parsed.pendingBackup) || dirtyKeys.length > 0,
      dirtyKeys,
      updatedAtByKey: sanitizeMap(parsed.updatedAtByKey),
      lastSyncedAtByKey: sanitizeMap(parsed.lastSyncedAtByKey),
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
    };
  } catch {
    return empty;
  }
}

/** 로컬 백업 메타데이터 저장 */
export function saveLocalBackupMeta(meta: LocalBackupMeta): void {
  if (typeof window === 'undefined') return;
  try {
    const cleanDirty = Array.from(new Set(meta.dirtyKeys.filter(isValidBackupKey)));
    const normalized: LocalBackupMeta = {
      pendingBackup: Boolean(meta.pendingBackup) && cleanDirty.length > 0,
      dirtyKeys: cleanDirty,
      updatedAtByKey: meta.updatedAtByKey,
      lastSyncedAtByKey: meta.lastSyncedAtByKey,
      lastSyncedAt: meta.lastSyncedAt ?? null,
    };
    window.localStorage.setItem(BACKUP_META_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // 스토리지 접근 불가 환경 조용히 무시
  }
}

/** 단일 (family_id, profile_id) 행 조회 (충돌 감지 및 이전 복원 지점 보관용) */
export async function fetchSingleBackupRecord(
  profileId: BackupRecordKey,
): Promise<{ ok: boolean; row: BackupRecordRow | null }> {
  if (isStoreZeroDataMode || !supabase || !isSupabaseConfigured) {
    return { ok: false, row: null };
  }
  const familyId = await ensureAnonymousFamilyId();
  if (!familyId) return { ok: false, row: null };

  try {
    const { data, error, status } = await supabase
      .schema(BACKUP_SCHEMA)
      .from(BACKUP_TABLE)
      .select('family_id, profile_id, state_json, previous_state_json, updated_at')
      .eq('family_id', familyId)
      .eq('profile_id', profileId)
      .maybeSingle();

    if (error) {
      console.error('[StarryPets Backup] 단일 행 조회 실패', {
        table: `${BACKUP_SCHEMA}.${BACKUP_TABLE}`,
        profile_id: profileId,
        status,
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      return { ok: false, row: null };
    }

    if (
      !data ||
      !isValidBackupKey(data.profile_id) ||
      typeof data.state_json !== 'object' ||
      data.state_json === null ||
      typeof data.updated_at !== 'string'
    ) {
      return { ok: true, row: null };
    }

    return {
      ok: true,
      row: {
        family_id: String(data.family_id ?? familyId),
        profile_id: data.profile_id,
        state_json: data.state_json as Record<string, unknown>,
        previous_state_json:
          data.previous_state_json && typeof data.previous_state_json === 'object'
            ? (data.previous_state_json as Record<string, unknown>)
            : null,
        updated_at: data.updated_at,
      },
    };
  } catch (err) {
    console.error('[StarryPets Backup] 단일 행 조회 예외', {
      table: `${BACKUP_SCHEMA}.${BACKUP_TABLE}`,
      profile_id: profileId,
      message: err instanceof Error ? err.message : String(err),
    });
    return { ok: false, row: null };
  }
}

/** 변경된 (family_id, profile_id) 행을 previous_state_json과 함께 upsert */
export async function upsertBackupRecord(
  profileId: BackupRecordKey,
  stateJson: Record<string, unknown>,
  updatedAtIso: string,
  previousStateJson: Record<string, unknown> | null = null,
): Promise<boolean> {
  if (isStoreZeroDataMode || !supabase || !isSupabaseConfigured) return false;
  const familyId = await ensureAnonymousFamilyId();
  if (!familyId) return false;

  try {
    const payload: BackupRecordRow = {
      family_id: familyId,
      profile_id: profileId,
      state_json: stateJson,
      previous_state_json: previousStateJson,
      updated_at: updatedAtIso,
    };
    const { error, status } = await supabase
      .schema(BACKUP_SCHEMA)
      .from(BACKUP_TABLE)
      .upsert(payload, { onConflict: 'family_id,profile_id' });

    if (error) {
      console.error('[StarryPets Backup] Supabase upsert 실패', {
        table: `${BACKUP_SCHEMA}.${BACKUP_TABLE}`,
        family_id: familyId,
        profile_id: profileId,
        status,
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      return false;
    }
    return true;
  } catch (err) {
    console.error('[StarryPets Backup] Supabase upsert 예외', {
      table: `${BACKUP_SCHEMA}.${BACKUP_TABLE}`,
      profile_id: profileId,
      message: err instanceof Error ? err.message : String(err),
      error: err,
    });
    return false;
  }
}

/** 현재 가족(family_id = auth.uid())의 전체 또는 지정 profile_id 백업 행 조회 */
export async function fetchBackupRecords(
  profileIds?: readonly BackupRecordKey[],
): Promise<BackupRecordRow[] | null> {
  if (isStoreZeroDataMode || !supabase || !isSupabaseConfigured) return null;
  const familyId = await ensureAnonymousFamilyId();
  if (!familyId) return null;

  try {
    let query = supabase
      .schema(BACKUP_SCHEMA)
      .from(BACKUP_TABLE)
      .select('family_id, profile_id, state_json, previous_state_json, updated_at')
      .eq('family_id', familyId);

    if (profileIds && profileIds.length > 0) {
      query = query.in('profile_id', [...profileIds]);
    }

    const { data, error, status } = await query;

    if (error) {
      console.error('[StarryPets Backup] Supabase select 실패', {
        table: `${BACKUP_SCHEMA}.${BACKUP_TABLE}`,
        family_id: familyId,
        profileIds,
        status,
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      return null;
    }
    if (!Array.isArray(data)) return [];
    return data
      .filter(
        (row) =>
          Boolean(row) &&
          isValidBackupKey(row.profile_id) &&
          typeof row.state_json === 'object' &&
          row.state_json !== null &&
          typeof row.updated_at === 'string',
      )
      .map((row) => ({
        family_id: String(row.family_id ?? familyId),
        profile_id: row.profile_id as BackupRecordKey,
        state_json: row.state_json as Record<string, unknown>,
        previous_state_json:
          row.previous_state_json && typeof row.previous_state_json === 'object'
            ? (row.previous_state_json as Record<string, unknown>)
            : null,
        updated_at: row.updated_at as string,
      }));
  } catch (err) {
    console.error('[StarryPets Backup] Supabase select 예외', {
      table: `${BACKUP_SCHEMA}.${BACKUP_TABLE}`,
      message: err instanceof Error ? err.message : String(err),
      error: err,
    });
    return null;
  }
}
