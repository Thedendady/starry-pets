import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** 가족 공용 동기화 테이블명 및 기본 가족 코드 */
export const FAMILY_SYNC_TABLE = 'family_sync_state';
export const DEFAULT_FAMILY_SYNC_CODE = 'kwon-family';

const DEVICE_ID_STORAGE_KEY = 'starry-pets-device-id';
const FAMILY_CODE_STORAGE_KEY = 'starry-pets-family-code';
const LOCAL_UPDATED_AT_KEY = 'starry-pets-sync-updated-at';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

/** 환경변수(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) 모두 설정된 경우에만 클라우드 활성화 */
export const isSupabaseConfigured = Boolean(rawUrl && rawAnonKey);

/**
 * Supabase 클라이언트 인스턴스
 * - 환경변수가 없으면 null을 반환해 기존 localStorage 단독 모드로 오류 없이 동작한다.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 4,
        },
      },
    })
  : null;

/** 가족 동기화 코드 정규화 (영문 소문자·숫자·하이픈·언더스코어, 3자 미만이면 기본 코드 반환) */
export function normalizeFamilySyncCode(raw: string | null | undefined): string {
  const cleaned = (raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '');
  return cleaned.length >= 3 ? cleaned.slice(0, 40) : DEFAULT_FAMILY_SYNC_CODE;
}

/** 저장된 가족 동기화 코드 조회 (미설정 시 기본값 'kwon-family' 자동 연결) */
export function getStoredFamilySyncCode(): string {
  if (typeof window === 'undefined') return DEFAULT_FAMILY_SYNC_CODE;
  try {
    const saved = window.localStorage.getItem(FAMILY_CODE_STORAGE_KEY);
    return normalizeFamilySyncCode(saved);
  } catch {
    return DEFAULT_FAMILY_SYNC_CODE;
  }
}

/** 가족 동기화 코드 저장 */
export function saveStoredFamilySyncCode(code: string): string {
  const normalized = normalizeFamilySyncCode(code);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(FAMILY_CODE_STORAGE_KEY, normalized);
    } catch {
      // 스토리지 접근 불가 환경 무시
    }
  }
  return normalized;
}

/** 현재 기기 고유 ID 조회 또는 최초 1회 발급 (Realtime 자기 변경 에코 차단용) */
export function getSyncDeviceId(): string {
  if (typeof window === 'undefined') return 'ssr-device';
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `dev-${crypto.randomUUID()}`
        : `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `dev-ephemeral-${Date.now().toString(36)}`;
  }
}

/** 로컬 상태 마지막 수정 시각(ISO 문자열) 조회 */
export function getLocalSyncUpdatedAt(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(LOCAL_UPDATED_AT_KEY);
  } catch {
    return null;
  }
}

/** 로컬 상태 마지막 수정 시각(ISO 문자열) 저장 */
export function setLocalSyncUpdatedAt(iso: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_UPDATED_AT_KEY, iso);
  } catch {
    // 무시
  }
}
