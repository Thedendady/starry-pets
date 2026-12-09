import type { StageThemeId } from '../types/game';
import type { EnemyPatternType } from './stages';
import {
  TOWER_BOSSES,
  getTowerBossByFloor,
  type TowerAct,
  type TowerBossMeta,
  type TowerBossPatternId,
} from './towerBosses';

/** 별빛 도전의 탑 핵심 상수 */
export const TOWER_MAX_FLOOR = 100;
export const TOWER_DAILY_FREE_ATTEMPTS = 3;
export const TOWER_MAX_CARD_PICKS = 5;
export const TOWER_MAX_SIMULTANEOUS_MOBS = 7;

export type TowerWaveRhythm = 'scout' | 'mixed' | 'swarm' | 'elite' | 'boss';

export interface TowerActFairness {
  act: TowerAct;
  name: string;
  telegraphSec: number;
  recoverySec: number;
}

export const TOWER_ACT_META: Record<TowerAct, TowerActFairness> = {
  1: { act: 1, name: '1막 · 별빛 숲길 (1~25층)', telegraphSec: 1.1, recoverySec: 2.4 },
  2: { act: 2, name: '2막 · 동화 탑 회랑 (26~50층)', telegraphSec: 0.95, recoverySec: 2.1 },
  3: { act: 3, name: '3막 · 고대 마도 서고 (51~75층)', telegraphSec: 0.8, recoverySec: 1.8 },
  4: { act: 4, name: '4막 · 성좌의 정상 (76~100층)', telegraphSec: 0.7, recoverySec: 1.6 },
};

export function getTowerAct(floor: number): TowerAct {
  if (floor <= 25) return 1;
  if (floor <= 50) return 2;
  if (floor <= 75) return 3;
  return 4;
}

export function getTowerFairness(act: TowerAct, isB20Phase2 = false): {
  telegraphSec: number;
  recoverySec: number;
} {
  const base = TOWER_ACT_META[act];
  return {
    telegraphSec: isB20Phase2 ? 0.65 : base.telegraphSec,
    recoverySec: base.recoverySec,
  };
}

/** 앵커 구간 선형 보간 유틸 */
function interpolateAnchors(floor: number, anchors: readonly [number, number][]): number {
  const f = Math.max(anchors[0][0], Math.min(anchors[anchors.length - 1][0], floor));
  for (let i = 0; i < anchors.length - 1; i++) {
    const [f1, v1] = anchors[i];
    const [f2, v2] = anchors[i + 1];
    if (f >= f1 && f <= f2) {
      const t = f2 === f1 ? 0 : (f - f1) / (f2 - f1);
      return v1 + (v2 - v1) * t;
    }
  }
  return anchors[anchors.length - 1][1];
}

const NORMAL_HP_MULT_ANCHORS: readonly [number, number][] = [
  [1, 1.25],
  [5, 1.8],
  [10, 3.2],
  [25, 10.5],
  [50, 34.0],
  [75, 78.0],
  [100, 145.0],
];

const NORMAL_ATK_ANCHORS: readonly [number, number][] = [
  [1, 13],
  [5, 15],
  [10, 19],
  [25, 36],
  [50, 82],
  [75, 150],
  [100, 250],
];

const BOSS_HP_ANCHORS: readonly [number, number][] = [
  [5, 2200],
  [10, 5000],
  [25, 26000],
  [50, 115000],
  [75, 310000],
  [100, 620000],
];

const BOSS_ATK_ANCHORS: readonly [number, number][] = [
  [5, 22],
  [10, 30],
  [25, 58],
  [50, 135],
  [75, 250],
  [100, 420],
];

export function getTowerNormalHpMultiplier(floor: number): number {
  return Number(interpolateAnchors(floor, NORMAL_HP_MULT_ANCHORS).toFixed(2));
}

export function getTowerNormalAtk(floor: number): number {
  return Math.round(interpolateAnchors(floor, NORMAL_ATK_ANCHORS));
}

export function getTowerBossHp(floor: number): number {
  return Math.round(interpolateAnchors(floor, BOSS_HP_ANCHORS));
}

export function getTowerBossAtk(floor: number): number {
  return Math.round(interpolateAnchors(floor, BOSS_ATK_ANCHORS));
}

/**
 * 해금된 체크포인트 목록 반환
 * - 돌파한 보스 층(5의 배수)의 바로 다음 일반 층이 시작점으로 해금됨
 * - 예: 최고 17층 종료 -> 15층 보스 돌파 -> [1, 6, 11, 16]
 * - 100층 완주 -> [1, 6, 11, ..., 96]
 */
export function getUnlockedTowerCheckpoints(towerHighestFloor: number): number[] {
  const safeHighest = Math.max(0, Math.min(TOWER_MAX_FLOOR, Math.floor(towerHighestFloor || 0)));
  const checkpoints: number[] = [1];
  for (let bossFloor = 5; bossFloor <= 95; bossFloor += 5) {
    if (safeHighest >= bossFloor) {
      checkpoints.push(bossFloor + 1);
    }
  }
  return checkpoints;
}

/** 체크포인트(6층 이상) 시작 시 입장 직후 연속 선택하는 강화 카드 횟수 */
export function getTowerInitialPrepCardPicks(startFloor: number): number {
  return startFloor > 1 ? 3 : 0;
}

/**
 * 특정 층 클리어 시 강화 카드 선택창을 띄울지 판정 (총 5회 고정 상한)
 * - 1층 시작: 1, 3, 5(보스), 10(보스), 15(보스) 클리어 시 각 1회 (총 5회)
 * - 체크포인트 시작(6, 11, 16...): 입장 시 3회 연속 선택 + 돌파 1번째 보스 + 2번째 보스 각 1회 (총 5회)
 */
export function shouldOfferTowerCardOnFloorClear(params: {
  startFloor: number;
  clearedFloor: number;
  cardsOfferedSoFar: number;
  bossesDefeatedInRun: number;
}): boolean {
  const { startFloor, clearedFloor, cardsOfferedSoFar, bossesDefeatedInRun } = params;
  if (cardsOfferedSoFar >= TOWER_MAX_CARD_PICKS) return false;
  if (clearedFloor >= TOWER_MAX_FLOOR) return false;

  if (startFloor <= 1) {
    return (
      clearedFloor === 1 ||
      clearedFloor === 3 ||
      clearedFloor === 5 ||
      clearedFloor === 10 ||
      clearedFloor === 15
    );
  }

  // 체크포인트 시작: 준비 카드 3회 + 1번째·2번째 보스 격파 시 각 1회
  const isBossFloor = clearedFloor % 5 === 0;
  return isBossFloor && (bossesDefeatedInRun === 1 || bossesDefeatedInRun === 2);
}

export interface TowerFloorConfig {
  floor: number;
  act: TowerAct;
  rhythm: TowerWaveRhythm;
  rhythmLabel: string;
  theme: StageThemeId;
  normalHpMultiplier: number;
  normalAtk: number;
  totalEnemies: number;
  initialSpawnCount: number;
  eliteCount: number;
  eliteHpMultiplier: number;
  elitePattern: TowerBossPatternId;
  allowedPatterns: EnemyPatternType[];
  projectileSpeed: number;
  boss: (TowerBossMeta & { maxHp: number; atk: number; speed: number }) | null;
}

const ONE_POINT_PATTERNS: TowerBossPatternId[] = ['P01', 'P02', 'P03', 'P04'];

/** 층별 테마 매핑 (다음 보스의 테마를 따라 5층 단위 구간 분위기 통일) */
export function getTowerFloorTheme(floor: number): StageThemeId {
  const nextBossFloor = Math.min(100, Math.ceil(Math.max(1, floor) / 5) * 5);
  return getTowerBossByFloor(nextBossFloor)?.theme ?? 'meadow';
}

export function getTowerFloorConfig(rawFloor: number): TowerFloorConfig {
  const floor = Math.max(1, Math.min(TOWER_MAX_FLOOR, Math.floor(rawFloor) || 1));
  const act = getTowerAct(floor);
  const mod = floor % 5;
  const rhythm: TowerWaveRhythm =
    mod === 0 ? 'boss' : mod === 1 ? 'scout' : mod === 2 ? 'mixed' : mod === 3 ? 'swarm' : 'elite';
  const rhythmLabel =
    rhythm === 'boss'
      ? '보스 결전'
      : rhythm === 'scout'
        ? '탐색전'
        : rhythm === 'mixed'
          ? '혼성전'
          : rhythm === 'swarm'
            ? '물량전'
            : '정예 전초전';

  const theme = getTowerFloorTheme(floor);
  const normalHpMultiplier = getTowerNormalHpMultiplier(floor);
  const normalAtk = getTowerNormalAtk(floor);
  const projectileSpeed = Math.min(340, Math.round(150 + floor * 1.7));

  if (rhythm === 'boss') {
    const bossMeta = getTowerBossByFloor(floor) ?? TOWER_BOSSES[0];
    return {
      floor,
      act,
      rhythm,
      rhythmLabel,
      theme: bossMeta.theme,
      normalHpMultiplier,
      normalAtk,
      totalEnemies: 1,
      initialSpawnCount: 1,
      eliteCount: 0,
      eliteHpMultiplier: 1,
      elitePattern: 'P01',
      allowedPatterns: ['charger'],
      projectileSpeed,
      boss: {
        ...bossMeta,
        maxHp: getTowerBossHp(floor),
        atk: getTowerBossAtk(floor),
        speed: Math.min(210, Math.round(96 + act * 14 + floor * 0.45)),
      },
    };
  }

  // 막별 총 몬스터 수 (1막 4~7, 2막 6~9, 3막 8~11, 4막 9~12)
  const countTable: Record<TowerAct, Record<Exclude<TowerWaveRhythm, 'boss'>, number>> = {
    1: { scout: 4, mixed: 5, swarm: 7, elite: 5 },
    2: { scout: 6, mixed: 7, swarm: 9, elite: 7 },
    3: { scout: 8, mixed: 9, swarm: 11, elite: 8 },
    4: { scout: 9, mixed: 10, swarm: 12, elite: 9 },
  };
  const totalEnemies = countTable[act][rhythm];
  const initialSpawnCount =
    rhythm === 'scout'
      ? Math.min(TOWER_MAX_SIMULTANEOUS_MOBS, totalEnemies)
      : Math.min(TOWER_MAX_SIMULTANEOUS_MOBS, Math.max(4, Math.ceil(totalEnemies * 0.6)));

  const eliteCount = rhythm === 'elite' ? (act === 1 ? 1 : act === 2 && floor < 40 ? 1 : 2) : 0;
  const eliteHpMultiplier = Number((2.5 + (act - 1) * 0.16).toFixed(2));
  const elitePattern = ONE_POINT_PATTERNS[Math.floor(floor / 5) % ONE_POINT_PATTERNS.length];

  const allowedPatterns: EnemyPatternType[] =
    rhythm === 'scout'
      ? ['charger', 'speedster']
      : rhythm === 'mixed'
        ? ['charger', 'shooter3', 'missile']
        : rhythm === 'swarm'
          ? ['speedster', 'charger', 'shooter3']
          : ['charger', 'shielded', 'missile', 'aoe'];

  return {
    floor,
    act,
    rhythm,
    rhythmLabel,
    theme,
    normalHpMultiplier,
    normalAtk,
    totalEnemies,
    initialSpawnCount,
    eliteCount,
    eliteHpMultiplier,
    elitePattern,
    allowedPatterns,
    projectileSpeed,
    boss: null,
  };
}
