import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** 실제 Supabase DB 스키마 및 테이블명 (public.starry_pets_backups) */
export const BACKUP_SCHEMA = 'public';
export const BACKUP_TABLE = 'starry_pets_backups';
export type ProfileRecordKey = 'theo' | 'eden';
export type BackupRecordKey = ProfileRecordKey | 'shared';
export const ALL_BACKUP_RECORD_KEYS: readonly BackupRecordKey[] = ['theo', 'eden', 'shared'];

export interface BackupRecordRow {
  record_key: BackupRecordKey;
  state_json: Record<string, unknown>;
  updated_at: string;
}

export interface LocalBackupMeta {
  pendingBackup: boolean;
  dirtyKeys: BackupRecordKey[];
  updatedAtByKey: Partial<Record<BackupRecordKey, string>>;
}

const BACKUP_META_STORAGE_KEY = 'starry-pets-backup-meta-v1';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
// 기존 anon 키와 신형 publishable 키(sb_publishable_...) 환경변수명 모두 지원
const rawAnonKey = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY as string | undefined) ||
  ''
).trim();

/** 환경변수(VITE_SUPABASE_URL + 공개 키) 모두 설정된 경우에만 자동 백업 활성화 */
export const isSupabaseConfigured = Boolean(rawUrl && rawAnonKey);

/**
 * Supabase 클라이언트 인스턴스 (@supabase/supabase-js v2.120+, sb_publishable_ 신형 키 호환)
 * - 환경변수가 없으면 null을 반환해 기존 localStorage 단독 모드로 조용히 동작한다.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

function isValidRecordKey(v: unknown): v is BackupRecordKey {
  return v === 'theo' || v === 'eden' || v === 'shared';
}

/** 로컬 백업 메타데이터 조회 (pendingBackup, 미백업 dirtyKeys, 키별 updatedAt) */
export function loadLocalBackupMeta(): LocalBackupMeta {
  const empty: LocalBackupMeta = {
    pendingBackup: false,
    dirtyKeys: [],
    updatedAtByKey: {},
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(BACKUP_META_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<LocalBackupMeta>;
    const dirtyKeys = Array.isArray(parsed.dirtyKeys)
      ? parsed.dirtyKeys.filter(isValidRecordKey)
      : [];
    const updatedAtByKey: Partial<Record<BackupRecordKey, string>> = {};
    if (parsed.updatedAtByKey && typeof parsed.updatedAtByKey === 'object') {
      for (const key of ALL_BACKUP_RECORD_KEYS) {
        const val = parsed.updatedAtByKey[key];
        if (typeof val === 'string' && val.length > 0) {
          updatedAtByKey[key] = val;
        }
      }
    }
    return {
      pendingBackup: Boolean(parsed.pendingBackup) || dirtyKeys.length > 0,
      dirtyKeys,
      updatedAtByKey,
    };
  } catch {
    return empty;
  }
}

/** 로컬 백업 메타데이터 저장 */
export function saveLocalBackupMeta(meta: LocalBackupMeta): void {
  if (typeof window === 'undefined') return;
  try {
    const cleanDirty = Array.from(new Set(meta.dirtyKeys.filter(isValidRecordKey)));
    const normalized: LocalBackupMeta = {
      pendingBackup: Boolean(meta.pendingBackup) && cleanDirty.length > 0,
      dirtyKeys: cleanDirty,
      updatedAtByKey: meta.updatedAtByKey,
    };
    window.localStorage.setItem(BACKUP_META_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // 스토리지 접근 불가 환경 조용히 무시
  }
}

/** 변경된 단일 record_key만 public.starry_pets_backups 테이블에 upsert */
export async function upsertBackupRecord(
  recordKey: BackupRecordKey,
  stateJson: Record<string, unknown>,
  updatedAtIso: string,
): Promise<boolean> {
  if (!supabase || !isSupabaseConfigured) return false;
  try {
    const payload: BackupRecordRow = {
      record_key: recordKey,
      state_json: stateJson,
      updated_at: updatedAtIso,
    };
    const { error, status } = await supabase
      .schema(BACKUP_SCHEMA)
      .from(BACKUP_TABLE)
      .upsert(payload, { onConflict: 'record_key' });

    if (error) {
      console.error('[StarryPets Backup] Supabase upsert 실패', {
        table: `${BACKUP_SCHEMA}.${BACKUP_TABLE}`,
        record_key: recordKey,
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
      record_key: recordKey,
      message: err instanceof Error ? err.message : String(err),
      error: err,
    });
    return false;
  }
}

/** Supabase public.starry_pets_backups에서 지정된 record_key들의 최신 백업 행 조회 */
export async function fetchBackupRecords(
  keys: readonly BackupRecordKey[] = ALL_BACKUP_RECORD_KEYS,
): Promise<BackupRecordRow[] | null> {
  if (!supabase || !isSupabaseConfigured) return null;
  try {
    const { data, error, status } = await supabase
      .schema(BACKUP_SCHEMA)
      .from(BACKUP_TABLE)
      .select('record_key, state_json, updated_at')
      .in('record_key', [...keys]);

    if (error) {
      console.error('[StarryPets Backup] Supabase select 실패', {
        table: `${BACKUP_SCHEMA}.${BACKUP_TABLE}`,
        keys,
        status,
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      return null;
    }
    if (!Array.isArray(data)) return [];
    return data.filter(
      (row): row is BackupRecordRow =>
        Boolean(row) &&
        isValidRecordKey(row.record_key) &&
        typeof row.state_json === 'object' &&
        row.state_json !== null &&
        typeof row.updated_at === 'string',
    );
  } catch (err) {
    console.error('[StarryPets Backup] Supabase select 예외', {
      table: `${BACKUP_SCHEMA}.${BACKUP_TABLE}`,
      keys,
      message: err instanceof Error ? err.message : String(err),
      error: err,
    });
    return null;
  }
}
