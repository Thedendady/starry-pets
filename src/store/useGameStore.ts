import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { BADGE_MAP, PET_LEVEL_MILESTONES } from '../data/badges';
import {
  DECOR_ITEM_MAP,
  DEFAULT_OWNED_DECOR_IDS,
  GIFT_BOX_POOL,
  getDecorItemById,
  getDefaultWelcomeDecorItem,
} from '../data/decorations';
import {
  GEAR_SETS,
  MAX_GEAR_ENHANCE_LEVEL,
  RARITY_META,
  SET_PASSIVE_MAP,
  WELCOME_GEAR_ID,
  createDefaultWelcomeGear,
  getDefaultWelcomeGearTemplate,
  getGearEnhanceCost,
  getGearEnhanceGain,
  rollRandomSetPassiveId,
  rollTowerRewardGear,
} from '../data/gears';
import {
  TOWER_DAILY_FREE_ATTEMPTS,
  TOWER_MAX_FLOOR,
  getUnlockedTowerCheckpoints,
} from '../data/tower';
import {
  MAX_PET_LEVEL,
  PET_GROWTH_THRESHOLDS,
  PET_SPECIES_LIST,
  getLegacyPetLevelExp,
  getNextPetLevelExp,
  getPetSpeciesById,
} from '../data/pets';
import {
  SHARED_BACKUP_KEY,
  loadLocalBackupMeta,
  type BackupRecordKey,
  type ProfileRecordKey,
} from '../lib/supabase';
import { MAX_INTERNAL_STAGE } from '../data/stages';
import { STUDY_AREA_META, getStudyAreaLabel } from '../data/studyAreas';
import type {
  ActiveQuizSession,
  AttendanceBonusNotice,
  BackupConflictInfo,
  BadgeUnlockNotice,
  ChildProfileMeta,
  CombatEquipment,
  DailyQuestState,
  DailyRecord,
  DecorCategory,
  EquipmentSlot,
  FeedResult,
  FoodType,
  GameState,
  GiftBoxResult,
  MainTab,
  OwnedPet,
  ParentSettings,
  StudyAreaStat,
  WeakAreaSummary,
  PetGrowthStage,
  PetSpeciesId,
  PetSpeciesMeta,
  PlacedDecor,
  RoomPlacement,
  StageProgress,
  StageThemeId,
  StatUpgrades,
  StudyGradeLevel,
  StudySubject,
  TowerRunSummary,
  TrophyTier,
  WeeklyStudyReport,
  WrongHistoryItem,
} from '../types/game';

export { MAX_PET_LEVEL, PET_GROWTH_THRESHOLDS, getNextPetLevelExp };

/** V5 보수적 학습 경제 상수 */
export const DAILY_ATTENDANCE_BONUS = 15;
export const STUDY_STARS_PER_CORRECT = 5;
export const STUDY_SET_COMPLETE_BONUS = 10;
export const STUDY_PET_EXP_PER_CORRECT = 8;
export const PET_LEVELUP_BONUS_STARS = 5;
export const TUTORIAL_COMPLETION_BONUS_STARS = 100;
/** 다음 날 오답 복습 정책 상수 (최대 3문제, 문제당 +10★, 일일 최대 +30★) */
export const NEXT_DAY_REVIEW_MAX_QUESTIONS = 3;
export const NEXT_DAY_REVIEW_BONUS_PER_CORRECT = 10;
export const DAILY_NEXT_DAY_REVIEW_STAR_CAP = 30;
/** 튜토리얼 환영 선물 기본 방 아이템·기본 모험 장비 (데이터 배열에서 최저가·기본 등급 자동 선정) */
export const TUTORIAL_WELCOME_DECOR = getDefaultWelcomeDecorItem();
export const TUTORIAL_WELCOME_GEAR_TEMPLATE = getDefaultWelcomeGearTemplate();

export const FOOD_CATALOG: Record<
  FoodType,
  { name: string; price: number; exp: number; description: string }
> = {
  normalSnack: {
    name: '일반 간식',
    price: 30,
    exp: 15,
    description: '바삭바삭 맛있는 별빛 비스킷! (경험치 +15)',
  },
  specialMeal: {
    name: '특제 영양식',
    price: 75,
    exp: 40,
    description: '쑥쑥 크는 프리미엄 특제 한 끼! (경험치 +40)',
  },
};

export const GIFT_BOX_PRICE = 100;
export const GIFT_BOX_DUPLICATE_REFUND = 30;
/** 펫별 차등 입양 가격 (기존 보유 펫 무영향, 웰시코기 최초 무료) */
export const PET_ADOPTION_PRICES: Record<PetSpeciesId, number> = {
  corgi: 0,
  cat: 300,
  triceratops: 450,
  mochi: 650,
  cloudy: 900,
  tyranno: 1150,
  spino: 1500,
};
export function getPetAdoptionPrice(speciesId: PetSpeciesId): number {
  return PET_ADOPTION_PRICES[speciesId] ?? 300;
}
/** 처음 시작 시 선택할 수 있는 기본 스타팅 아기 펫 3종 (PET_SPECIES_LIST 중 최저 입양가 3종 자동 선정) */
export const STARTER_PET_SPECIES_IDS: readonly PetSpeciesId[] = [...PET_SPECIES_LIST]
  .sort((a, b) => getPetAdoptionPrice(a.id) - getPetAdoptionPrice(b.id))
  .slice(0, 3)
  .map((pet) => pet.id);
/** 하루 첫 모험 무료, 두 번째 모험부터 50별 */
export const ADVENTURE_TICKET_PRICE = 50;
export function getAdventureEntryPriceByCount(adventuresPlayedToday: number): number {
  return adventuresPlayedToday <= 0 ? 0 : ADVENTURE_TICKET_PRICE;
}

export const MAX_STAT_LEVEL = 999;
export const MAX_MOVE_SPEED_LEVEL = 200;

export function getMaxStatLevel(stat: keyof StatUpgrades): number {
  return stat === 'moveSpeed' ? MAX_MOVE_SPEED_LEVEL : MAX_STAT_LEVEL;
}

/** V5 재설계 영구 강화 비용 곡선 (초반 30별 유지, 완만한 장기 성장: floor(30 + 13.5 * L^0.56)) */
export function getStatUpgradeCost(currentLevel: number): number {
  const lv = Math.max(0, currentLevel);
  return Math.floor(30 + 13.5 * Math.pow(lv, 0.56));
}

export const MAX_SKILL_LEVEL = 100;

/** V5 재설계 펫별 개별 스킬 강화 비용 곡선 (Lv.1->2 50별 유지: floor(50 + 26 * (L-1)^0.62)) */
export function getSkillUpgradeCost(currentLevel: number): number {
  const idx = Math.max(0, currentLevel - 1);
  return Math.floor(50 + 26 * Math.pow(idx, 0.62));
}

/** 성체 펫 경험치 공식 마이그레이션 현재 버전 (2 = V5 재설계 공식) */
export const CURRENT_EXP_FORMULA_VERSION = 2;

export function getTrophyTierForClears(clearCount: number): TrophyTier {
  if (clearCount >= 5) return 'gold';
  if (clearCount >= 3) return 'silver';
  if (clearCount >= 1) return 'bronze';
  return 'none';
}

export function calculatePetStage(exp: number): PetGrowthStage {
  if (exp >= PET_GROWTH_THRESHOLDS.adult) return 'adult';
  if (exp >= PET_GROWTH_THRESHOLDS.child) return 'child';
  if (exp >= PET_GROWTH_THRESHOLDS.baby) return 'baby';
  return 'egg';
}

export function getPetStageLabel(stage: PetGrowthStage): string {
  switch (stage) {
    case 'egg':
      return '알';
    case 'baby':
      return '아기';
    case 'child':
      return '어린이';
    case 'adult':
      return '성체';
  }
}

export function getPetGrowthProgress(exp: number, level = 1, levelExp = 0) {
  const stage = calculatePetStage(exp);
  const stageLabel = getPetStageLabel(stage);

  if (stage === 'adult') {
    const safeLv = Math.max(1, Math.min(MAX_PET_LEVEL, level));
    const isMaxLv = safeLv >= MAX_PET_LEVEL;
    const needed = getNextPetLevelExp(safeLv);
    const percent = isMaxLv
      ? 100
      : Math.min(100, Math.round((levelExp / Math.max(1, needed)) * 100));
    return {
      stage,
      stageLabel: `성체 Lv.${safeLv}`,
      currentInStage: isMaxLv ? needed : levelExp,
      nextThreshold: needed,
      percent,
      isMax: isMaxLv,
      isAdult: true,
      level: safeLv,
    };
  }

  const nextThreshold =
    stage === 'egg'
      ? PET_GROWTH_THRESHOLDS.baby
      : stage === 'baby'
        ? PET_GROWTH_THRESHOLDS.child
        : PET_GROWTH_THRESHOLDS.adult;
  const prevThreshold =
    stage === 'egg'
      ? PET_GROWTH_THRESHOLDS.egg
      : stage === 'baby'
        ? PET_GROWTH_THRESHOLDS.baby
        : PET_GROWTH_THRESHOLDS.child;
  const span = nextThreshold - prevThreshold;
  const currentInStage = Math.max(0, exp - prevThreshold);
  const percent = Math.min(100, Math.round((currentInStage / span) * 100));

  return {
    stage,
    stageLabel,
    currentInStage: exp,
    nextThreshold,
    percent,
    isMax: false,
    isAdult: false,
    level: 1,
  };
}

/** 한국 표준시(KST, UTC+9) 기준 YYYY-MM-DD 날짜 문자열 반환 */
export function getKstDateString(offsetDays = 0, baseMs = Date.now()): string {
  const kstMs = baseMs + 9 * 60 * 60 * 1000 + offsetDays * 24 * 60 * 60 * 1000;
  const d = new Date(kstMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayDateString(): string {
  return getKstDateString(0);
}

function getYesterdayDateString(): string {
  return getKstDateString(-1);
}

/** 기본 자녀 프로필 2종 (Theo, Eden) */
export function createDefaultProfiles(): ChildProfileMeta[] {
  return [
    { id: 'theo', name: 'Theo', createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'eden', name: 'Eden', createdAt: '2026-01-01T00:00:00.000Z' },
  ];
}

function sanitizeProfilesList(raw: unknown): ChildProfileMeta[] {
  if (!Array.isArray(raw)) return createDefaultProfiles();
  const seen = new Set<string>();
  const valid: ChildProfileMeta[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === 'object' &&
      typeof (item as ChildProfileMeta).id === 'string' &&
      /^[a-zA-Z0-9_-]{1,64}$/.test((item as ChildProfileMeta).id) &&
      (item as ChildProfileMeta).id !== SHARED_BACKUP_KEY &&
      typeof (item as ChildProfileMeta).name === 'string' &&
      (item as ChildProfileMeta).name.trim().length > 0 &&
      !seen.has((item as ChildProfileMeta).id)
    ) {
      seen.add((item as ChildProfileMeta).id);
      valid.push({
        id: (item as ChildProfileMeta).id,
        name: (item as ChildProfileMeta).name.trim().slice(0, 16),
        createdAt:
          typeof (item as ChildProfileMeta).createdAt === 'string'
            ? (item as ChildProfileMeta).createdAt
            : '2026-01-01T00:00:00.000Z',
      });
    }
  }
  return valid.length > 0 ? valid : createDefaultProfiles();
}

function sanitizeFixedGradeMap(
  raw: unknown,
): Record<StudySubject, StudyGradeLevel | null> {
  const defaults: Record<StudySubject, StudyGradeLevel | null> = {
    english: null,
    math: null,
    korean: null,
  };
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Record<string, unknown>;
  for (const subj of ['english', 'math', 'korean'] as StudySubject[]) {
    const v = obj[subj];
    if (typeof v === 'number' && v >= 1 && v <= 6) {
      defaults[subj] = Math.floor(v) as StudyGradeLevel;
    } else {
      defaults[subj] = null;
    }
  }
  return defaults;
}

/** KST YYYY-MM-DD 날짜 문자열을 offsetDays만큼 이동 */
export function shiftKstDate(dateStr: string, offsetDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1) + offsetDays * 86400000);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/** 최근 N일(기본 7일, KST 기준) 학부모용 주간 학습 리포트 순수 집계 함수 */
export function computeWeeklyStudyReport(
  dailyRecords: Record<string, DailyRecord>,
  days = 7,
  todayKst = getTodayDateString(),
  areaStatsByDate?: Record<string, Record<string, StudyAreaStat>>,
): WeeklyStudyReport {
  const safeDays = Math.max(1, Math.min(31, Math.floor(days)));
  const [y, m, d] = todayKst.split('-').map(Number);
  const baseUtcMs = Date.UTC(y || 2026, (m || 1) - 1, d || 1);

  const formatOffset = (offsetDays: number): string => {
    const dt = new Date(baseUtcMs + offsetDays * 24 * 60 * 60 * 1000);
    const yy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  };

  const startDate = formatOffset(-(safeDays - 1));
  const endDate = formatOffset(0);

  const solvedBySubject: Record<StudySubject, number> = {
    korean: 0,
    english: 0,
    math: 0,
  };
  const correctBySubject: Record<StudySubject, number> = {
    korean: 0,
    english: 0,
    math: 0,
  };
  let studyDays = 0;
  let nextDayReviewCorrectCount = 0;
  let adventuresPlayed = 0;

  for (let offset = -(safeDays - 1); offset <= 0; offset += 1) {
    const dateKey = formatOffset(offset);
    const rec = dailyRecords[dateKey];
    if (!rec) continue;
    const kSolved = rec.study?.korean?.solved ?? 0;
    const eSolved = rec.study?.english?.solved ?? 0;
    const mSolved = rec.study?.math?.solved ?? 0;
    const kCorrect = rec.study?.korean?.correct ?? 0;
    const eCorrect = rec.study?.english?.correct ?? 0;
    const mCorrect = rec.study?.math?.correct ?? 0;
    const revCorrect = rec.nextDayReviewCorrectCount ?? 0;

    solvedBySubject.korean += kSolved;
    solvedBySubject.english += eSolved;
    solvedBySubject.math += mSolved;
    correctBySubject.korean += kCorrect;
    correctBySubject.english += eCorrect;
    correctBySubject.math += mCorrect;
    nextDayReviewCorrectCount += revCorrect;
    adventuresPlayed += rec.adventuresPlayed ?? 0;

    if (kSolved + eSolved + mSolved > 0 || revCorrect > 0) {
      studyDays += 1;
    }
  }

  const totalSolved =
    solvedBySubject.korean + solvedBySubject.english + solvedBySubject.math;
  const totalFirstTryCorrect =
    correctBySubject.korean + correctBySubject.english + correctBySubject.math;
  const firstTryAccuracyPct =
    totalSolved > 0 ? Math.round((totalFirstTryCorrect / totalSolved) * 100) : 0;

  // 최근 7일 세부 영역별 오답률 집계 → 상위 취약 영역 최대 2개
  const weakAreas: WeakAreaSummary[] = [];
  if (areaStatsByDate && typeof areaStatsByDate === 'object') {
    const agg: Record<string, { solved: number; wrong: number }> = {};
    for (let i = 0; i < safeDays; i++) {
      const dateStr = shiftKstDate(endDate, -i);
      const dayMap = areaStatsByDate[dateStr];
      if (!dayMap || typeof dayMap !== 'object') continue;
      for (const [areaKey, stat] of Object.entries(dayMap)) {
        if (!stat || typeof stat.solved !== 'number') continue;
        if (!agg[areaKey]) agg[areaKey] = { solved: 0, wrong: 0 };
        agg[areaKey].solved += Math.max(0, stat.solved);
        agg[areaKey].wrong += Math.max(0, stat.wrong ?? 0);
      }
    }
    const ranked = Object.entries(agg)
      .filter(([, s]) => s.solved >= 1 && s.wrong > 0)
      .map(([areaKey, s]) => {
        const meta = STUDY_AREA_META[areaKey];
        const wrongRatePct = Math.round((s.wrong / s.solved) * 100);
        return {
          areaKey,
          label: getStudyAreaLabel(areaKey),
          subject: meta?.subject ?? ('english' as StudySubject),
          solved: s.solved,
          wrong: s.wrong,
          wrongRatePct,
        };
      })
      .sort((a, b) => b.wrongRatePct - a.wrongRatePct || b.wrong - a.wrong)
      .slice(0, 2);
    weakAreas.push(...ranked);
  }

  return {
    days: safeDays,
    startDate,
    endDate,
    studyDays,
    solvedBySubject,
    correctBySubject,
    totalSolved,
    totalFirstTryCorrect,
    firstTryAccuracyPct,
    nextDayReviewCorrectCount,
    adventuresPlayed,
    weakAreas,
  };
}

/** 가구 드래그 영역 클램핑 (벽면 y: 12~44%, 바닥 y: 52~88%, x: 10~90%) */
export function clampDecorPosition(
  category: 'bed' | 'window' | 'rug' | 'toy' | 'wall',
  x: number,
  y: number,
): { x: number; y: number } {
  const isWall = category === 'window' || category === 'wall';
  return {
    x: Math.round(Math.max(10, Math.min(90, x)) * 10) / 10,
    y: Math.round(
      (isWall ? Math.max(12, Math.min(44, y)) : Math.max(52, Math.min(88, y))) * 10,
    ) / 10,
  };
}

function makeDefaultPlaced(id: string): PlacedDecor {
  const item = getDecorItemById(id);
  return { id, x: item?.x ?? 50, y: item?.y ?? 70 };
}

function getThemeForStage(stage: number): StageThemeId {
  const slot = ((Math.max(1, stage) - 1) % 10) + 1;
  if (slot <= 2) return 'meadow';
  if (slot <= 4) return 'toy_castle';
  if (slot <= 6) return 'candy_forest';
  if (slot <= 8) return 'volcano_canyon';
  return 'space_station';
}

function createInitialStageProgress(): Record<number, StageProgress> {
  const levels = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const progress: Record<number, StageProgress> = {};
  for (const level of levels) {
    progress[level] = {
      stage: level,
      theme: getThemeForStage(level),
      unlocked: level === 1,
      clearCount: 0,
      bossFigureUnlocked: false,
      trophyTier: 'none' as TrophyTier,
    };
  }
  return progress;
}

export function createEmptyDailyRecord(date: string): DailyRecord {
  return {
    date,
    study: {
      english: { solved: 0, correct: 0 },
      math: { solved: 0, correct: 0 },
      korean: { solved: 0, correct: 0 },
    },
    adventuresPlayed: 0,
  };
}

/** Zustand selector(getTodayRecord)에서 매 렌더 새 객체 반환으로 인한 React 19 무한 루프 방지용 날짜별 캐시 */
const emptyDailyRecordCache = new Map<string, DailyRecord>();
function getCachedEmptyDailyRecord(date: string): DailyRecord {
  let cached = emptyDailyRecordCache.get(date);
  if (!cached) {
    cached = createEmptyDailyRecord(date);
    emptyDailyRecordCache.set(date, cached);
  }
  return cached;
}

function createInitialPet(speciesId: PetSpeciesId = 'corgi', asBaby = false): OwnedPet {
  const meta = getPetSpeciesById(speciesId);
  return {
    id: asBaby ? `pet-starter-${speciesId}-${Date.now()}` : `pet-initial-${speciesId}`,
    speciesId,
    nickname: meta.defaultNickname,
    exp: asBaby ? PET_GROWTH_THRESHOLDS.baby : 0,
    stage: asBaby ? 'baby' : 'egg',
    level: 1,
    levelExp: 0,
    equippedAccessoryId: null,
    adoptedAt: getTodayDateString(),
  };
}

/** 기존 세이브에 별·학습·펫·출석 등 실제 플레이 이력이 있는지 판별 (구버전 마이그레이션 시 튜토리얼 자동 완료용) */
function hasExistingPlayProgress(state: Partial<GameState>): boolean {
  if ((state.stars ?? 0) > 0) return true;
  if ((state.totalProblemsSolved ?? 0) > 0) return true;
  if ((state.totalAttendanceDays ?? 0) > 0) return true;
  if ((state.highestStageCleared ?? 0) > 0) return true;
  if (Array.isArray(state.unlockedBadgeIds) && state.unlockedBadgeIds.length > 0) return true;
  if (state.dailyRecords && Object.keys(state.dailyRecords).length > 0) return true;
  if (
    Array.isArray(state.pets) &&
    (state.pets.length > 1 ||
      state.pets.some((p) => (p.exp ?? 0) > 0 || p.stage !== 'egg'))
  ) {
    return true;
  }
  return false;
}

/** 구버전(string) 및 신규(PlacedDecor + 다중 슬롯) RoomPlacement 안전 마이그레이션 */
/** 구세이브(v12 이하) 장비 인벤토리의 /assets/.../.png 경로를 .webp로 안전 보정 */
function normalizeEquipmentAssetPaths(rawList: unknown): CombatEquipment[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((item) => {
    if (
      item &&
      typeof item === 'object' &&
      typeof (item as CombatEquipment).assetPath === 'string' &&
      /^\/assets\/(?:rooms|furniture|items|monsters|pets)\/.+\.png$/i.test(
        (item as CombatEquipment).assetPath,
      )
    ) {
      return {
        ...(item as CombatEquipment),
        assetPath: (item as CombatEquipment).assetPath.replace(/\.png$/i, '.webp'),
      };
    }
    return item as CombatEquipment;
  });
}

function sanitizePersistedState(state: Partial<GameState>) {
  const validOwned = new Set<string>(DEFAULT_OWNED_DECOR_IDS);
  if (Array.isArray(state.ownedDecorIds)) {
    for (const id of state.ownedDecorIds) {
      if (DECOR_ITEM_MAP[id]) validOwned.add(id);
    }
  }

  const rawPlace = state.roomPlacement as Record<string, unknown> | undefined;

  const parseSingle = (
    val: unknown,
    cat: 'bed' | 'window' | 'rug',
    fallbackId: string | null,
  ): PlacedDecor | null => {
    if (typeof val === 'string' && DECOR_ITEM_MAP[val] && validOwned.has(val)) {
      return makeDefaultPlaced(val);
    }
    if (
      val &&
      typeof val === 'object' &&
      'id' in val &&
      typeof (val as PlacedDecor).id === 'string'
    ) {
      const p = val as PlacedDecor;
      if (DECOR_ITEM_MAP[p.id] && validOwned.has(p.id)) {
        const clamped = clampDecorPosition(cat, Number(p.x) || 50, Number(p.y) || 70);
        return { id: p.id, ...clamped };
      }
    }
    return fallbackId ? makeDefaultPlaced(fallbackId) : null;
  };

  const parseMulti = (
    arrVal: unknown,
    legacyVal: unknown,
    cat: 'toy' | 'wall',
  ): PlacedDecor[] => {
    const seen = new Set<string>();
    const out: PlacedDecor[] = [];
    if (Array.isArray(arrVal)) {
      for (const entry of arrVal) {
        if (entry && typeof entry === 'object' && typeof (entry as PlacedDecor).id === 'string') {
          const p = entry as PlacedDecor;
          if (DECOR_ITEM_MAP[p.id] && validOwned.has(p.id) && !seen.has(p.id)) {
            seen.add(p.id);
            const clamped = clampDecorPosition(cat, Number(p.x) || 50, Number(p.y) || 70);
            out.push({ id: p.id, ...clamped });
          }
        }
      }
    } else if (
      typeof legacyVal === 'string' &&
      DECOR_ITEM_MAP[legacyVal] &&
      validOwned.has(legacyVal)
    ) {
      out.push(makeDefaultPlaced(legacyVal));
    }
    return out;
  };

  const themeId =
    typeof rawPlace?.theme === 'string' &&
    DECOR_ITEM_MAP[rawPlace.theme] &&
    validOwned.has(rawPlace.theme)
      ? rawPlace.theme
      : 'theme-sunny-room';

  const roomPlacement: RoomPlacement = {
    theme: themeId,
    bed: parseSingle(rawPlace?.bed, 'bed', 'bed-cloud-sofa'),
    window: parseSingle(rawPlace?.window, 'window', 'window-sunny-wood'),
    rug: parseSingle(rawPlace?.rug, 'rug', 'rug-star-yellow'),
    toys: parseMulti(rawPlace?.toys, rawPlace?.toy, 'toy'),
    wallDecos: parseMulti(rawPlace?.wallDecos, rawPlace?.wall, 'wall'),
  };

  const needsExpMigration = (state.expFormulaVersion ?? 1) < CURRENT_EXP_FORMULA_VERSION;
  const pets = (Array.isArray(state.pets) && state.pets.length > 0
    ? state.pets
    : [createInitialPet()]
  ).map((pet) => {
    const wasAdult = pet.stage === 'adult';
    const safeExp = wasAdult
      ? Math.max(PET_GROWTH_THRESHOLDS.adult, pet.exp ?? 0)
      : Math.max(0, pet.exp ?? 0);
    const safeStage = wasAdult ? 'adult' : calculatePetStage(safeExp);
    const safeLevel = Math.max(1, Math.min(MAX_PET_LEVEL, Math.floor(pet.level ?? 1) || 1));
    const rawLevelExp = Math.max(0, Math.floor(pet.levelExp ?? 0) || 0);
    const newNeed = getNextPetLevelExp(safeLevel);

    // 구 경험치 공식 세이브(expFormulaVersion < 2)인 성체 펫만 진행률을 비례 변환 (1회 멱등 보장, 레벨 변동 0)
    let safeLevelExp = rawLevelExp;
    if (safeStage === 'adult') {
      if (needsExpMigration) {
        const oldNeed = Math.max(1, getLegacyPetLevelExp(safeLevel));
        const ratio = Math.max(0, Math.min(0.9999, rawLevelExp / oldNeed));
        safeLevelExp = Math.min(newNeed - 1, Math.floor(ratio * newNeed));
      } else {
        safeLevelExp = Math.min(newNeed - 1, rawLevelExp);
      }
    }

    return {
      ...pet,
      exp: safeExp,
      stage: safeStage,
      level: safeLevel,
      levelExp: safeLevelExp,
      equippedAccessoryId: null,
    };
  });

  const hatchedIds = pets.filter((p) => p.stage !== 'egg').map((p) => p.id);
  const rawActive = Array.isArray(state.activeRoomPetIds)
    ? state.activeRoomPetIds.filter((id) => hatchedIds.includes(id))
    : [];
  const activeRoomPetIds =
    rawActive.length > 0 ? rawActive.slice(0, 6) : hatchedIds.slice(0, 6);

  // 모험 출전 펫 유효성 검사 (부화한 펫만 허용, 없으면 첫 부화 펫 자동 지정)
  const rawAdvPetId =
    typeof state.selectedAdventurePetId === 'string' &&
    hatchedIds.includes(state.selectedAdventurePetId)
      ? state.selectedAdventurePetId
      : hatchedIds[0] ?? null;

  // 무한 스테이지 안전 마이그레이션 (기존 highestStageCleared 기반)
  const legacyHighest = Math.max(0, Number(state.highestStageCleared ?? 0) || 0);
  const rawCurrentStage =
    typeof state.currentStage === 'number' && state.currentStage >= 1
      ? Math.min(MAX_INTERNAL_STAGE, Math.floor(state.currentStage))
      : Math.min(MAX_INTERNAL_STAGE, Math.max(1, legacyHighest + 1));

  const petAccessories: Record<string, string | null> = {};
  const petSkillLevels: Record<string, number> = {};
  const fallbackSkillLv = Math.max(1, Math.min(MAX_SKILL_LEVEL, Number(state.petSkillLevel ?? 1) || 1));
  for (const p of pets) {
    petAccessories[p.id] = p.equippedAccessoryId ?? null;
    const rawLv = state.petSkillLevels?.[p.id];
    petSkillLevels[p.id] = Math.max(
      1,
      Math.min(MAX_SKILL_LEVEL, typeof rawLv === 'number' ? Math.floor(rawLv) : fallbackSkillLv),
    );
  }

  const completedSessionIds = Array.isArray(state.completedSessionIds)
    ? state.completedSessionIds
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
        .slice(-200)
    : [];

  const wrongHistory: WrongHistoryItem[] = Array.isArray(state.wrongHistory)
    ? state.wrongHistory
        .filter(
          (item): item is WrongHistoryItem =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.questionId === 'string' &&
            typeof item.subject === 'string' &&
            typeof item.wrongDate === 'string' &&
            typeof item.reviewed === 'boolean',
        )
        .slice(-300)
    : [];

  const rawSession = state.activeQuizSession;
  const activeQuizSession: ActiveQuizSession | null =
    rawSession &&
    typeof rawSession === 'object' &&
    typeof rawSession.sessionId === 'string' &&
    Array.isArray(rawSession.questionIds) &&
    rawSession.questionIds.length > 0 &&
    !completedSessionIds.includes(rawSession.sessionId)
      ? rawSession
      : null;

  const celebratedThemeRoomSets: string[] = Array.isArray(state.celebratedThemeRoomSets)
    ? state.celebratedThemeRoomSets.filter((n): n is string => typeof n === 'string')
    : [];

  // 구세이브(seenUnlockedBadgeIds 없음) 불러올 때는 이미 보유 중이던 뱃지를 자동 확인 처리해
  // 옛날 뱃지가 처음부터 "신규" 스티커 연출로 뜨지 않게 한다.
  const currentUnlockedBadges = Array.isArray(state.unlockedBadgeIds)
    ? state.unlockedBadgeIds.filter((id): id is string => typeof id === 'string')
    : [];
  const seenUnlockedBadgeIds: string[] = Array.isArray(state.seenUnlockedBadgeIds)
    ? state.seenUnlockedBadgeIds.filter((id): id is string => typeof id === 'string')
    : [...currentUnlockedBadges];

  // 1) 보유 장비 목록의 구세이브 이미지 경로(/assets/.../.png -> .webp) 안전 보정
  const equipmentInventory: CombatEquipment[] = normalizeEquipmentAssetPaths(
    state.equipmentInventory,
  );

  // 2) V7 별빛 도전의 탑 상태 안전 보정 (v12 구세이브 및 JSON/Supabase 복원 완벽 호환)
  const towerHighestFloor = Math.max(
    0,
    Math.min(TOWER_MAX_FLOOR, Math.floor(Number(state.towerHighestFloor ?? 0) || 0)),
  );
  const towerDailyAttemptsDate =
    typeof state.towerDailyAttemptsDate === 'string' ? state.towerDailyAttemptsDate : '';
  const towerDailyAttemptsUsed = Math.max(
    0,
    Math.min(99, Math.floor(Number(state.towerDailyAttemptsUsed ?? 0) || 0)),
  );
  const towerTotalRuns = Math.max(0, Math.floor(Number(state.towerTotalRuns ?? 0) || 0));
  const towerTotalMonstersKilled = Math.max(
    0,
    Math.floor(Number(state.towerTotalMonstersKilled ?? 0) || 0),
  );
  const towerDefeatedBossIds: string[] = Array.isArray(state.towerDefeatedBossIds)
    ? Array.from(
        new Set(
          state.towerDefeatedBossIds.filter(
            (id): id is string => typeof id === 'string' && id.length > 0,
          ),
        ),
      )
    : [];
  const towerBossKillCounts: Record<string, number> = {};
  if (state.towerBossKillCounts && typeof state.towerBossKillCounts === 'object') {
    for (const [k, v] of Object.entries(state.towerBossKillCounts)) {
      const n = Math.max(0, Math.floor(Number(v) || 0));
      if (k && n > 0) towerBossKillCounts[k] = n;
    }
  }
  const towerPetHighestFloors: Record<string, number> = {};
  if (state.towerPetHighestFloors && typeof state.towerPetHighestFloors === 'object') {
    for (const [k, v] of Object.entries(state.towerPetHighestFloors)) {
      const n = Math.max(0, Math.min(TOWER_MAX_FLOOR, Math.floor(Number(v) || 0)));
      if (k && n > 0) towerPetHighestFloors[k] = n;
    }
  }
  const towerPetDefeatedBossIds: Record<string, string[]> = {};
  if (state.towerPetDefeatedBossIds && typeof state.towerPetDefeatedBossIds === 'object') {
    for (const [k, v] of Object.entries(state.towerPetDefeatedBossIds)) {
      if (k && Array.isArray(v)) {
        towerPetDefeatedBossIds[k] = Array.from(
          new Set(v.filter((id): id is string => typeof id === 'string' && id.length > 0)),
        );
      }
    }
  }

  // V14 중복 출제 방지 큐(최대 60), 3분 퀘스트, 영역 통계, 집중 연습 영역 정리
  const recentQuestionIds = Array.isArray(state.recentQuestionIds)
    ? state.recentQuestionIds
        .filter((id): id is string => typeof id === 'string' && id.length > 0)
        .slice(-60)
    : [];
  const rawQuest = state.dailyQuest;
  const dailyQuest: DailyQuestState =
    rawQuest && typeof rawQuest === 'object' && typeof rawQuest.date === 'string'
      ? {
          date: rawQuest.date,
          english: Math.max(0, Math.floor(Number(rawQuest.english) || 0)),
          math: Math.max(0, Math.floor(Number(rawQuest.math) || 0)),
          korean: Math.max(0, Math.floor(Number(rawQuest.korean) || 0)),
          claimed: Boolean(rawQuest.claimed),
        }
      : { date: '', english: 0, math: 0, korean: 0, claimed: false };
  const areaStatsByDate: Record<string, Record<string, StudyAreaStat>> = {};
  if (state.areaStatsByDate && typeof state.areaStatsByDate === 'object') {
    for (const [dKey, dayObj] of Object.entries(state.areaStatsByDate)) {
      if (!dKey || !dayObj || typeof dayObj !== 'object') continue;
      const cleanDay: Record<string, StudyAreaStat> = {};
      for (const [aKey, stat] of Object.entries(dayObj)) {
        if (stat && typeof stat === 'object') {
          cleanDay[aKey] = {
            solved: Math.max(0, Math.floor(Number((stat as StudyAreaStat).solved) || 0)),
            wrong: Math.max(0, Math.floor(Number((stat as StudyAreaStat).wrong) || 0)),
          };
        }
      }
      areaStatsByDate[dKey] = cleanDay;
    }
  }
  const focusedWeakAreas = Array.isArray(state.focusedWeakAreas)
    ? Array.from(
        new Set(
          state.focusedWeakAreas.filter(
            (id): id is string => typeof id === 'string' && id.length > 0,
          ),
        ),
      )
    : [];

  return {
    ownedDecorIds: [...validOwned],
    roomPlacement,
    pets,
    petAccessories,
    petSkillLevels,
    activeRoomPetIds,
    selectedAdventurePetId: rawAdvPetId,
    currentStage: rawCurrentStage,
    equipmentInventory,
    expFormulaVersion: CURRENT_EXP_FORMULA_VERSION,
    activeQuizSession,
    completedSessionIds,
    wrongHistory,
    celebratedThemeRoomSets,
    seenUnlockedBadgeIds,
    towerHighestFloor,
    towerDailyAttemptsDate,
    towerDailyAttemptsUsed,
    towerTotalRuns,
    towerTotalMonstersKilled,
    towerDefeatedBossIds,
    towerBossKillCounts,
    towerPetHighestFloors,
    towerPetDefeatedBossIds,
    recentQuestionIds,
    dailyQuest,
    areaStatsByDate,
    focusedWeakAreas,
  };
}

function createInitialGameState(): GameState {
  const initialPet = createInitialPet();
  return {
    stars: 0,
    activeTab: 'room',
    soundEnabled: true,

    pets: [initialPet],
    currentPetId: initialPet.id,
    activeRoomPetIds: [],
    adultPetFigures: [],

    foodInventory: { normalSnack: 0, specialMeal: 0 },

    petAccessories: { [initialPet.id]: null },
    ownedDecorIds: [...DEFAULT_OWNED_DECOR_IDS],
    roomPlacement: {
      theme: 'theme-sunny-room',
      bed: makeDefaultPlaced('bed-cloud-sofa'),
      window: makeDefaultPlaced('window-sunny-wood'),
      rug: makeDefaultPlaced('rug-star-yellow'),
      toys: [],
      wallDecos: [],
    },

    equipmentInventory: [],
    equippedGear: { hat: null, cape: null, charm: null },

    statUpgrades: { moveSpeed: 0, attackSpeed: 0, attackPower: 0, maxHp: 0 },
    petSkillLevel: 1,
    petSkillLevels: { [initialPet.id]: 1 },

    selectedAdventurePetId: null,
    currentStage: 1,
    stageProgress: createInitialStageProgress(),

    solvedQuestionIds: {},
    totalProblemsSolved: 0,
    perfectSetCount: 0,
    subjectSolvedCounts: { english: 0, math: 0, korean: 0 },
    subjectPerfectCounts: { english: 0, math: 0, korean: 0 },
    highScoreStreakByKey: {},
    masteredStageKeys: [],
    allRounderDates: [],
    reviewCorrectCount: 0,
    currentCorrectCombo: 0,
    maxCorrectCombo: 0,
    earlyBirdCount: 0,
    weekendStudyDates: [],
    totalBossClears: 0,
    highestStageCleared: 0,
    unlockedBadgeIds: [],
    unlockedBadgeDates: {},
    badgeToastQueue: [],

    lastAttendanceDate: null,
    attendanceStreak: 0,
    maxAttendanceStreak: 0,
    totalAttendanceDays: 0,
    pendingAttendanceBonus: null,

    parentSettings: {
      fixedGradeBySubject: { english: null, math: null, korean: null },
      dailyAdventureLimit: null,
    },
    dailyRecords: {},
    activeQuizSession: null,
    completedSessionIds: [],
    wrongHistory: [],
    profiles: createDefaultProfiles(),
    profileSnapshots: {},
    expFormulaVersion: CURRENT_EXP_FORMULA_VERSION,
    starterSelected: false,
    tutorialCompleted: false,
    tutorialRewardClaimed: false,
    celebratedThemeRoomSets: [],
    seenUnlockedBadgeIds: [],
    towerHighestFloor: 0,
    towerDailyAttemptsDate: '',
    towerDailyAttemptsUsed: 0,
    towerTotalRuns: 0,
    towerTotalMonstersKilled: 0,
    towerDefeatedBossIds: [],
    towerBossKillCounts: {},
    towerPetHighestFloors: {},
    towerPetDefeatedBossIds: {},
    recentQuestionIds: [],
    dailyQuest: { date: '', english: 0, math: 0, korean: 0, claimed: false },
    areaStatsByDate: {},
    focusedWeakAreas: [],
  };
}

/** 신규 뱃지 잠금 해제 + 획득 날짜 기록 + 소량 보너스 별 정산 */
function unlockBadgesInternal(
  candidateIds: string[],
  currentUnlocked: string[],
  currentDates: Record<string, string>,
): {
  nextUnlocked: string[];
  nextDates: Record<string, string>;
  bonusStars: number;
  notices: BadgeUnlockNotice[];
} {
  const set = new Set(currentUnlocked);
  const dates = { ...currentDates };
  const today = getTodayDateString();
  let bonusStars = 0;
  const notices: BadgeUnlockNotice[] = [];

  for (const id of candidateIds) {
    if (set.has(id)) continue;
    const meta = BADGE_MAP[id];
    if (!meta) continue;
    set.add(id);
    dates[id] = today;
    bonusStars += meta.rewardStars;
    notices.push({
      badgeId: meta.id,
      title: meta.title,
      icon: meta.icon,
      rewardStars: meta.rewardStars,
    });
  }

  return { nextUnlocked: [...set], nextDates: dates, bonusStars, notices };
}

export interface StudySessionCommitResult {
  recommendNextGrade: boolean;
  newlyMastered: boolean;
  newBadges: BadgeUnlockNotice[];
  /** 이미 보상이 지급된 sessionId 재제출 시 true */
  alreadyCompleted?: boolean;
}

/** 프로필별(theo, eden, 사용자 추가 프로필) 순수 게임 상태 추출 (과목별 학년 고정 포함) */
function extractProfileState(s: GameState) {
  return {
    stars: s.stars,
    pets: s.pets,
    currentPetId: s.currentPetId,
    selectedAdventurePetId: s.selectedAdventurePetId,
    currentStage: s.currentStage,
    activeRoomPetIds: s.activeRoomPetIds,
    adultPetFigures: s.adultPetFigures,
    foodInventory: s.foodInventory,
    petAccessories: s.petAccessories,
    ownedDecorIds: s.ownedDecorIds,
    roomPlacement: s.roomPlacement,
    equipmentInventory: s.equipmentInventory,
    equippedGear: s.equippedGear,
    statUpgrades: s.statUpgrades,
    petSkillLevel: s.petSkillLevel,
    petSkillLevels: s.petSkillLevels,
    stageProgress: s.stageProgress,
    solvedQuestionIds: s.solvedQuestionIds,
    totalProblemsSolved: s.totalProblemsSolved,
    perfectSetCount: s.perfectSetCount,
    subjectSolvedCounts: s.subjectSolvedCounts,
    subjectPerfectCounts: s.subjectPerfectCounts,
    highScoreStreakByKey: s.highScoreStreakByKey,
    masteredStageKeys: s.masteredStageKeys,
    allRounderDates: s.allRounderDates,
    reviewCorrectCount: s.reviewCorrectCount,
    currentCorrectCombo: s.currentCorrectCombo,
    maxCorrectCombo: s.maxCorrectCombo,
    earlyBirdCount: s.earlyBirdCount,
    weekendStudyDates: s.weekendStudyDates,
    totalBossClears: s.totalBossClears,
    highestStageCleared: s.highestStageCleared,
    unlockedBadgeIds: s.unlockedBadgeIds,
    unlockedBadgeDates: s.unlockedBadgeDates,
    lastAttendanceDate: s.lastAttendanceDate,
    attendanceStreak: s.attendanceStreak,
    maxAttendanceStreak: s.maxAttendanceStreak,
    totalAttendanceDays: s.totalAttendanceDays,
    dailyRecords: s.dailyRecords,
    activeQuizSession: s.activeQuizSession,
    completedSessionIds: s.completedSessionIds,
    wrongHistory: s.wrongHistory,
    fixedGradeBySubject: sanitizeFixedGradeMap(s.parentSettings?.fixedGradeBySubject),
    expFormulaVersion: s.expFormulaVersion ?? CURRENT_EXP_FORMULA_VERSION,
    starterSelected: s.starterSelected,
    tutorialCompleted: s.tutorialCompleted,
    tutorialRewardClaimed: s.tutorialRewardClaimed,
    celebratedThemeRoomSets: s.celebratedThemeRoomSets ?? [],
    seenUnlockedBadgeIds: s.seenUnlockedBadgeIds ?? [],
    towerHighestFloor: s.towerHighestFloor ?? 0,
    towerDailyAttemptsDate: s.towerDailyAttemptsDate ?? '',
    towerDailyAttemptsUsed: s.towerDailyAttemptsUsed ?? 0,
    towerTotalRuns: s.towerTotalRuns ?? 0,
    towerTotalMonstersKilled: s.towerTotalMonstersKilled ?? 0,
    towerDefeatedBossIds: s.towerDefeatedBossIds ?? [],
    towerBossKillCounts: s.towerBossKillCounts ?? {},
    towerPetHighestFloors: s.towerPetHighestFloors ?? {},
    towerPetDefeatedBossIds: s.towerPetDefeatedBossIds ?? {},
    recentQuestionIds: s.recentQuestionIds ?? [],
    dailyQuest: s.dailyQuest ?? { date: '', english: 0, math: 0, korean: 0, claimed: false },
    areaStatsByDate: s.areaStatsByDate ?? {},
    focusedWeakAreas: s.focusedWeakAreas ?? [],
  };
}

function createFreshProfilePayload(): Record<string, unknown> {
  return extractProfileState(createInitialGameState());
}

/** 공용 가족 설정 상태(shared) 추출 */
function extractSharedState(s: GameState & { activeProfileKey?: string }) {
  return {
    soundEnabled: s.soundEnabled,
    parentSettings: {
      dailyAdventureLimit: s.parentSettings.dailyAdventureLimit,
      pinEnabled: s.parentSettings.pinEnabled ?? false,
      pinCode: s.parentSettings.pinCode ?? null,
    },
    profiles: s.profiles,
    activeProfileKey: s.activeProfileKey ?? s.profiles[0]?.id ?? 'theo',
  };
}

/** localStorage(starry-pets-storage-v4) 영속 저장용 전체 상태 추출 */
function extractPersistableState(s: GameState & { activeProfileKey?: string }) {
  const activeKey = s.activeProfileKey ?? s.profiles[0]?.id ?? 'theo';
  const activeSnap = extractProfileState(s);
  return {
    ...activeSnap,
    soundEnabled: s.soundEnabled,
    parentSettings: s.parentSettings,
    profiles: s.profiles,
    activeProfileKey: activeKey,
    profileSnapshots: {
      ...s.profileSnapshots,
      [activeKey]: activeSnap,
    },
  };
}

export type TutorialStep = 1 | 2 | 3 | 4 | 5 | 6;

let pendingAppReloadTriggered = false;

export interface GameStore extends GameState {
  /** 오프라인 우선 자동 백업 대기 플래그 (localStorage partialize 제외, 별도 메타 키로 영속화) */
  pendingBackup: boolean;
  /** 클라우드 백업 진행 중 / 마지막 백업 시각 / 충돌 정보 (비영구 UI 메타데이터) */
  isBackupSyncing: boolean;
  lastCloudBackupAt: string | null;
  backupConflict: BackupConflictInfo | null;
  /** PWA 새 버전 활성화 후 학습/전투 종료 시 1회 안전 새로고침 대기 플래그 */
  pendingAppUpdate: boolean;
  isQuizInProgress: boolean;
  isBattleInProgress: boolean;
  /** 현재 활성 프로필 백업 키 (기본 'theo', 자녀 프로필 전환 지원) */
  activeProfileKey: ProfileRecordKey;
  /** 자녀 프로필 전환 / 추가 / 이름 수정 / 조회 */
  switchProfile: (profileId: ProfileRecordKey) => boolean;
  addProfile: (name: string) => ChildProfileMeta | null;
  renameProfile: (profileId: ProfileRecordKey, name: string) => boolean;
  getActiveProfile: () => ChildProfileMeta;
  /** 현재 활성 프로필의 최근 N일(기본 7일) 주간 학습 리포트 계산 */
  getWeeklyReport: (days?: number, todayKst?: string) => WeeklyStudyReport;
  /** 온보딩 스타팅 선택 및 6단계 튜토리얼 런타임 상태 (비영구 UI 메타데이터) */
  showStarterPicker: boolean;
  tutorialActive: boolean;
  tutorialStep: TutorialStep;
  tutorialQuizAnswered: boolean;
  tutorialGearEquipped: boolean;
  tutorialGearEnhanced: boolean;
  tutorialGearEnhanceResult: {
    gearName: string;
    nextLevel: number;
    atkGain: number;
    hpGain: number;
  } | null;
  tutorialWelcomeGearId: string | null;
  tutorialReplayMode: boolean;
  tutorialToast: string | null;
  setPendingBackup: (pending: boolean) => void;
  setBackupUiMeta: (partial: {
    pendingBackup?: boolean;
    isSyncing?: boolean;
    lastSyncedAt?: string | null;
    conflict?: BackupConflictInfo | null;
  }) => void;
  setPendingAppUpdate: (pending: boolean) => void;
  setQuizInProgress: (active: boolean) => void;
  setBattleInProgress: (active: boolean) => void;
  applyPendingAppUpdateIfSafe: () => boolean;
  getAllBackupKeys: () => BackupRecordKey[];
  getBackupRecordPayload: (key: BackupRecordKey) => Record<string, unknown> | null;
  applyRestoredBackup: (key: BackupRecordKey, stateJson: Record<string, unknown>) => boolean;
  selectStarterPet: (speciesId: PetSpeciesId) => void;
  completeTutorialPetTouch: () => void;
  completeTutorialDecorPlaced: () => void;
  completeTutorialGearEquip: (gearId: string) => void;
  confirmTutorialUpgradeGuide: () => void;
  completeTutorial: () => void;
  skipTutorial: () => void;
  startTutorialReplay: () => void;
  dismissTutorialToast: () => void;
  setActiveTab: (tab: MainTab) => void;
  toggleSound: () => void;
  checkDailyAttendance: () => AttendanceBonusNotice | null;
  dismissAttendanceBonus: () => void;
  dismissNextBadgeToast: () => void;
  spendStars: (amount: number) => boolean;
  addPetExp: (amount: number) => FeedResult;
  buyFood: (foodType: FoodType) => boolean;
  feedCurrentPet: (foodType: FoodType) => FeedResult;
  buyDecorItem: (itemId: string) => boolean;
  markThemeRoomCelebrated: (setName: string) => void;
  markBadgesSeen: (badgeIds: string[]) => void;
  toggleEquipDecorItem: (itemId: string, targetPetId?: string) => void;
  /** 특정 펫에게만 개별 액세서리 착용/해제 (성체 망토 중복 차단 포함) */
  togglePetAccessory: (petId: string, itemId: string) => boolean;
  equipDecorItem: (itemId: string) => void;
  unequipDecorSlot: (category: DecorCategory) => void;
  /** Phase 2 가구 드래그 자유 이동 / 위치 초기화 / 제거 */
  movePlacedDecor: (
    category: 'bed' | 'window' | 'rug' | 'toy' | 'wall',
    itemId: string,
    x: number,
    y: number,
  ) => void;
  resetPlacedDecorPosition: (
    category: 'bed' | 'window' | 'rug' | 'toy' | 'wall',
    itemId: string,
  ) => void;
  removePlacedDecor: (
    category: 'bed' | 'window' | 'rug' | 'toy' | 'wall',
    itemId: string,
  ) => void;
  /** 내 방 함께 놀 펫 켜기/끄기 (최대 6마리) */
  toggleRoomPet: (petId: string) => void;
  openGiftBox: () => GiftBoxResult;
  adoptPetEgg: (speciesId: PetSpeciesId) => boolean;
  /** 문제 1개 정답/오답 시 콤보·오답복습 뱃지 기록 */
  recordQuizAnswer: (isCorrect: boolean, isReview: boolean) => void;
  /** 진행 중 퀴즈 세션 저장/초기화 (이어하기용) */
  saveActiveQuizSession: (session: ActiveQuizSession | null) => void;
  /** 1차 시도 오답을 망각 곡선 복습 큐에 기록 (1일 -> 3일 -> 7일) */
  recordWrongQuestion: (
    questionId: string,
    subject: StudySubject,
    dateOverride?: string,
    areaKey?: string,
  ) => void;
  /** 오늘 복습 시점이 된 오답 문제 목록 조회 */
  getDueNextDayReviewItems: (todayKst?: string) => WrongHistoryItem[];
  /** 오늘 남은 다음 날 오답 복습 보너스 별 상한 조회 */
  getRemainingNextDayReviewStars: (todayKst?: string) => number;
  /** 망각 곡선 오답 복습 1문제 정답 처리 (별 1.5배 보상, 3회 연속 마스터) */
  completeNextDayReviewAnswer: (
    questionId: string,
    todayKst?: string,
  ) => { starsGranted: number; cappedOut: boolean; remainingCap: number; mastered?: boolean };
  /** V14 최근 푼 문제 고유 키 큐 갱신 (최대 60개) */
  recordRecentQuestionIds: (ids: string[]) => void;
  /** V14 세부 영역별 풀이·오답 기록 (부모 주간 리포트 취약 영역 집계용) */
  recordAreaAttempt: (areaKey: string, isCorrect: boolean, dateOverride?: string) => void;
  /** V14 학부모 취약 영역 집중 연습 토글 */
  toggleFocusedWeakArea: (areaKey: string) => void;
  /** V14 오늘의 3분 퀘스트(영 3 · 수 3 · 한 3) 진행 증가 */
  incrementDailyQuest: (subject: StudySubject) => void;
  /** V14 오늘의 3분 퀘스트 완주 보상 수령 (+30별 + 일반 간식 1개, 일일 1회) */
  claimDailyQuestReward: () => boolean;
  /** V14 당일 학습 1세트 이상 완료 시 모험 공부 파워 +10% 버프 활성 여부 */
  getTodayStudyBuffActive: () => boolean;
  /** V14 해금된 모험 단계 선택 (준비 화면 복귀 후에도 유지) */
  selectAdventureStage: (stage: number) => void;
  /** 다음 날 오답 복습 세션 완료 기록 (중복 보상 차단) */
  finishNextDayReviewSession: (sessionId?: string) => boolean;
  recordStudySession: (
    subject: StudySubject,
    grade: StudyGradeLevel,
    solvedQuestionIdsInSet: string[],
    firstTryCorrect: number,
    starsEarned: number,
    sessionId?: string,
  ) => StudySessionCommitResult;
  upgradeStat: (stat: keyof StatUpgrades) => boolean;
  /** 펫별 개별 스킬 레벨 조회 및 강화 (Lv.1 ~ Lv.100) */
  getPetSkillLevel: (petId?: string) => number;
  upgradePetSkill: (petId?: string) => boolean;
  /** 전투 장비 착용/해제 + 세트 3부위 최초 1회 고정 랜덤 패시브 각인 */
  toggleEquipCombatGear: (gearId: string) => {
    engravedSetName?: string;
    engravedPassiveName?: string;
  };
  /** 개별 전투 장비 +1 강화 (공격력·체력 즉시 증가) */
  enhanceCombatGear: (gearId: string) => {
    success: boolean;
    nextLevel: number;
    atkGain: number;
    hpGain: number;
    cost: number;
  };
  /** 개별 장비 삭제 (장착 중 장비 보호) */
  deleteCombatGear: (gearId: string) => boolean;
  /** 부위·등급별 일괄 삭제 (장착 중 장비 보호, 삭제 개수 반환) */
  bulkDeleteCombatGears: (
    slotFilter: EquipmentSlot | 'all',
    maxRarityOrder: number,
  ) => number;
  /** 모험 출전 펫 선택 (부화 완료 펫만 허용) */
  setSelectedAdventurePet: (petId: string) => void;
  /** 현재 모험 출전 펫 조회 */
  getAdventurePet: () => OwnedPet;
  getAdventureEntryPrice: () => number;
  startAdventureRun: () => boolean;
  completeAdventureVictory: (
    stage: number,
    droppedGears: CombatEquipment[],
  ) => {
    clearCount: number;
    trophyTier: TrophyTier;
    isNewFigure: boolean;
    isTrophyUpgraded: boolean;
    nextStage: number;
  };
  completeAdventureDefeat: (droppedGears: CombatEquipment[]) => void;
  /** V7 별빛 도전의 탑: 오늘 남은 무료 도전 횟수 조회 (KST 00:00 기준 초기화) */
  getTowerRemainingAttempts: (todayKst?: string) => number;
  /** V7 별빛 도전의 탑 입장 (하루 3회 무료, 별 0★, 체크포인트/알 상태/학부모 제한 검증) */
  startTowerRun: (
    startFloor: number,
    todayKst?: string,
  ) => { ok: boolean; reason?: string };
  /** V7 별빛 도전의 탑 종료·중도 저장 정산 (A안 장비 최대 1개, 직접 별 0★, 79종 뱃지 판정) */
  completeTowerRun: (params: {
    startFloor: number;
    highestClearedFloor: number;
    highestBossFloorInRun: number;
    defeatedBossIdsInRun: string[];
    monstersKilled: number;
    petSpeciesId: PetSpeciesId;
  }) => TowerRunSummary;
  /** 개발 환경 전용 테스트 도구 (프로덕션 빌드에서는 존재하지 않음) */
  devGrantTestStars?: (amount: number) => void;
  devUnlockStages?: () => void;
  /** 개발 환경 전용 보너스 코드 (+100,000별, 프로덕션 빌드 완전 격리) */
  redeemBonusCode?: (rawCode: string) => { success: boolean; grantedStars: number };
  exportSaveJson: () => string;
  importSaveJson: (rawJson: string) => boolean;
  setCurrentPet: (petId: string) => void;
  updateParentSettings: (partial: Partial<ParentSettings>) => void;
  setFixedGrade: (subject: StudySubject, grade: StudyGradeLevel | null) => void;
  resetAllData: () => void;
  getCurrentPet: () => OwnedPet;
  getTodayRecord: () => DailyRecord;
  isCurrentPetAdult: () => boolean;
  getPetSpeciesMeta: (speciesId: PetSpeciesId) => PetSpeciesMeta;
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...createInitialGameState(),
      pendingBackup: loadLocalBackupMeta().pendingBackup,
      isBackupSyncing: false,
      lastCloudBackupAt: loadLocalBackupMeta().lastSyncedAt,
      backupConflict: null,
      pendingAppUpdate: false,
      isQuizInProgress: false,
      isBattleInProgress: false,
      activeProfileKey: 'theo',
      showStarterPicker: true,
      tutorialActive: false,
      tutorialStep: 1,
      tutorialQuizAnswered: false,
      tutorialGearEquipped: false,
      tutorialGearEnhanced: false,
      tutorialGearEnhanceResult: null,
      tutorialWelcomeGearId: null,
      tutorialReplayMode: false,
      tutorialToast: null,

      setPendingBackup: (pending) => set({ pendingBackup: pending }),

      setBackupUiMeta: (partial) =>
        set((state) => ({
          pendingBackup:
            partial.pendingBackup !== undefined ? partial.pendingBackup : state.pendingBackup,
          isBackupSyncing:
            partial.isSyncing !== undefined ? partial.isSyncing : state.isBackupSyncing,
          lastCloudBackupAt:
            partial.lastSyncedAt !== undefined ? partial.lastSyncedAt : state.lastCloudBackupAt,
          backupConflict:
            partial.conflict !== undefined ? partial.conflict : state.backupConflict,
        })),

      setPendingAppUpdate: (pending) => set({ pendingAppUpdate: pending }),

      setQuizInProgress: (active) => set({ isQuizInProgress: active }),

      setBattleInProgress: (active) => set({ isBattleInProgress: active }),

      applyPendingAppUpdateIfSafe: () => {
        const state = get();
        if (
          !state.pendingAppUpdate ||
          state.isQuizInProgress ||
          state.isBattleInProgress ||
          pendingAppReloadTriggered
        ) {
          return false;
        }
        pendingAppReloadTriggered = true;
        set({ pendingAppUpdate: false });
        if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
          window.location.reload();
        }
        return true;
      },

      getAllBackupKeys: () => {
        const s = get();
        const ids = s.profiles.map((p) => p.id);
        return [...ids, SHARED_BACKUP_KEY];
      },

      getBackupRecordPayload: (key) => {
        const s = get();
        if (key === SHARED_BACKUP_KEY) {
          return extractSharedState(s);
        }
        if (key === s.activeProfileKey) {
          return extractProfileState(s);
        }
        const snap = s.profileSnapshots[key];
        return snap ? { ...snap } : null;
      },

      switchProfile: (profileId) => {
        const state = get();
        if (profileId === state.activeProfileKey) return true;
        const targetMeta = state.profiles.find((p) => p.id === profileId);
        if (!targetMeta) return false;

        // 1) 현재 활성 프로필 스냅샷 저장 (과목별 학년 설정 포함)
        const savedCurrent = extractProfileState(state);
        const nextSnapshots: Record<string, Record<string, unknown>> = {
          ...state.profileSnapshots,
          [state.activeProfileKey]: savedCurrent,
        };

        // 2) 전환 대상 프로필 로드 (최초 진입 시 완전한 새 프로필 초기화)
        const rawTarget = (nextSnapshots[profileId] ??
          createFreshProfilePayload()) as Partial<GameState> & {
          fixedGradeBySubject?: Record<StudySubject, StudyGradeLevel | null>;
        };
        const sanitized = sanitizePersistedState(rawTarget);
        const hadProgress = hasExistingPlayProgress(rawTarget);
        const nextStarterSelected =
          typeof rawTarget.starterSelected === 'boolean'
            ? rawTarget.starterSelected
            : hadProgress;
        const nextTutorialCompleted =
          typeof rawTarget.tutorialCompleted === 'boolean'
            ? rawTarget.tutorialCompleted
            : hadProgress;
        const nextRewardClaimed =
          typeof rawTarget.tutorialRewardClaimed === 'boolean'
            ? rawTarget.tutorialRewardClaimed
            : nextTutorialCompleted;
        const targetFixedGrade = sanitizeFixedGradeMap(rawTarget.fixedGradeBySubject);

        nextSnapshots[profileId] = {
          ...createFreshProfilePayload(),
          ...rawTarget,
          ...sanitized,
          fixedGradeBySubject: targetFixedGrade,
          starterSelected: nextStarterSelected,
          tutorialCompleted: nextTutorialCompleted,
          tutorialRewardClaimed: nextRewardClaimed,
        };

        set({
          ...createInitialGameState(),
          ...rawTarget,
          ...sanitized,
          activeProfileKey: profileId,
          profiles: state.profiles,
          profileSnapshots: nextSnapshots,
          soundEnabled: state.soundEnabled,
          parentSettings: {
            ...state.parentSettings,
            fixedGradeBySubject: targetFixedGrade,
          },
          activeTab: 'room',
          starterSelected: nextStarterSelected,
          tutorialCompleted: nextTutorialCompleted,
          tutorialRewardClaimed: nextRewardClaimed,
          showStarterPicker: !nextStarterSelected,
          tutorialActive: nextStarterSelected && !nextTutorialCompleted,
          tutorialStep: 1,
          tutorialQuizAnswered: false,
          tutorialGearEquipped: false,
          tutorialGearEnhanced: false,
          tutorialGearEnhanceResult: null,
          tutorialWelcomeGearId: null,
          tutorialReplayMode: false,
          tutorialToast: null,
          badgeToastQueue: [],
          pendingAttendanceBonus: null,
          isQuizInProgress: false,
          isBattleInProgress: false,
        });
        return true;
      },

      addProfile: (rawName) => {
        const name = rawName.trim().slice(0, 16);
        if (!name) return null;
        const state = get();
        const asciiSlug = name
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '')
          .slice(0, 20);
        const existingIds = new Set(state.profiles.map((p) => p.id));
        existingIds.add(SHARED_BACKUP_KEY);

        let id =
          asciiSlug && !existingIds.has(asciiSlug)
            ? asciiSlug
            : `child_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
        while (existingIds.has(id)) {
          id = `child_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        }

        const newProfile: ChildProfileMeta = {
          id,
          name,
          createdAt: new Date().toISOString(),
        };
        const currentSaved = extractProfileState(state);
        set({
          profiles: [...state.profiles, newProfile],
          profileSnapshots: {
            ...state.profileSnapshots,
            [state.activeProfileKey]: currentSaved,
            [id]: createFreshProfilePayload(),
          },
        });
        return newProfile;
      },

      renameProfile: (profileId, rawName) => {
        const name = rawName.trim().slice(0, 16);
        if (!name) return false;
        const state = get();
        if (!state.profiles.some((p) => p.id === profileId)) return false;
        set({
          profiles: state.profiles.map((p) =>
            p.id === profileId ? { ...p, name } : p,
          ),
        });
        return true;
      },

      getActiveProfile: () => {
        const state = get();
        return (
          state.profiles.find((p) => p.id === state.activeProfileKey) ??
          state.profiles[0] ?? {
            id: state.activeProfileKey,
            name: state.activeProfileKey,
            createdAt: '2026-01-01T00:00:00.000Z',
          }
        );
      },

      getWeeklyReport: (days = 7, todayKst) => {
        const s = get();
        return computeWeeklyStudyReport(s.dailyRecords, days, todayKst, s.areaStatsByDate);
      },

      applyRestoredBackup: (key, stateJson) => {
        if (!stateJson || typeof stateJson !== 'object') return false;
        const current = get();

        if (key === SHARED_BACKUP_KEY) {
          const nextShared = stateJson as {
            soundEnabled?: boolean;
            parentSettings?: Partial<ParentSettings>;
            profiles?: ChildProfileMeta[];
            activeProfileKey?: string;
          };
          const mergedProfiles = nextShared.profiles
            ? sanitizeProfilesList(nextShared.profiles)
            : current.profiles;
          // 현재 활성 프로필이 목록에 남아있도록 보장
          const ensuredProfiles = mergedProfiles.some(
            (p) => p.id === current.activeProfileKey,
          )
            ? mergedProfiles
            : [...mergedProfiles, current.getActiveProfile()];
          set({
            soundEnabled:
              typeof nextShared.soundEnabled === 'boolean'
                ? nextShared.soundEnabled
                : current.soundEnabled,
            profiles: ensuredProfiles,
            parentSettings: nextShared.parentSettings
              ? {
                  ...current.parentSettings,
                  dailyAdventureLimit:
                    nextShared.parentSettings.dailyAdventureLimit !== undefined
                      ? nextShared.parentSettings.dailyAdventureLimit
                      : current.parentSettings.dailyAdventureLimit,
                  pinEnabled:
                    nextShared.parentSettings.pinEnabled !== undefined
                      ? nextShared.parentSettings.pinEnabled
                      : current.parentSettings.pinEnabled,
                  pinCode:
                    nextShared.parentSettings.pinCode !== undefined
                      ? nextShared.parentSettings.pinCode
                      : current.parentSettings.pinCode,
                  // 프로필별 학년 설정(fixedGradeBySubject)은 각 프로필 레코드가 우선
                  fixedGradeBySubject: current.parentSettings.fixedGradeBySubject,
                }
              : current.parentSettings,
          });
          return true;
        }

        const remoteProfile = stateJson as Partial<GameState> & {
          fixedGradeBySubject?: Record<StudySubject, StudyGradeLevel | null>;
        };
        if (typeof remoteProfile.stars !== 'number' || !Array.isArray(remoteProfile.pets)) {
          return false;
        }

        const sanitized = sanitizePersistedState(remoteProfile);
        const migratedDone = hasExistingPlayProgress(remoteProfile);
        const nextStarterSelected =
          typeof remoteProfile.starterSelected === 'boolean'
            ? remoteProfile.starterSelected
            : migratedDone;
        const nextTutorialCompleted =
          typeof remoteProfile.tutorialCompleted === 'boolean'
            ? remoteProfile.tutorialCompleted
            : migratedDone;
        const nextRewardClaimed =
          typeof remoteProfile.tutorialRewardClaimed === 'boolean'
            ? remoteProfile.tutorialRewardClaimed
            : nextTutorialCompleted;
        const restoredFixedGrade = remoteProfile.fixedGradeBySubject
          ? sanitizeFixedGradeMap(remoteProfile.fixedGradeBySubject)
          : current.parentSettings.fixedGradeBySubject;

        const normalizedSnapshot: Record<string, unknown> = {
          ...createFreshProfilePayload(),
          ...remoteProfile,
          ...sanitized,
          fixedGradeBySubject: restoredFixedGrade,
          starterSelected: nextStarterSelected,
          tutorialCompleted: nextTutorialCompleted,
          tutorialRewardClaimed: nextRewardClaimed,
        };

        // 비활성 프로필이면 profileSnapshots에만 격리 저장
        if (key !== current.activeProfileKey) {
          const nextProfiles = current.profiles.some((p) => p.id === key)
            ? current.profiles
            : [
                ...current.profiles,
                { id: key, name: key, createdAt: new Date().toISOString() },
              ];
          set({
            profiles: nextProfiles,
            profileSnapshots: {
              ...current.profileSnapshots,
              [key]: normalizedSnapshot,
            },
          });
          return true;
        }

        set({
          ...createInitialGameState(),
          ...remoteProfile,
          ...sanitized,
          activeProfileKey: current.activeProfileKey,
          profiles: current.profiles,
          profileSnapshots: {
            ...current.profileSnapshots,
            [key]: normalizedSnapshot,
          },
          starterSelected: nextStarterSelected,
          tutorialCompleted: nextTutorialCompleted,
          tutorialRewardClaimed: nextRewardClaimed,
          showStarterPicker: !nextStarterSelected,
          tutorialActive: nextStarterSelected && !nextTutorialCompleted,
          tutorialStep: 1,
          tutorialQuizAnswered: false,
          tutorialReplayMode: false,
          soundEnabled: current.soundEnabled,
          parentSettings: {
            ...current.parentSettings,
            fixedGradeBySubject: restoredFixedGrade,
          },
          activeTab: current.activeTab,
          badgeToastQueue: [],
          pendingAttendanceBonus: null,
        });
        return true;
      },

      selectStarterPet: (speciesId) => {
        const state = get();
        // 학부모 '튜토리얼 다시 보기' 미리보기 모드에서는 기존 보유 데이터(펫·별·학습)를 보존한 채 튜토리얼만 진행
        if (state.tutorialReplayMode) {
          const existingWelcomeGear = state.equipmentInventory.find(
            (g) =>
              g.id === WELCOME_GEAR_ID ||
              (g.templateId === TUTORIAL_WELCOME_GEAR_TEMPLATE.templateId &&
                g.rarity === 'common'),
          );
          set({
            showStarterPicker: false,
            tutorialActive: true,
            tutorialStep: 1,
            tutorialQuizAnswered: false,
            tutorialGearEquipped: false,
            tutorialGearEnhanced: false,
            tutorialGearEnhanceResult: null,
            tutorialWelcomeGearId: existingWelcomeGear?.id ?? state.tutorialWelcomeGearId,
            activeTab: 'room',
          });
          return;
        }

        const starterPet = createInitialPet(speciesId, true);
        set({
          pets: [starterPet],
          currentPetId: starterPet.id,
          activeRoomPetIds: [starterPet.id],
          selectedAdventurePetId: starterPet.id,
          petAccessories: { [starterPet.id]: null },
          petSkillLevels: { [starterPet.id]: 1 },
          starterSelected: true,
          tutorialCompleted: false,
          showStarterPicker: false,
          tutorialActive: true,
          tutorialStep: 1,
          tutorialQuizAnswered: false,
          tutorialGearEquipped: false,
          tutorialGearEnhanced: false,
          tutorialGearEnhanceResult: null,
          tutorialWelcomeGearId: null,
          activeTab: 'room',
        });
      },

      completeTutorialPetTouch: () => {
        const state = get();
        if (!state.tutorialActive || state.tutorialStep !== 1) return;
        set({ tutorialStep: 2, tutorialQuizAnswered: false });
      },

      completeTutorialDecorPlaced: () => {
        const state = get();
        const decorId = TUTORIAL_WELCOME_DECOR.id;
        // 이미 배치 중이어도 해제하지 않고 배치를 보장한 뒤 Step 5로 이동
        if (state.ownedDecorIds.includes(decorId)) {
          get().equipDecorItem(decorId);
        }
        if (state.tutorialActive && state.tutorialStep === 4) {
          set({
            tutorialStep: 5,
            tutorialGearEquipped: false,
            tutorialGearEnhanced: false,
            tutorialGearEnhanceResult: null,
          });
        }
      },

      completeTutorialGearEquip: (gearId) => {
        const state = get();
        const gear = state.equipmentInventory.find((g) => g.id === gearId);
        if (!gear) return;
        const alreadyEquipped = state.equippedGear[gear.slot] === gear.id;
        if (!alreadyEquipped) {
          get().toggleEquipCombatGear(gear.id);
        }
        if (state.tutorialActive && state.tutorialStep === 5) {
          set({
            tutorialGearEquipped: true,
            tutorialGearEnhanced: false,
            tutorialGearEnhanceResult: null,
          });
        }
      },

      confirmTutorialUpgradeGuide: () => {
        const state = get();
        if (!state.tutorialActive || state.tutorialStep !== 5) return;
        set({
          tutorialStep: 6,
          tutorialGearEquipped: false,
          tutorialGearEnhanced: false,
          tutorialGearEnhanceResult: null,
        });
      },

      completeTutorial: () => {
        const state = get();
        const shouldGrantBonus = !state.tutorialRewardClaimed && !state.tutorialReplayMode;
        const decorId = TUTORIAL_WELCOME_DECOR.id;
        const nextOwnedDecorIds = state.ownedDecorIds.includes(decorId)
          ? state.ownedDecorIds
          : [...state.ownedDecorIds, decorId];
        const existingGear = state.equipmentInventory.find(
          (g) =>
            g.id === WELCOME_GEAR_ID ||
            (g.templateId === TUTORIAL_WELCOME_GEAR_TEMPLATE.templateId &&
              g.rarity === 'common'),
        );
        const nextEquipmentInventory = existingGear
          ? state.equipmentInventory
          : [createDefaultWelcomeGear(), ...state.equipmentInventory].slice(0, 200);

        set({
          stars: shouldGrantBonus
            ? state.stars + TUTORIAL_COMPLETION_BONUS_STARS
            : state.stars,
          ownedDecorIds: nextOwnedDecorIds,
          equipmentInventory: nextEquipmentInventory,
          starterSelected: state.tutorialReplayMode ? state.starterSelected : true,
          tutorialCompleted: state.tutorialReplayMode ? state.tutorialCompleted : true,
          tutorialRewardClaimed: shouldGrantBonus ? true : state.tutorialRewardClaimed,
          showStarterPicker: false,
          tutorialActive: false,
          tutorialReplayMode: false,
          tutorialQuizAnswered: false,
          tutorialGearEquipped: false,
          tutorialGearEnhanced: false,
          tutorialGearEnhanceResult: null,
          tutorialToast: shouldGrantBonus
            ? `🎉 튜토리얼 완료! 보너스 +${TUTORIAL_COMPLETION_BONUS_STARS}별이 지급되었어요!`
            : '🎉 튜토리얼 체험을 완료했어요!',
        });
      },

      skipTutorial: () => {
        const state = get();
        const decorId = TUTORIAL_WELCOME_DECOR.id;
        const nextOwnedDecorIds = state.ownedDecorIds.includes(decorId)
          ? state.ownedDecorIds
          : [...state.ownedDecorIds, decorId];
        const existingGear = state.equipmentInventory.find(
          (g) =>
            g.id === WELCOME_GEAR_ID ||
            (g.templateId === TUTORIAL_WELCOME_GEAR_TEMPLATE.templateId &&
              g.rarity === 'common'),
        );
        const nextEquipmentInventory = existingGear
          ? state.equipmentInventory
          : [createDefaultWelcomeGear(), ...state.equipmentInventory].slice(0, 200);

        if (state.tutorialReplayMode) {
          set({
            ownedDecorIds: nextOwnedDecorIds,
            equipmentInventory: nextEquipmentInventory,
            showStarterPicker: false,
            tutorialActive: false,
            tutorialReplayMode: false,
            tutorialQuizAnswered: false,
            tutorialGearEquipped: false,
            tutorialGearEnhanced: false,
            tutorialGearEnhanceResult: null,
          });
          return;
        }

        // 건너뛰기 시에도 환영 선물(기본 방 아이템 + 기본 모험 장비)이 누락되지 않도록 자동 지급
        set({
          ownedDecorIds: nextOwnedDecorIds,
          equipmentInventory: nextEquipmentInventory,
          starterSelected: true,
          tutorialCompleted: true,
          showStarterPicker: false,
          tutorialActive: false,
          tutorialQuizAnswered: false,
          tutorialGearEquipped: false,
          tutorialGearEnhanced: false,
          tutorialGearEnhanceResult: null,
          tutorialToast: `🎁 환영 선물 [${TUTORIAL_WELCOME_DECOR.name}]·[${TUTORIAL_WELCOME_GEAR_TEMPLATE.name}]이 지급되었어요!`,
        });
      },

      startTutorialReplay: () => {
        const state = get();
        const existingGear = state.equipmentInventory.find(
          (g) =>
            g.id === WELCOME_GEAR_ID ||
            (g.templateId === TUTORIAL_WELCOME_GEAR_TEMPLATE.templateId &&
              g.rarity === 'common'),
        );
        set({
          tutorialReplayMode: true,
          showStarterPicker: true,
          tutorialActive: false,
          tutorialStep: 1,
          tutorialQuizAnswered: false,
          tutorialGearEquipped: false,
          tutorialGearEnhanced: false,
          tutorialGearEnhanceResult: null,
          tutorialWelcomeGearId: existingGear?.id ?? null,
          activeTab: 'room',
        });
      },

      dismissTutorialToast: () => set({ tutorialToast: null }),

      setActiveTab: (tab) =>
        set((state) => {
          // Step 2에서 퀴즈 1문제 정답 후 '내 방'으로 복귀하면 Step 3(먹이 급여)으로 자동 전환
          if (
            tab === 'room' &&
            state.tutorialActive &&
            state.tutorialStep === 2 &&
            state.tutorialQuizAnswered
          ) {
            return { activeTab: tab, tutorialStep: 3 };
          }
          return { activeTab: tab };
        }),

      toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),

      checkDailyAttendance: () => {
        const today = getTodayDateString();
        const state = get();
        if (state.lastAttendanceDate === today) return null;

        const yesterday = getYesterdayDateString();
        const nextStreak =
          state.lastAttendanceDate === yesterday ? state.attendanceStreak + 1 : 1;
        const nextMaxStreak = Math.max(state.maxAttendanceStreak, nextStreak);
        const nextTotalDays = state.totalAttendanceDays + 1;

        const candidates: string[] = [];
        for (const d of [3, 7, 14, 20, 30, 60, 100, 200, 365]) {
          if (nextMaxStreak >= d) candidates.push(`att_streak_${d}`);
        }
        for (const d of [10, 30, 50, 100, 365]) {
          if (nextTotalDays >= d) candidates.push(`att_total_${d}`);
        }

        const { nextUnlocked, nextDates, bonusStars, notices } = unlockBadgesInternal(
          candidates,
          state.unlockedBadgeIds,
          state.unlockedBadgeDates,
        );

        const notice: AttendanceBonusNotice = {
          date: today,
          amount: DAILY_ATTENDANCE_BONUS,
          streak: nextStreak,
        };

        set({
          stars: state.stars + DAILY_ATTENDANCE_BONUS + bonusStars,
          lastAttendanceDate: today,
          attendanceStreak: nextStreak,
          maxAttendanceStreak: nextMaxStreak,
          totalAttendanceDays: nextTotalDays,
          pendingAttendanceBonus: notice,
          unlockedBadgeIds: nextUnlocked,
          unlockedBadgeDates: nextDates,
          badgeToastQueue:
            notices.length > 0
              ? [...state.badgeToastQueue, ...notices]
              : state.badgeToastQueue,
          dailyRecords: state.dailyRecords[today]
            ? state.dailyRecords
            : {
                ...state.dailyRecords,
                [today]: createEmptyDailyRecord(today),
              },
        });

        return notice;
      },

      dismissAttendanceBonus: () => set({ pendingAttendanceBonus: null }),

      dismissNextBadgeToast: () =>
        set((state) => ({
          badgeToastQueue: state.badgeToastQueue.slice(1),
        })),

      spendStars: (amount) => {
        if (amount <= 0) return true;
        const { stars } = get();
        if (stars < amount) return false;
        set({ stars: stars - amount });
        return true;
      },

      addPetExp: (amount) => {
        const currentPet = get().getCurrentPet();
        const prevStage = currentPet.stage;
        const prevLevel = currentPet.level ?? 1;

        if (amount <= 0 || (prevStage === 'adult' && prevLevel >= MAX_PET_LEVEL)) {
          return {
            success: false,
            expGained: 0,
            prevStage,
            nextStage: prevStage,
            evolved: false,
            becameAdult: false,
            levelsGained: 0,
            newLevel: prevLevel,
          };
        }

        let nextExp = currentPet.exp;
        let nextStage: PetGrowthStage = prevStage;
        let nextLevel = prevLevel;
        let nextLevelExp = currentPet.levelExp ?? 0;
        let levelsGained = 0;

        if (prevStage !== 'adult') {
          const totalExp = currentPet.exp + amount;
          if (totalExp >= PET_GROWTH_THRESHOLDS.adult) {
            const overflow = totalExp - PET_GROWTH_THRESHOLDS.adult;
            nextExp = PET_GROWTH_THRESHOLDS.adult;
            nextStage = 'adult';
            nextLevel = 1;
            nextLevelExp = overflow;
          } else {
            nextExp = totalExp;
            nextStage = calculatePetStage(nextExp);
          }
        } else {
          nextLevelExp += amount;
        }

        if (nextStage === 'adult') {
          while (nextLevel < MAX_PET_LEVEL) {
            const needed = getNextPetLevelExp(nextLevel);
            if (nextLevelExp >= needed) {
              nextLevelExp -= needed;
              nextLevel += 1;
              levelsGained += 1;
            } else {
              break;
            }
          }
          if (nextLevel >= MAX_PET_LEVEL) {
            nextLevel = MAX_PET_LEVEL;
            nextLevelExp = 0;
          }
        }

        const evolved = prevStage !== nextStage;
        const becameAdult = prevStage !== 'adult' && nextStage === 'adult';
        const justHatched = prevStage === 'egg' && nextStage !== 'egg';
        const today = getTodayDateString();

        set((state) => {
          const updatedPets = state.pets.map((pet) => {
            if (pet.id !== state.currentPetId) return pet;
            return {
              ...pet,
              exp: nextExp,
              stage: nextStage,
              level: nextLevel,
              levelExp: nextLevelExp,
              equippedAccessoryId: null,
              adultAchievedAt: becameAdult ? today : pet.adultAchievedAt,
            };
          });
          const nextPetAccessories: Record<string, string | null> = { ...state.petAccessories };
          for (const p of updatedPets) {
            nextPetAccessories[p.id] = p.equippedAccessoryId ?? null;
          }

          const nextFigures =
            becameAdult && !state.adultPetFigures.includes(currentPet.speciesId)
              ? [...state.adultPetFigures, currentPet.speciesId]
              : state.adultPetFigures;

          const nextActiveRoomPets =
            justHatched &&
            !state.activeRoomPetIds.includes(currentPet.id) &&
            state.activeRoomPetIds.length < 6
              ? [...state.activeRoomPetIds, currentPet.id]
              : state.activeRoomPetIds;

          const hatchedCount = updatedPets.filter((p) => p.stage !== 'egg').length;
          const badgeCandidates: string[] = [];
          for (const n of [2, 4, 6]) {
            if (hatchedCount >= n) badgeCandidates.push(`pet_hatch_${n}`);
            if (nextFigures.length >= n) badgeCandidates.push(`pet_adult_${n}`);
          }
          if (nextStage === 'adult') {
            for (const m of PET_LEVEL_MILESTONES) {
              if (nextLevel >= m.level) badgeCandidates.push(`pet_lv_${m.level}`);
            }
          }

          const { nextUnlocked, nextDates, bonusStars, notices } = unlockBadgesInternal(
            badgeCandidates,
            state.unlockedBadgeIds,
            state.unlockedBadgeDates,
          );
          const levelUpStars = levelsGained * PET_LEVELUP_BONUS_STARS;

          const nextAdventurePetId =
            justHatched && !state.selectedAdventurePetId
              ? currentPet.id
              : state.selectedAdventurePetId;

          return {
            stars: state.stars + levelUpStars + bonusStars,
            pets: updatedPets,
            petAccessories: nextPetAccessories,
            selectedAdventurePetId: nextAdventurePetId,
            activeRoomPetIds: nextActiveRoomPets,
            adultPetFigures: nextFigures,
            unlockedBadgeIds: nextUnlocked,
            unlockedBadgeDates: nextDates,
            badgeToastQueue:
              notices.length > 0
                ? [...state.badgeToastQueue, ...notices]
                : state.badgeToastQueue,
          };
        });

        return {
          success: true,
          expGained: amount,
          prevStage,
          nextStage,
          evolved,
          becameAdult,
          levelsGained,
          newLevel: nextLevel,
        };
      },

      buyFood: (foodType) => {
        const info = FOOD_CATALOG[foodType];
        const { stars, foodInventory } = get();
        if (stars < info.price) return false;
        set({
          stars: stars - info.price,
          foodInventory: {
            ...foodInventory,
            [foodType]: foodInventory[foodType] + 1,
          },
        });
        return true;
      },

      feedCurrentPet: (foodType) => {
        const { foodInventory } = get();
        const currentPet = get().getCurrentPet();
        if (
          foodInventory[foodType] <= 0 ||
          (currentPet.stage === 'adult' && (currentPet.level ?? 1) >= MAX_PET_LEVEL)
        ) {
          return {
            success: false,
            expGained: 0,
            prevStage: currentPet.stage,
            nextStage: currentPet.stage,
            evolved: false,
            becameAdult: false,
            levelsGained: 0,
            newLevel: currentPet.level ?? 1,
          };
        }
        const info = FOOD_CATALOG[foodType];
        set((state) => ({
          foodInventory: {
            ...state.foodInventory,
            [foodType]: Math.max(0, state.foodInventory[foodType] - 1),
          },
        }));
        const result = get().addPetExp(info.exp);
        if (result.success && get().tutorialActive && get().tutorialStep === 3) {
          const st = get();
          const decorId = TUTORIAL_WELCOME_DECOR.id;
          const nextOwnedDecorIds = st.ownedDecorIds.includes(decorId)
            ? st.ownedDecorIds
            : [...st.ownedDecorIds, decorId];
          const existingGear = st.equipmentInventory.find(
            (g) =>
              g.id === WELCOME_GEAR_ID ||
              (g.templateId === TUTORIAL_WELCOME_GEAR_TEMPLATE.templateId &&
                g.rarity === 'common'),
          );
          const welcomeGear = existingGear ?? createDefaultWelcomeGear();
          const nextEquipmentInventory = existingGear
            ? st.equipmentInventory
            : [welcomeGear, ...st.equipmentInventory].slice(0, 200);
          // Step 5 첫 강화(+1) 체험용 강화 비용 보너스 별 함께 지급 (리플레이 모드는 기존 별 보존)
          const enhanceBonusStars = st.tutorialReplayMode
            ? 0
            : getGearEnhanceCost(welcomeGear);

          set({
            stars: st.stars + enhanceBonusStars,
            ownedDecorIds: nextOwnedDecorIds,
            equipmentInventory: nextEquipmentInventory,
            tutorialWelcomeGearId: welcomeGear.id,
            tutorialStep: 4,
            tutorialToast:
              enhanceBonusStars > 0
                ? `🎁 환영 선물! [${TUTORIAL_WELCOME_DECOR.name}]·[${welcomeGear.name}] + 강화용 ${enhanceBonusStars}별 지급!`
                : `🎁 환영 선물 준비 완료! [${TUTORIAL_WELCOME_DECOR.name}]·[${welcomeGear.name}]을 사용해 보세요!`,
          });
        }
        return result;
      },

      markThemeRoomCelebrated: (setName) => {
        if (!setName) return;
        set((state) => {
          const prev = state.celebratedThemeRoomSets ?? [];
          if (prev.includes(setName)) return state;
          return { celebratedThemeRoomSets: [...prev, setName] };
        });
      },

      markBadgesSeen: (badgeIds) => {
        if (!badgeIds || badgeIds.length === 0) return;
        set((state) => {
          const prev = state.seenUnlockedBadgeIds ?? [];
          const merged = Array.from(new Set([...prev, ...badgeIds]));
          if (merged.length === prev.length) return state;
          return { seenUnlockedBadgeIds: merged };
        });
      },

      buyDecorItem: (itemId) => {
        const item = getDecorItemById(itemId);
        if (!item) return false;

        const state = get();
        if (state.ownedDecorIds.includes(itemId)) return false;
        if (state.stars < item.price) return false;

        const nextOwned = [...state.ownedDecorIds, itemId];
        const candidates: string[] = [];
        for (const n of [10, 20, 40]) {
          if (nextOwned.length >= n) candidates.push(`decor_own_${n}`);
        }
        const { nextUnlocked, nextDates, bonusStars, notices } = unlockBadgesInternal(
          candidates,
          state.unlockedBadgeIds,
          state.unlockedBadgeDates,
        );

        set({
          stars: state.stars - item.price + bonusStars,
          ownedDecorIds: nextOwned,
          unlockedBadgeIds: nextUnlocked,
          unlockedBadgeDates: nextDates,
          badgeToastQueue:
            notices.length > 0
              ? [...state.badgeToastQueue, ...notices]
              : state.badgeToastQueue,
        });
        return true;
      },

      equipDecorItem: (itemId) => {
        const item = getDecorItemById(itemId);
        const state = get();
        if (!item || !state.ownedDecorIds.includes(itemId)) return;

        if (item.category === 'accessory') {
          set({
            pets: state.pets.map((pet) =>
              pet.id === state.currentPetId
                ? { ...pet, equippedAccessoryId: itemId }
                : pet,
            ),
          });
          return;
        }

        if (item.category === 'theme') {
          set({ roomPlacement: { ...state.roomPlacement, theme: itemId } });
          return;
        }

        if (item.category === 'toy') {
          if (state.roomPlacement.toys.some((t) => t.id === itemId)) return;
          const nextToys = [...state.roomPlacement.toys, makeDefaultPlaced(itemId)];
          const candidates: string[] = [];
          if (nextToys.length >= 3) candidates.push('decor_toys_3');
          if (nextToys.length >= 5) candidates.push('decor_toys_5');
          const { nextUnlocked, nextDates, bonusStars, notices } = unlockBadgesInternal(
            candidates,
            state.unlockedBadgeIds,
            state.unlockedBadgeDates,
          );
          set({
            stars: state.stars + bonusStars,
            roomPlacement: { ...state.roomPlacement, toys: nextToys },
            unlockedBadgeIds: nextUnlocked,
            unlockedBadgeDates: nextDates,
            badgeToastQueue:
              notices.length > 0
                ? [...state.badgeToastQueue, ...notices]
                : state.badgeToastQueue,
          });
          return;
        }

        if (item.category === 'wall') {
          if (state.roomPlacement.wallDecos.some((w) => w.id === itemId)) return;
          set({
            roomPlacement: {
              ...state.roomPlacement,
              wallDecos: [...state.roomPlacement.wallDecos, makeDefaultPlaced(itemId)],
            },
          });
          return;
        }

        // bed / window / rug (단일 슬롯, 기존 좌표가 있으면 유지)
        const existing = state.roomPlacement[item.category];
        const placed: PlacedDecor = existing
          ? { id: itemId, x: existing.x, y: existing.y }
          : makeDefaultPlaced(itemId);
        set({
          roomPlacement: {
            ...state.roomPlacement,
            [item.category]: placed,
          },
        });
      },

      togglePetAccessory: () => false,

      toggleEquipDecorItem: (itemId, targetPetId) => {
        const item = getDecorItemById(itemId);
        const state = get();
        if (!item || !state.ownedDecorIds.includes(itemId)) return;

        if (item.category === 'accessory') {
          state.togglePetAccessory(targetPetId ?? state.currentPetId, itemId);
          return;
        }

        if (item.category === 'theme') {
          set({ roomPlacement: { ...state.roomPlacement, theme: itemId } });
          return;
        }

        if (item.category === 'toy') {
          const exists = state.roomPlacement.toys.some((t) => t.id === itemId);
          if (exists) {
            set({
              roomPlacement: {
                ...state.roomPlacement,
                toys: state.roomPlacement.toys.filter((t) => t.id !== itemId),
              },
            });
          } else {
            state.equipDecorItem(itemId);
          }
          return;
        }

        if (item.category === 'wall') {
          const exists = state.roomPlacement.wallDecos.some((w) => w.id === itemId);
          if (exists) {
            set({
              roomPlacement: {
                ...state.roomPlacement,
                wallDecos: state.roomPlacement.wallDecos.filter((w) => w.id !== itemId),
              },
            });
          } else {
            state.equipDecorItem(itemId);
          }
          return;
        }

        const currentSlot = state.roomPlacement[item.category];
        if (currentSlot?.id === itemId) {
          set({
            roomPlacement: { ...state.roomPlacement, [item.category]: null },
          });
        } else {
          state.equipDecorItem(itemId);
        }
      },

      unequipDecorSlot: (category) => {
        set((state) => {
          if (category === 'theme') {
            return { roomPlacement: { ...state.roomPlacement, theme: 'theme-sunny-room' } };
          }
          if (category === 'accessory') {
            return {
              petAccessories: {
                ...state.petAccessories,
                [state.currentPetId]: null,
              },
              pets: state.pets.map((pet) =>
                pet.id === state.currentPetId
                  ? { ...pet, equippedAccessoryId: null }
                  : pet,
              ),
            };
          }
          if (category === 'toy') {
            return { roomPlacement: { ...state.roomPlacement, toys: [] } };
          }
          if (category === 'wall') {
            return { roomPlacement: { ...state.roomPlacement, wallDecos: [] } };
          }
          return { roomPlacement: { ...state.roomPlacement, [category]: null } };
        });
      },

      movePlacedDecor: (category, itemId, x, y) => {
        const clamped = clampDecorPosition(category, x, y);
        set((state) => {
          if (category === 'toy') {
            return {
              roomPlacement: {
                ...state.roomPlacement,
                toys: state.roomPlacement.toys.map((t) =>
                  t.id === itemId ? { ...t, ...clamped } : t,
                ),
              },
            };
          }
          if (category === 'wall') {
            return {
              roomPlacement: {
                ...state.roomPlacement,
                wallDecos: state.roomPlacement.wallDecos.map((w) =>
                  w.id === itemId ? { ...w, ...clamped } : w,
                ),
              },
            };
          }
          const slot = state.roomPlacement[category];
          if (!slot || slot.id !== itemId) return state;
          return {
            roomPlacement: {
              ...state.roomPlacement,
              [category]: { ...slot, ...clamped },
            },
          };
        });
      },

      resetPlacedDecorPosition: (category, itemId) => {
        const item = getDecorItemById(itemId);
        if (!item) return;
        get().movePlacedDecor(category, itemId, item.x, item.y);
      },

      removePlacedDecor: (category, itemId) => {
        set((state) => {
          if (category === 'toy') {
            return {
              roomPlacement: {
                ...state.roomPlacement,
                toys: state.roomPlacement.toys.filter((t) => t.id !== itemId),
              },
            };
          }
          if (category === 'wall') {
            return {
              roomPlacement: {
                ...state.roomPlacement,
                wallDecos: state.roomPlacement.wallDecos.filter((w) => w.id !== itemId),
              },
            };
          }
          return {
            roomPlacement: { ...state.roomPlacement, [category]: null },
          };
        });
      },

      toggleRoomPet: (petId) => {
        set((state) => {
          const pet = state.pets.find((p) => p.id === petId);
          if (!pet || pet.stage === 'egg') return state;
          if (state.activeRoomPetIds.includes(petId)) {
            return {
              activeRoomPetIds: state.activeRoomPetIds.filter((id) => id !== petId),
            };
          }
          if (state.activeRoomPetIds.length >= 6) return state;
          return { activeRoomPetIds: [...state.activeRoomPetIds, petId] };
        });
      },

      openGiftBox: () => {
        const state = get();
        if (state.stars < GIFT_BOX_PRICE || GIFT_BOX_POOL.length === 0) {
          return { success: false };
        }
        const picked =
          GIFT_BOX_POOL[Math.floor(Math.random() * GIFT_BOX_POOL.length)];
        const isDuplicate = state.ownedDecorIds.includes(picked.id);

        if (isDuplicate) {
          set({ stars: state.stars - GIFT_BOX_PRICE + GIFT_BOX_DUPLICATE_REFUND });
          return {
            success: true,
            item: picked,
            isDuplicate: true,
            refund: GIFT_BOX_DUPLICATE_REFUND,
          };
        }

        const nextOwned = [...state.ownedDecorIds, picked.id];
        const candidates: string[] = [];
        for (const n of [10, 20, 40]) {
          if (nextOwned.length >= n) candidates.push(`decor_own_${n}`);
        }
        const { nextUnlocked, nextDates, bonusStars, notices } = unlockBadgesInternal(
          candidates,
          state.unlockedBadgeIds,
          state.unlockedBadgeDates,
        );

        set({
          stars: state.stars - GIFT_BOX_PRICE + bonusStars,
          ownedDecorIds: nextOwned,
          unlockedBadgeIds: nextUnlocked,
          unlockedBadgeDates: nextDates,
          badgeToastQueue:
            notices.length > 0
              ? [...state.badgeToastQueue, ...notices]
              : state.badgeToastQueue,
        });
        return { success: true, item: picked, isDuplicate: false, refund: 0 };
      },

      adoptPetEgg: (speciesId) => {
        const { stars, pets } = get();
        if (!get().isCurrentPetAdult()) return false;
        if (pets.some((p) => p.speciesId === speciesId)) return false;
        const price = getPetAdoptionPrice(speciesId);
        if (stars < price) return false;

        const meta = getPetSpeciesById(speciesId);
        const newPet: OwnedPet = {
          id: `pet-${speciesId}-${Date.now()}`,
          speciesId,
          nickname: meta.defaultNickname,
          exp: 0,
          stage: 'egg',
          level: 1,
          levelExp: 0,
          equippedAccessoryId: null,
          adoptedAt: getTodayDateString(),
        };

        set((state) => {
          const nextPets = [...pets, newPet];
          const hasDinoTrio = ['tyranno', 'triceratops', 'spino'].every((sid) =>
            nextPets.some((p) => p.speciesId === sid),
          );
          const { nextUnlocked, nextDates, bonusStars, notices } = unlockBadgesInternal(
            hasDinoTrio ? ['pet_dino_trio'] : [],
            state.unlockedBadgeIds,
            state.unlockedBadgeDates,
          );
          return {
            stars: stars - price + bonusStars,
            pets: nextPets,
            petAccessories: { ...state.petAccessories, [newPet.id]: null },
            petSkillLevels: { ...state.petSkillLevels, [newPet.id]: 1 },
            currentPetId: newPet.id,
            unlockedBadgeIds: nextUnlocked,
            unlockedBadgeDates: nextDates,
            badgeToastQueue:
              notices.length > 0
                ? [...state.badgeToastQueue, ...notices]
                : state.badgeToastQueue,
          };
        });
        return true;
      },

      recordQuizAnswer: (isCorrect, isReview) => {
        set((state) => {
          const nextCombo = isCorrect ? state.currentCorrectCombo + 1 : 0;
          const nextMaxCombo = Math.max(state.maxCorrectCombo, nextCombo);
          const nextReview =
            isCorrect && isReview
              ? state.reviewCorrectCount + 1
              : state.reviewCorrectCount;

          const candidates: string[] = [];
          for (const n of [20, 50, 100]) {
            if (nextMaxCombo >= n) candidates.push(`habit_combo_${n}`);
          }
          for (const n of [10, 50, 150]) {
            if (nextReview >= n) candidates.push(`habit_review_${n}`);
          }

          const { nextUnlocked, nextDates, bonusStars, notices } = unlockBadgesInternal(
            candidates,
            state.unlockedBadgeIds,
            state.unlockedBadgeDates,
          );

          const isStep2FirstCorrect =
            isCorrect &&
            state.tutorialActive &&
            state.tutorialStep === 2 &&
            !state.tutorialQuizAnswered;

          // 신규 유저가 Step 3에서 일반 간식(30별) 구매 시 별 부족으로 막히지 않도록 최초 1회 부족분 보장
          const minSnackPrice = FOOD_CATALOG.normalSnack.price;
          const hasAnyFood =
            state.foodInventory.normalSnack > 0 || state.foodInventory.specialMeal > 0;
          const tutorialSnackSupport =
            isStep2FirstCorrect &&
            !state.tutorialReplayMode &&
            !state.tutorialCompleted &&
            !hasAnyFood &&
            state.stars + bonusStars < minSnackPrice
              ? minSnackPrice - (state.stars + bonusStars)
              : 0;

          return {
            stars: state.stars + bonusStars + tutorialSnackSupport,
            currentCorrectCombo: nextCombo,
            maxCorrectCombo: nextMaxCombo,
            reviewCorrectCount: nextReview,
            unlockedBadgeIds: nextUnlocked,
            unlockedBadgeDates: nextDates,
            tutorialQuizAnswered: isStep2FirstCorrect ? true : state.tutorialQuizAnswered,
            badgeToastQueue:
              notices.length > 0
                ? [...state.badgeToastQueue, ...notices]
                : state.badgeToastQueue,
          };
        });
      },

      saveActiveQuizSession: (session) => {
        set({ activeQuizSession: session });
      },

      recordWrongQuestion: (questionId, subject, dateOverride, areaKey) => {
        const wrongDate = dateOverride ?? getTodayDateString();
        const nextReviewDate = shiftKstDate(wrongDate, 1);
        set((state) => {
          const existingIdx = state.wrongHistory.findIndex(
            (item) => item.questionId === questionId && !item.reviewed,
          );
          if (existingIdx >= 0) {
            // 이미 미복습 상태라면 연속 정답 횟수만 초기화하고 기존 일정 유지
            const next = [...state.wrongHistory];
            next[existingIdx] = {
              ...next[existingIdx],
              consecutiveCorrect: 0,
              reviewStage: 0,
              areaKey: areaKey ?? next[existingIdx].areaKey,
            };
            return { wrongHistory: next };
          }
          const nextItem: WrongHistoryItem = {
            questionId,
            subject,
            wrongDate,
            reviewed: false,
            nextReviewDate,
            reviewStage: 0,
            consecutiveCorrect: 0,
            areaKey,
          };
          return {
            wrongHistory: [...state.wrongHistory, nextItem].slice(-300),
          };
        });
      },

      getDueNextDayReviewItems: (todayKst) => {
        const today = todayKst ?? getTodayDateString();
        const due = get().wrongHistory.filter((item) => {
          if (item.reviewed) return false;
          if (item.nextReviewDate) return item.nextReviewDate <= today;
          return item.wrongDate < today;
        });
        // 복습 예정일이 오래된 문제 우선, 최대 5문제(기존 3문제 이상 지원)
        return [...due]
          .sort((a, b) =>
            (a.nextReviewDate ?? a.wrongDate).localeCompare(b.nextReviewDate ?? b.wrongDate),
          )
          .slice(0, Math.max(NEXT_DAY_REVIEW_MAX_QUESTIONS, 5));
      },

      getRemainingNextDayReviewStars: (todayKst) => {
        const today = todayKst ?? getTodayDateString();
        const earned = get().dailyRecords[today]?.nextDayReviewStarsEarned ?? 0;
        return Math.max(0, DAILY_NEXT_DAY_REVIEW_STAR_CAP - earned);
      },

      completeNextDayReviewAnswer: (questionId, todayKst) => {
        const today = todayKst ?? getTodayDateString();
        const state = get();
        const targetItem = state.wrongHistory.find((item) => {
          if (item.questionId !== questionId || item.reviewed) return false;
          return item.nextReviewDate ? item.nextReviewDate <= today : item.wrongDate < today;
        });
        const prevDay = state.dailyRecords[today] ?? createEmptyDailyRecord(today);
        const prevEarned = prevDay.nextDayReviewStarsEarned ?? 0;
        const remainingBefore = Math.max(0, DAILY_NEXT_DAY_REVIEW_STAR_CAP - prevEarned);

        if (!targetItem) {
          return {
            starsGranted: 0,
            cappedOut: remainingBefore <= 0,
            remainingCap: remainingBefore,
            mastered: false,
          };
        }

        // 복습 문제 정답 시 별 보상 1.5배 (기본 5별 × 1.5 = 8별, 일일 상한 내 지급)
        const reviewReward = Math.max(
          NEXT_DAY_REVIEW_BONUS_PER_CORRECT,
          Math.round(STUDY_STARS_PER_CORRECT * 1.5),
        );
        const starsGranted = Math.min(reviewReward, remainingBefore);
        const remainingCap = Math.max(0, remainingBefore - starsGranted);

        // 망각 곡선 단계 전진: 1일 -> 3일 -> 7일, 3회 연속 정답 시 마스터(reviewed=true)
        const prevConsec = targetItem.consecutiveCorrect ?? 0;
        const nextConsec = prevConsec + 1;
        const mastered = nextConsec >= 3;
        const nextStage = Math.min(2, (targetItem.reviewStage ?? 0) + 1);
        const intervalDays = nextConsec === 1 ? 3 : 7;
        const nextReviewDate = shiftKstDate(today, intervalDays);

        const nextHistory = state.wrongHistory.map((item) =>
          item.questionId === questionId && !item.reviewed
            ? {
                ...item,
                reviewed: mastered,
                reviewedDate: today,
                consecutiveCorrect: nextConsec,
                reviewStage: nextStage,
                nextReviewDate: mastered ? undefined : nextReviewDate,
              }
            : item,
        );
        const nextReviewCount = state.reviewCorrectCount + 1;
        const candidates: string[] = [];
        for (const n of [10, 50, 150]) {
          if (nextReviewCount >= n) candidates.push(`habit_review_${n}`);
        }
        const { nextUnlocked, nextDates, bonusStars, notices } = unlockBadgesInternal(
          candidates,
          state.unlockedBadgeIds,
          state.unlockedBadgeDates,
        );

        set({
          stars: state.stars + starsGranted + bonusStars,
          wrongHistory: nextHistory,
          reviewCorrectCount: nextReviewCount,
          unlockedBadgeIds: nextUnlocked,
          unlockedBadgeDates: nextDates,
          badgeToastQueue:
            notices.length > 0
              ? [...state.badgeToastQueue, ...notices]
              : state.badgeToastQueue,
          dailyRecords: {
            ...state.dailyRecords,
            [today]: {
              ...prevDay,
              nextDayReviewCorrectCount: (prevDay.nextDayReviewCorrectCount ?? 0) + 1,
              nextDayReviewStarsEarned: prevEarned + starsGranted,
            },
          },
        });

        return {
          starsGranted,
          cappedOut: remainingBefore <= 0,
          remainingCap,
          mastered,
        };
      },

      recordRecentQuestionIds: (ids) => {
        if (!ids || ids.length === 0) return;
        set((state) => {
          const prev = state.recentQuestionIds ?? [];
          const merged = [...prev.filter((id) => !ids.includes(id)), ...ids];
          return { recentQuestionIds: merged.slice(-60) };
        });
      },

      recordAreaAttempt: (areaKey, isCorrect, dateOverride) => {
        if (!areaKey) return;
        const today = dateOverride ?? getTodayDateString();
        set((state) => {
          const prevAll = state.areaStatsByDate ?? {};
          const prevDay = prevAll[today] ?? {};
          const cur = prevDay[areaKey] ?? { solved: 0, wrong: 0 };
          const nextAll: Record<string, Record<string, StudyAreaStat>> = {
            ...prevAll,
            [today]: {
              ...prevDay,
              [areaKey]: {
                solved: cur.solved + 1,
                wrong: cur.wrong + (isCorrect ? 0 : 1),
              },
            },
          };
          // 최근 14일치만 보관해 로컬 저장 용량 경량 유지
          const sortedDates = Object.keys(nextAll).sort();
          if (sortedDates.length > 14) {
            for (const oldDate of sortedDates.slice(0, sortedDates.length - 14)) {
              delete nextAll[oldDate];
            }
          }
          return { areaStatsByDate: nextAll };
        });
      },

      toggleFocusedWeakArea: (areaKey) => {
        set((state) => {
          const prev = state.focusedWeakAreas ?? [];
          const exists = prev.includes(areaKey);
          return {
            focusedWeakAreas: exists
              ? prev.filter((k) => k !== areaKey)
              : [...prev, areaKey],
          };
        });
      },

      incrementDailyQuest: (subject) => {
        const today = getTodayDateString();
        set((state) => {
          const prev = state.dailyQuest;
          const base: DailyQuestState =
            prev && prev.date === today
              ? prev
              : { date: today, english: 0, math: 0, korean: 0, claimed: false };
          return {
            dailyQuest: {
              ...base,
              [subject]: Math.min(99, base[subject] + 1),
            },
          };
        });
      },

      claimDailyQuestReward: () => {
        const today = getTodayDateString();
        const state = get();
        const q = state.dailyQuest;
        if (!q || q.date !== today || q.claimed) return false;
        if (q.english < 3 || q.math < 3 || q.korean < 3) return false;
        set({
          stars: state.stars + 30,
          foodInventory: {
            ...state.foodInventory,
            normalSnack: state.foodInventory.normalSnack + 1,
          },
          dailyQuest: { ...q, claimed: true },
        });
        return true;
      },

      getTodayStudyBuffActive: () => {
        const today = getTodayDateString();
        const rec = get().dailyRecords[today];
        if (!rec) return false;
        const totalToday =
          (rec.study?.english?.solved ?? 0) +
          (rec.study?.math?.solved ?? 0) +
          (rec.study?.korean?.solved ?? 0);
        return totalToday >= 10;
      },

      selectAdventureStage: (stage) => {
        const state = get();
        const maxUnlocked = Math.max(1, state.currentStage, state.highestStageCleared + 1);
        const clamped = Math.max(1, Math.min(maxUnlocked, Math.floor(stage) || 1));
        set({ currentStage: clamped });
      },

      finishNextDayReviewSession: (sessionId) => {
        const state = get();
        if (sessionId && state.completedSessionIds.includes(sessionId)) {
          if (state.activeQuizSession?.sessionId === sessionId) {
            set({ activeQuizSession: null });
          }
          return false;
        }
        set({
          activeQuizSession: null,
          completedSessionIds: sessionId
            ? [...state.completedSessionIds, sessionId].slice(-200)
            : state.completedSessionIds,
        });
        return true;
      },

      recordStudySession: (
        subject,
        grade,
        solvedQuestionIdsInSet,
        firstTryCorrect,
        starsEarned,
        sessionId,
      ) => {
        const now = new Date();
        const today = getTodayDateString();
        const state = get();

        // 동일 sessionId 재제출 시 중복 보상 및 중복 집계 차단
        if (sessionId && state.completedSessionIds.includes(sessionId)) {
          if (state.activeQuizSession?.sessionId === sessionId) {
            set({ activeQuizSession: null });
          }
          return {
            recommendNextGrade: false,
            newlyMastered: false,
            newBadges: [],
            alreadyCompleted: true,
          };
        }

        const setCount = solvedQuestionIdsInSet.length;
        const stageKey = `${subject}_${grade}`;
        const isHighScore = setCount > 0 && firstTryCorrect / setCount >= 0.9;
        const isPerfect = setCount > 0 && firstTryCorrect === setCount;

        const nextSolvedMap: Record<string, true> = { ...state.solvedQuestionIds };
        for (const qid of solvedQuestionIdsInSet) nextSolvedMap[qid] = true;

        const nextTotalSolved = state.totalProblemsSolved + setCount;
        const nextPerfectCount = state.perfectSetCount + (isPerfect ? 1 : 0);
        const nextSubjSolved = {
          ...state.subjectSolvedCounts,
          [subject]: (state.subjectSolvedCounts[subject] ?? 0) + setCount,
        };
        const nextSubjPerfect = {
          ...state.subjectPerfectCounts,
          [subject]: (state.subjectPerfectCounts[subject] ?? 0) + (isPerfect ? 1 : 0),
        };

        const prevStreak = state.highScoreStreakByKey[stageKey] ?? 0;
        const nextStreak = isHighScore ? prevStreak + 1 : 0;
        const reachedMastery = nextStreak >= 3;
        const alreadyMastered = state.masteredStageKeys.includes(stageKey);
        const newlyMastered = reachedMastery && !alreadyMastered;
        const recommendNextGrade = reachedMastery && grade < 6;

        const prevDay = state.dailyRecords[today] ?? createEmptyDailyRecord(today);
        const nextDayStudy = {
          ...prevDay.study,
          [subject]: {
            solved: prevDay.study[subject].solved + setCount,
            correct: prevDay.study[subject].correct + firstTryCorrect,
          },
        };

        // 3과목 올라운더 / 부지런한 별 / 주말 학자 체크
        const all3Today =
          nextDayStudy.english.solved > 0 &&
          nextDayStudy.math.solved > 0 &&
          nextDayStudy.korean.solved > 0;
        const nextAllRounder =
          all3Today && !state.allRounderDates.includes(today)
            ? [...state.allRounderDates, today]
            : state.allRounderDates;

        const isEarly = now.getHours() < 9;
        const nextEarlyBird = state.earlyBirdCount + (isEarly ? 1 : 0);

        const dayOfWeek = now.getDay(); // 0=일, 6=토
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        const nextWeekendDates =
          isWeekend && !state.weekendStudyDates.includes(today)
            ? [...state.weekendStudyDates, today]
            : state.weekendStudyDates;

        const prefix =
          subject === 'english'
            ? `eng_${grade}_`
            : subject === 'math'
              ? `math_${grade}_`
              : `kor_${grade}_`;
        const uniqueSolvedInStage = Object.keys(nextSolvedMap).filter((id) =>
          id.startsWith(prefix),
        ).length;

        const badgeCandidates: string[] = [];
        for (const n of [50, 150, 300, 500, 1000, 2000]) {
          if (nextSubjSolved[subject] >= n) {
            badgeCandidates.push(`subj_solve_${subject}_${n}`);
          }
        }
        for (const n of [1, 5, 15, 30, 50, 100]) {
          if (nextSubjPerfect[subject] >= n) {
            badgeCandidates.push(`subj_perfect_${subject}_${n}`);
          }
        }
        if (uniqueSolvedInStage >= 100) {
          badgeCandidates.push(`clear_${subject}_${grade}`);
        }
        if (reachedMastery) {
          badgeCandidates.push(`master_${subject}_${grade}`);
        }
        for (const n of [1, 7, 30]) {
          if (nextAllRounder.length >= n) badgeCandidates.push(`habit_allround_${n}`);
        }
        if (nextEarlyBird >= 1) badgeCandidates.push('habit_early_bird');
        for (const n of [5, 20]) {
          if (nextWeekendDates.length >= n) badgeCandidates.push(`habit_weekend_${n}`);
        }

        const { nextUnlocked, nextDates, bonusStars, notices } = unlockBadgesInternal(
          badgeCandidates,
          state.unlockedBadgeIds,
          state.unlockedBadgeDates,
        );

        set({
          stars: state.stars + Math.max(0, starsEarned) + bonusStars,
          solvedQuestionIds: nextSolvedMap,
          totalProblemsSolved: nextTotalSolved,
          perfectSetCount: nextPerfectCount,
          subjectSolvedCounts: nextSubjSolved,
          subjectPerfectCounts: nextSubjPerfect,
          highScoreStreakByKey: {
            ...state.highScoreStreakByKey,
            [stageKey]: reachedMastery ? 0 : nextStreak,
          },
          masteredStageKeys: newlyMastered
            ? [...state.masteredStageKeys, stageKey]
            : state.masteredStageKeys,
          allRounderDates: nextAllRounder,
          earlyBirdCount: nextEarlyBird,
          weekendStudyDates: nextWeekendDates,
          unlockedBadgeIds: nextUnlocked,
          unlockedBadgeDates: nextDates,
          badgeToastQueue:
            notices.length > 0
              ? [...state.badgeToastQueue, ...notices]
              : state.badgeToastQueue,
          dailyRecords: {
            ...state.dailyRecords,
            [today]: { ...prevDay, study: nextDayStudy },
          },
          activeQuizSession: null,
          completedSessionIds: sessionId
            ? [...state.completedSessionIds, sessionId].slice(-200)
            : state.completedSessionIds,
        });

        return { recommendNextGrade, newlyMastered, newBadges: notices, alreadyCompleted: false };
      },

      upgradeStat: (stat) => {
        const { statUpgrades, stars } = get();
        const curLv = statUpgrades[stat];
        if (curLv >= getMaxStatLevel(stat)) return false;
        const cost = getStatUpgradeCost(curLv);
        if (stars < cost) return false;
        set({
          stars: stars - cost,
          statUpgrades: { ...statUpgrades, [stat]: curLv + 1 },
        });
        return true;
      },

      getPetSkillLevel: (petId) => {
        const state = get();
        const targetId = petId ?? state.getAdventurePet().id;
        return Math.max(
          1,
          Math.min(
            MAX_SKILL_LEVEL,
            state.petSkillLevels?.[targetId] ?? state.petSkillLevel ?? 1,
          ),
        );
      },

      upgradePetSkill: (petId) => {
        const state = get();
        const targetId = petId ?? state.getAdventurePet().id;
        const curLv = state.getPetSkillLevel(targetId);
        if (curLv >= MAX_SKILL_LEVEL) return false;
        const cost = getSkillUpgradeCost(curLv);
        if (state.stars < cost) return false;
        const nextLv = curLv + 1;
        set({
          stars: state.stars - cost,
          petSkillLevel: Math.max(state.petSkillLevel, nextLv),
          petSkillLevels: {
            ...state.petSkillLevels,
            [targetId]: nextLv,
          },
        });
        return true;
      },

      toggleEquipCombatGear: (gearId) => {
        const state = get();
        const gear = state.equipmentInventory.find((g) => g.id === gearId);
        if (!gear) return {};
        const slot: EquipmentSlot = gear.slot;
        const nextGear = {
          ...state.equippedGear,
          [slot]: state.equippedGear[slot] === gearId ? null : gearId,
        };

        // 3부위 동일 세트 장착 여부 확인 및 '최초 1회 고정 랜덤 패시브' 각인
        let nextInventory = state.equipmentInventory;
        let engravedSetName: string | undefined;
        let engravedPassiveName: string | undefined;

        const hat = nextInventory.find((g) => g.id === nextGear.hat) ?? null;
        const cape = nextInventory.find((g) => g.id === nextGear.cape) ?? null;
        const charm = nextInventory.find((g) => g.id === nextGear.charm) ?? null;

        if (
          hat?.setId &&
          cape?.setId &&
          charm?.setId &&
          hat.setId === cape.setId &&
          cape.setId === charm.setId
        ) {
          const existingLocked =
            hat.lockedSetPassiveId ||
            cape.lockedSetPassiveId ||
            charm.lockedSetPassiveId ||
            null;

          // 아직 3부위 모두 미감정(null)인 새 세트 조합일 때만 무작위 1회 추첨 후 3부위 인스턴스에 영구 고정!
          if (!existingLocked) {
            const rolledId = rollRandomSetPassiveId();
            const targetIds = new Set([hat.id, cape.id, charm.id]);
            nextInventory = nextInventory.map((item) =>
              targetIds.has(item.id)
                ? { ...item, lockedSetPassiveId: rolledId }
                : item,
            );
            engravedSetName = GEAR_SETS[hat.setId]?.name ?? '세트 장비';
            engravedPassiveName = SET_PASSIVE_MAP[rolledId]?.name ?? '고정 패시브';
          }
        }

        const candidates: string[] = [];
        if (nextGear.hat && nextGear.cape && nextGear.charm) {
          candidates.push('adv_set_gear');
        }
        const { nextUnlocked, nextDates, bonusStars, notices } = unlockBadgesInternal(
          candidates,
          state.unlockedBadgeIds,
          state.unlockedBadgeDates,
        );
        set({
          stars: state.stars + bonusStars,
          equipmentInventory: nextInventory,
          equippedGear: nextGear,
          unlockedBadgeIds: nextUnlocked,
          unlockedBadgeDates: nextDates,
          badgeToastQueue:
            notices.length > 0
              ? [...state.badgeToastQueue, ...notices]
              : state.badgeToastQueue,
        });

        return { engravedSetName, engravedPassiveName };
      },

      enhanceCombatGear: (gearId) => {
        const state = get();
        const gear = state.equipmentInventory.find((g) => g.id === gearId);
        if (!gear) {
          return { success: false, nextLevel: 0, atkGain: 0, hpGain: 0, cost: 0 };
        }
        const curLv = Math.max(0, Math.floor(gear.enhanceLevel ?? 0));
        const { atkGain, hpGain } = getGearEnhanceGain(gear);
        const cost = getGearEnhanceCost(gear);

        // 학부모 '튜토리얼 다시 보기' 리플레이 모드 Step 5에서는 기존 별·강화 상한을 해치지 않고 체험 통과 허용
        const isStep5TutorialTarget =
          state.tutorialActive &&
          state.tutorialStep === 5 &&
          (gear.id === state.tutorialWelcomeGearId || state.tutorialGearEquipped);

        if (state.tutorialReplayMode && isStep5TutorialTarget) {
          set({
            tutorialGearEquipped: true,
            tutorialGearEnhanced: true,
            tutorialGearEnhanceResult: {
              gearName: gear.name,
              nextLevel: Math.min(MAX_GEAR_ENHANCE_LEVEL, curLv + 1),
              atkGain,
              hpGain,
            },
          });
          return {
            success: true,
            nextLevel: Math.min(MAX_GEAR_ENHANCE_LEVEL, curLv + 1),
            atkGain,
            hpGain,
            cost: 0,
          };
        }

        if (curLv >= MAX_GEAR_ENHANCE_LEVEL || state.stars < cost) {
          return { success: false, nextLevel: curLv, atkGain: 0, hpGain: 0, cost };
        }

        const nextLevel = curLv + 1;
        const nextInventory = state.equipmentInventory.map((item) =>
          item.id === gear.id
            ? {
                ...item,
                enhanceLevel: nextLevel,
                attackBonus: item.attackBonus + atkGain,
                hpBonus: item.hpBonus + hpGain,
              }
            : item,
        );

        set({
          stars: state.stars - cost,
          equipmentInventory: nextInventory,
          ...(isStep5TutorialTarget
            ? {
                tutorialGearEquipped: true,
                tutorialGearEnhanced: true,
                tutorialGearEnhanceResult: {
                  gearName: gear.name,
                  nextLevel,
                  atkGain,
                  hpGain,
                },
              }
            : {}),
        });

        return { success: true, nextLevel, atkGain, hpGain, cost };
      },

      deleteCombatGear: (gearId) => {
        const state = get();
        const isEquipped =
          state.equippedGear.hat === gearId ||
          state.equippedGear.cape === gearId ||
          state.equippedGear.charm === gearId;
        if (isEquipped) return false;
        const before = state.equipmentInventory.length;
        const nextInv = state.equipmentInventory.filter((g) => g.id !== gearId);
        if (nextInv.length === before) return false;
        set({ equipmentInventory: nextInv });
        return true;
      },

      bulkDeleteCombatGears: (slotFilter, maxRarityOrder) => {
        const state = get();
        const equippedSet = new Set(
          [
            state.equippedGear.hat,
            state.equippedGear.cape,
            state.equippedGear.charm,
          ].filter(Boolean),
        );
        let removed = 0;
        const nextInv = state.equipmentInventory.filter((g) => {
          if (equippedSet.has(g.id)) return true; // 장착 중 장비 절대 보호
          const slotMatch = slotFilter === 'all' || g.slot === slotFilter;
          const rarityOrder = RARITY_META[g.rarity]?.order ?? 1;
          if (slotMatch && rarityOrder <= maxRarityOrder) {
            removed += 1;
            return false;
          }
          return true;
        });
        if (removed > 0) {
          set({ equipmentInventory: nextInv });
        }
        return removed;
      },

      setSelectedAdventurePet: (petId) => {
        const target = get().pets.find((p) => p.id === petId);
        if (target && target.stage !== 'egg') {
          set({ selectedAdventurePetId: petId });
        }
      },

      getAdventurePet: () => {
        const { pets, selectedAdventurePetId, currentPetId } = get();
        if (selectedAdventurePetId) {
          const found = pets.find(
            (p) => p.id === selectedAdventurePetId && p.stage !== 'egg',
          );
          if (found) return found;
        }
        const firstHatched = pets.find((p) => p.stage !== 'egg');
        if (firstHatched) return firstHatched;
        return pets.find((p) => p.id === currentPetId) ?? pets[0] ?? createInitialPet();
      },

      getAdventureEntryPrice: () => {
        const today = getTodayDateString();
        const todayRec = get().dailyRecords[today];
        return getAdventureEntryPriceByCount(todayRec?.adventuresPlayed ?? 0);
      },

      startAdventureRun: () => {
        const { stars, parentSettings, dailyRecords } = get();
        const advPet = get().getAdventurePet();
        if (advPet.stage === 'egg') return false;

        const today = getTodayDateString();
        const todayRec = dailyRecords[today] ?? createEmptyDailyRecord(today);

        // 학부모 설정 일일 모험 횟수 제한은 첫 무료 판에도 동일하게 적용(우회 불가)
        if (
          parentSettings.dailyAdventureLimit !== null &&
          todayRec.adventuresPlayed >= parentSettings.dailyAdventureLimit
        ) {
          return false;
        }
        const entryPrice = getAdventureEntryPriceByCount(todayRec.adventuresPlayed);
        if (stars < entryPrice) return false;

        set({
          stars: stars - entryPrice,
          dailyRecords: {
            ...dailyRecords,
            [today]: {
              ...todayRec,
              adventuresPlayed: todayRec.adventuresPlayed + 1,
            },
          },
        });
        return true;
      },

      completeAdventureVictory: (stage, droppedGears) => {
        const state = get();
        const bossSlot = ((Math.max(1, stage) - 1) % 10) + 1;
        const prev = state.stageProgress[bossSlot] ?? {
          stage: bossSlot,
          theme: getThemeForStage(bossSlot),
          unlocked: true,
          clearCount: 0,
          bossFigureUnlocked: false,
          trophyTier: 'none' as TrophyTier,
        };
        const nextClearCount = prev.clearCount + 1;
        const nextTier = getTrophyTierForClears(nextClearCount);
        const isNewFigure = !prev.bossFigureUnlocked;
        const isTrophyUpgraded = nextTier !== prev.trophyTier;

        const nextStageProgress = {
          ...state.stageProgress,
          [bossSlot]: {
            ...prev,
            unlocked: true,
            clearCount: nextClearCount,
            bossFigureUnlocked: true,
            trophyTier: nextTier,
          },
        };
        if (bossSlot < 10 && nextStageProgress[bossSlot + 1]) {
          nextStageProgress[bossSlot + 1] = {
            ...nextStageProgress[bossSlot + 1],
            unlocked: true,
          };
        }

        const nextStage = Math.min(
          MAX_INTERNAL_STAGE,
          Math.max(state.currentStage, stage + 1),
        );
        const nextTotalBoss = state.totalBossClears + 1;
        const nextHighest = Math.max(state.highestStageCleared, stage);
        const candidates: string[] = [];
        for (const s of [5, 10, 25, 50, 100, 500, 1000]) {
          if (nextHighest >= s) candidates.push(`adv_stage_${s}`);
        }
        for (const b of [10, 50, 100]) {
          if (nextTotalBoss >= b) candidates.push(`adv_boss_${b}`);
        }
        if (droppedGears.some((g) => g.rarity === 'legendary')) {
          candidates.push('adv_legend_gear');
        }

        const { nextUnlocked, nextDates, bonusStars, notices } = unlockBadgesInternal(
          candidates,
          state.unlockedBadgeIds,
          state.unlockedBadgeDates,
        );

        set({
          stars: state.stars + bonusStars,
          currentStage: nextStage,
          stageProgress: nextStageProgress,
          totalBossClears: nextTotalBoss,
          highestStageCleared: nextHighest,
          equipmentInventory: [...droppedGears, ...state.equipmentInventory].slice(0, 200),
          unlockedBadgeIds: nextUnlocked,
          unlockedBadgeDates: nextDates,
          badgeToastQueue:
            notices.length > 0
              ? [...state.badgeToastQueue, ...notices]
              : state.badgeToastQueue,
        });

        return {
          clearCount: nextClearCount,
          trophyTier: nextTier,
          isNewFigure,
          isTrophyUpgraded,
          nextStage,
        };
      },

      completeAdventureDefeat: (droppedGears) => {
        if (droppedGears.length === 0) return;
        set((state) => ({
          equipmentInventory: [...droppedGears, ...state.equipmentInventory].slice(0, 200),
        }));
      },

      getTowerRemainingAttempts: (todayKst) => {
        const state = get();
        const today = todayKst ?? getTodayDateString();
        const usedToday =
          state.towerDailyAttemptsDate === today ? state.towerDailyAttemptsUsed : 0;
        const freeRemaining = Math.max(0, TOWER_DAILY_FREE_ATTEMPTS - usedToday);

        const limit = state.parentSettings.dailyAdventureLimit;
        if (limit !== null) {
          const todayRec = state.dailyRecords[today] ?? createEmptyDailyRecord(today);
          const totalToday = todayRec.adventuresPlayed + usedToday;
          return Math.min(freeRemaining, Math.max(0, limit - totalToday));
        }
        return freeRemaining;
      },

      startTowerRun: (startFloor, todayKst) => {
        const state = get();
        const advPet = get().getAdventurePet();
        if (advPet.stage === 'egg') {
          return { ok: false, reason: '알 상태 펫은 도전의 탑에 입장할 수 없어요!' };
        }

        const unlockedCheckpoints = getUnlockedTowerCheckpoints(state.towerHighestFloor);
        if (!unlockedCheckpoints.includes(startFloor)) {
          return { ok: false, reason: '아직 해금되지 않은 체크포인트예요!' };
        }

        const today = todayKst ?? getTodayDateString();
        const usedToday =
          state.towerDailyAttemptsDate === today ? state.towerDailyAttemptsUsed : 0;

        if (usedToday >= TOWER_DAILY_FREE_ATTEMPTS) {
          return {
            ok: false,
            reason: '오늘 무료 도전 횟수(3/3)를 모두 사용했어요! 매일 00시에 초기화돼요.',
          };
        }

        const limit = state.parentSettings.dailyAdventureLimit;
        if (limit !== null) {
          const todayRec = state.dailyRecords[today] ?? createEmptyDailyRecord(today);
          if (todayRec.adventuresPlayed + usedToday >= limit) {
            return {
              ok: false,
              reason: `학부모 설정 일일 모험 제한(${limit}회)에 도달했어요!`,
            };
          }
        }

        set({
          towerDailyAttemptsDate: today,
          towerDailyAttemptsUsed: usedToday + 1,
          towerTotalRuns: state.towerTotalRuns + 1,
        });
        return { ok: true };
      },

      completeTowerRun: ({
        startFloor,
        highestClearedFloor,
        highestBossFloorInRun,
        defeatedBossIdsInRun,
        monstersKilled,
        petSpeciesId,
      }) => {
        const state = get();
        const safeCleared = Math.max(
          0,
          Math.min(TOWER_MAX_FLOOR, Math.floor(highestClearedFloor || 0)),
        );
        const safeBossFloor = Math.max(
          0,
          Math.min(TOWER_MAX_FLOOR, Math.floor(highestBossFloorInRun || 0)),
        );
        const safeKills = Math.max(0, Math.floor(monstersKilled || 0));
        const uniqueRunBosses = Array.from(new Set(defeatedBossIdsInRun.filter(Boolean)));

        const prevHighest = state.towerHighestFloor ?? 0;
        const prevCheckpoints = getUnlockedTowerCheckpoints(prevHighest);
        const nextHighest = Math.max(prevHighest, safeCleared);
        const nextCheckpoints = getUnlockedTowerCheckpoints(nextHighest);
        const newlyUnlockedCheckpoints = nextCheckpoints.filter(
          (cp) => !prevCheckpoints.includes(cp),
        );

        const nextTotalKills = (state.towerTotalMonstersKilled ?? 0) + safeKills;
        const nextDefeatedBossIds = Array.from(
          new Set([...(state.towerDefeatedBossIds ?? []), ...uniqueRunBosses]),
        );
        const nextBossKillCounts = { ...(state.towerBossKillCounts ?? {}) };
        for (const bid of uniqueRunBosses) {
          nextBossKillCounts[bid] = (nextBossKillCounts[bid] ?? 0) + 1;
        }

        const prevPetFloor = state.towerPetHighestFloors?.[petSpeciesId] ?? 0;
        const nextPetHighestFloors = {
          ...(state.towerPetHighestFloors ?? {}),
          ...(safeCleared > prevPetFloor ? { [petSpeciesId]: safeCleared } : {}),
        };
        const prevPetBosses = state.towerPetDefeatedBossIds?.[petSpeciesId] ?? [];
        const nextPetBosses = Array.from(new Set([...prevPetBosses, ...uniqueRunBosses]));
        const nextPetDefeatedBossIds = {
          ...(state.towerPetDefeatedBossIds ?? {}),
          ...(nextPetBosses.length > 0 ? { [petSpeciesId]: nextPetBosses } : {}),
        };

        // A안 장비 정산: 이번 판에서 보스를 1체 이상 돌파한 경우에만 최고 보스 층 기준 1개 정산
        const rewardGear =
          safeBossFloor >= 5 && uniqueRunBosses.length > 0
            ? rollTowerRewardGear(safeBossFloor)
            : null;

        // 79종 타워 전용 뱃지 + 전설 장비 획득 뱃지 판정 (프로필당 최초 1회만 별 지급)
        const candidates: string[] = [];
        for (const f of [5, 10, 15, 20, 25, 35, 50, 65, 75, 100]) {
          if (nextHighest >= f) candidates.push(`tower_floor_${f}`);
        }
        for (const bid of nextDefeatedBossIds) {
          candidates.push(`tower_boss_${bid}`);
        }
        for (const cnt of [5, 10, 15, 20]) {
          if (nextDefeatedBossIds.length >= cnt) candidates.push(`tower_boss_dex_${cnt}`);
        }
        const totalRuns = state.towerTotalRuns ?? 0;
        for (const r of [3, 10, 25, 50, 100]) {
          if (totalRuns >= r) candidates.push(`tower_runs_${r}`);
        }
        for (const k of [100, 300, 700, 1500, 3000]) {
          if (nextTotalKills >= k) candidates.push(`tower_kills_${k}`);
        }
        const petBestFloor = nextPetHighestFloors[petSpeciesId] ?? 0;
        for (const pf of [10, 50, 100]) {
          if (petBestFloor >= pf) candidates.push(`tower_pet_floor_${petSpeciesId}_${pf}`);
        }
        if (nextPetBosses.includes('B05')) {
          candidates.push(`tower_pet_boss_${petSpeciesId}_B05`);
        }
        if (nextPetBosses.includes('B20')) {
          candidates.push(`tower_pet_boss_${petSpeciesId}_B20`);
        }
        if (rewardGear?.rarity === 'legendary') {
          candidates.push('adv_legend_gear');
        }

        const { nextUnlocked, nextDates, bonusStars, notices } = unlockBadgesInternal(
          candidates,
          state.unlockedBadgeIds,
          state.unlockedBadgeDates,
        );

        // 직접 별 보상은 0★ 고정, 오직 최초 달성 뱃지 보너스 별(bonusStars)만 반영
        set({
          stars: state.stars + bonusStars,
          towerHighestFloor: nextHighest,
          towerTotalMonstersKilled: nextTotalKills,
          towerDefeatedBossIds: nextDefeatedBossIds,
          towerBossKillCounts: nextBossKillCounts,
          towerPetHighestFloors: nextPetHighestFloors,
          towerPetDefeatedBossIds: nextPetDefeatedBossIds,
          equipmentInventory: rewardGear
            ? [rewardGear, ...state.equipmentInventory].slice(0, 200)
            : state.equipmentInventory,
          unlockedBadgeIds: nextUnlocked,
          unlockedBadgeDates: nextDates,
          badgeToastQueue:
            notices.length > 0
              ? [...state.badgeToastQueue, ...notices]
              : state.badgeToastQueue,
        });

        return {
          startFloor,
          highestClearedFloor: safeCleared,
          prevHighestFloor: prevHighest,
          newlyUnlockedCheckpoints,
          highestBossFloorInRun: safeBossFloor,
          defeatedBossIdsInRun: uniqueRunBosses,
          rewardGear,
          monstersKilled: safeKills,
          newBadges: notices,
          badgeBonusStars: bonusStars,
        };
      },

      ...(import.meta.env.DEV
        ? {
            devGrantTestStars: (amount: number) => {
              if (amount <= 0) return;
              set((state) => ({ stars: state.stars + amount }));
            },
            devUnlockStages: () => {
              set((state) => {
                const next = { ...state.stageProgress };
                [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].forEach((lv) => {
                  if (next[lv]) next[lv] = { ...next[lv], unlocked: true };
                });
                return {
                  stageProgress: next,
                  currentStage: Math.min(MAX_INTERNAL_STAGE, state.currentStage + 5),
                };
              });
            },
            redeemBonusCode: (rawCode: string) => {
              if (!import.meta.env.DEV) {
                return { success: false, grantedStars: 0 };
              }
              const normalized = rawCode.trim().toLowerCase();
              if (normalized !== 'theoeden') {
                return { success: false, grantedStars: 0 };
              }
              const BONUS_STARS = 100000;
              set((state) => ({
                stars: state.stars + BONUS_STARS,
              }));
              return { success: true, grantedStars: BONUS_STARS };
            },
          }
        : {}),

      exportSaveJson: () => {
        const s = get();
        return JSON.stringify(
          {
            version: 6,
            exportedAt: new Date().toISOString(),
            data: extractPersistableState(s),
          },
          null,
          2,
        );
      },

      importSaveJson: (rawJson) => {
        try {
          const parsed = JSON.parse(rawJson) as {
            data?: Partial<GameState> & { activeProfileKey?: string };
          };
          const payload = (parsed?.data ?? parsed) as Partial<GameState> & {
            activeProfileKey?: string;
          };
          if (!payload || typeof payload.stars !== 'number' || !Array.isArray(payload.pets)) {
            return false;
          }
          const sanitized = sanitizePersistedState(payload);
          const importedProfiles = sanitizeProfilesList(payload.profiles);
          const importedActiveKey =
            typeof payload.activeProfileKey === 'string' &&
            importedProfiles.some((p) => p.id === payload.activeProfileKey)
              ? payload.activeProfileKey
              : importedProfiles[0].id;
          const importedSnapshots =
            payload.profileSnapshots && typeof payload.profileSnapshots === 'object'
              ? { ...payload.profileSnapshots }
              : {};
          const mergedState = {
            ...createInitialGameState(),
            ...payload,
            ...sanitized,
            profiles: importedProfiles,
            activeProfileKey: importedActiveKey,
            profileSnapshots: importedSnapshots,
          };
          set({
            ...mergedState,
            profileSnapshots: {
              ...importedSnapshots,
              [importedActiveKey]: extractProfileState(mergedState),
            },
          });
          return true;
        } catch {
          return false;
        }
      },

      setCurrentPet: (petId) => {
        const exists = get().pets.some((p) => p.id === petId);
        if (exists) set({ currentPetId: petId });
      },

      updateParentSettings: (partial) =>
        set((state) => ({
          parentSettings: { ...state.parentSettings, ...partial },
        })),

      setFixedGrade: (subject, grade) =>
        set((state) => {
          const nextFixed = {
            ...state.parentSettings.fixedGradeBySubject,
            [subject]: grade,
          };
          const prevSnap = state.profileSnapshots[state.activeProfileKey];
          return {
            parentSettings: {
              ...state.parentSettings,
              fixedGradeBySubject: nextFixed,
            },
            profileSnapshots: {
              ...state.profileSnapshots,
              [state.activeProfileKey]: {
                ...(prevSnap ?? extractProfileState(state)),
                fixedGradeBySubject: nextFixed,
              },
            },
          };
        }),

      resetAllData: () => {
        set({
          ...createInitialGameState(),
          activeProfileKey: 'theo',
          showStarterPicker: true,
          tutorialActive: false,
          tutorialStep: 1,
          tutorialQuizAnswered: false,
          tutorialGearEquipped: false,
          tutorialGearEnhanced: false,
          tutorialGearEnhanceResult: null,
          tutorialWelcomeGearId: null,
          tutorialReplayMode: false,
          tutorialToast: null,
        });
      },

      getCurrentPet: () => {
        const { pets, currentPetId } = get();
        return pets.find((p) => p.id === currentPetId) ?? pets[0] ?? createInitialPet();
      },

      getTodayRecord: () => {
        const today = getTodayDateString();
        return get().dailyRecords[today] ?? getCachedEmptyDailyRecord(today);
      },

      isCurrentPetAdult: () => get().getCurrentPet().stage === 'adult',

      getPetSpeciesMeta: (speciesId) => getPetSpeciesById(speciesId),
    }),
    {
      name: 'starry-pets-storage-v4',
      version: 14,
      migrate: (persistedState) => {
        const state = persistedState as
          | (Partial<GameState> & { activeProfileKey?: string })
          | undefined;
        if (!state) {
          return extractPersistableState({
            ...createInitialGameState(),
            activeProfileKey: 'theo',
          });
        }
        const sanitized = sanitizePersistedState(state);
        const hadExistingProgress = hasExistingPlayProgress(state);
        const starterSelected =
          typeof state.starterSelected === 'boolean'
            ? state.starterSelected
            : hadExistingProgress;
        const tutorialCompleted =
          typeof state.tutorialCompleted === 'boolean'
            ? state.tutorialCompleted
            : hadExistingProgress;
        const tutorialRewardClaimed =
          typeof state.tutorialRewardClaimed === 'boolean'
            ? state.tutorialRewardClaimed
            : tutorialCompleted;
        const profiles = sanitizeProfilesList(state.profiles);
        const activeProfileKey =
          typeof state.activeProfileKey === 'string' &&
          profiles.some((p) => p.id === state.activeProfileKey)
            ? state.activeProfileKey
            : profiles[0].id;
        const baseMerged: GameState & { activeProfileKey: string } = {
          ...createInitialGameState(),
          ...state,
          ...sanitized,
          profiles,
          activeProfileKey,
          profileSnapshots:
            state.profileSnapshots && typeof state.profileSnapshots === 'object'
              ? { ...state.profileSnapshots }
              : {},
          starterSelected,
          tutorialCompleted,
          tutorialRewardClaimed,
          foodInventory: state.foodInventory ?? { normalSnack: 0, specialMeal: 0 },
          subjectSolvedCounts: state.subjectSolvedCounts ?? { english: 0, math: 0, korean: 0 },
          subjectPerfectCounts: state.subjectPerfectCounts ?? { english: 0, math: 0, korean: 0 },
          allRounderDates: state.allRounderDates ?? [],
          reviewCorrectCount: state.reviewCorrectCount ?? 0,
          currentCorrectCombo: state.currentCorrectCombo ?? 0,
          maxCorrectCombo: state.maxCorrectCombo ?? 0,
          earlyBirdCount: state.earlyBirdCount ?? 0,
          weekendStudyDates: state.weekendStudyDates ?? [],
          totalBossClears: state.totalBossClears ?? 0,
          highestStageCleared: state.highestStageCleared ?? 0,
          unlockedBadgeIds: state.unlockedBadgeIds ?? [],
          unlockedBadgeDates: state.unlockedBadgeDates ?? {},
          maxAttendanceStreak: state.maxAttendanceStreak ?? state.attendanceStreak ?? 0,
          totalAttendanceDays: state.totalAttendanceDays ?? (state.lastAttendanceDate ? 1 : 0),
          badgeToastQueue: [],
        };
        return extractPersistableState(baseMerged);
      },
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<GameState> & {
          activeProfileKey?: string;
        };
        const merged = { ...currentState, ...persisted };
        const normalizedEquipment = normalizeEquipmentAssetPaths(merged.equipmentInventory);
        const rawSnapshots =
          merged.profileSnapshots && typeof merged.profileSnapshots === 'object'
            ? merged.profileSnapshots
            : {};
        const normalizedSnapshots: Record<string, Record<string, unknown>> = {};
        for (const [k, snap] of Object.entries(rawSnapshots)) {
          if (snap && typeof snap === 'object' && Array.isArray((snap as Partial<GameState>).equipmentInventory)) {
            normalizedSnapshots[k] = {
              ...snap,
              equipmentInventory: normalizeEquipmentAssetPaths(
                (snap as Partial<GameState>).equipmentInventory,
              ),
            };
          } else {
            normalizedSnapshots[k] = snap;
          }
        }
        const profiles = sanitizeProfilesList(merged.profiles);
        const activeProfileKey =
          typeof merged.activeProfileKey === 'string' &&
          profiles.some((p) => p.id === merged.activeProfileKey)
            ? merged.activeProfileKey
            : profiles[0].id;
        const starterDone = Boolean(merged.starterSelected);
        const tutDone = Boolean(merged.tutorialCompleted);
        return {
          ...merged,
          equipmentInventory: normalizedEquipment,
          profileSnapshots: normalizedSnapshots,
          profiles,
          activeProfileKey,
          showStarterPicker: !starterDone,
          tutorialActive: starterDone && !tutDone,
          tutorialStep: 1,
          tutorialQuizAnswered: false,
          tutorialGearEquipped: false,
          tutorialWelcomeGearId: null,
          tutorialReplayMode: false,
        };
      },
      partialize: (state) => extractPersistableState(state),
    },
  ),
);
