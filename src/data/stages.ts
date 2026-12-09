import type { StageThemeId } from '../types/game';

/** 내부 스테이지 최대 상한 (UI에는 절대 '/ 9,999' 등 끝을 표기하지 않음) */
export const MAX_INTERNAL_STAGE = 9999;

/**
 * 몬스터 AI 패턴 유형 (V5 Phase 3 특수 적 5종 포함)
 * - speedster: 고속 돌진형 (빨간 예고선 후 초고속 돌진)
 * - missile: 원거리 미사일형 (화염 꼬리 미사일 3발/유도)
 * - shielded: 횟수 쉴드형 (3~8회 타격으로 보호막 파괴)
 * - toxic: 사망 독구름형 (사망 시 4~5초 독구름 장판 DoT)
 * - spawner: 새끼 소환형 (주기적/사망 시 미니 몹 2~4마리 소환)
 * - charger / shooter3 / aoe: 기본·보조 몬스터 패턴
 */
export type EnemyPatternType =
  | 'speedster'
  | 'missile'
  | 'shielded'
  | 'toxic'
  | 'spawner'
  | 'charger'
  | 'shooter3'
  | 'aoe';

/** 테마별 2D 카툰 색상 팔레트 */
export interface StageThemeVisual {
  id: StageThemeId;
  name: string;
  floorColor: string;
  floorTileColor: string;
  wallColor: string;
  wallAccent: string;
  obstacleColor: string;
  badgeBg: string;
}

export const STAGE_THEMES: Record<StageThemeId, StageThemeVisual> = {
  meadow: {
    id: 'meadow',
    name: '푸른 초원',
    floorColor: '#A7E97C',
    floorTileColor: '#92DC66',
    wallColor: '#5B9E47',
    wallAccent: '#7BC950',
    obstacleColor: '#B08968',
    badgeBg: '#4ADE80',
  },
  toy_castle: {
    id: 'toy_castle',
    name: '장난감 성',
    floorColor: '#FDE68A',
    floorTileColor: '#FCD34D',
    wallColor: '#60A5FA',
    wallAccent: '#FF6B9D',
    obstacleColor: '#F97316',
    badgeBg: '#4CC9F0',
  },
  candy_forest: {
    id: 'candy_forest',
    name: '과자 숲',
    floorColor: '#FBCFE8',
    floorTileColor: '#F9A8D4',
    wallColor: '#C084FC',
    wallAccent: '#FDE047',
    obstacleColor: '#D97706',
    badgeBg: '#FF6B9D',
  },
  volcano_canyon: {
    id: 'volcano_canyon',
    name: '화산 협곡',
    floorColor: '#FCA5A5',
    floorTileColor: '#F87171',
    wallColor: '#7F1D1D',
    wallAccent: '#FB923C',
    obstacleColor: '#57534E',
    badgeBg: '#FF924C',
  },
  space_station: {
    id: 'space_station',
    name: '우주 정거장',
    floorColor: '#312E81',
    floorTileColor: '#3730A3',
    wallColor: '#1E1B4B',
    wallAccent: '#38BDF8',
    obstacleColor: '#6366F1',
    badgeBg: '#A78BFA',
  },
};

/** 보스 아키타입 기본 정의 (10종 순환) */
interface BossArchetype {
  slot: number;
  theme: StageThemeId;
  areaName: string;
  figureId: string;
  baseName: string;
  imageUrl: string;
  color: string;
  accentColor: string;
  baseHp: number;
  baseSpeed: number;
  phase1Desc: string;
  phase2Desc: string;
}

const BOSS_ARCHETYPES: BossArchetype[] = [
  {
    slot: 1,
    theme: 'meadow',
    areaName: '푸른 초원 입구',
    figureId: 'boss-meadow-slime',
    baseName: '대왕 젤리 슬라임',
    imageUrl: '/assets/monsters/boss_meadow.webp',
    color: '#4ADE80',
    accentColor: '#BBF7D0',
    baseHp: 320,
    baseSpeed: 88,
    phase1Desc: '고속 돌진 + 6방향 방울 미사일',
    phase2Desc: '분노 연쇄 돌진 + 10방향 탄막 + 미니 슬라임 소환',
  },
  {
    slot: 2,
    theme: 'meadow',
    areaName: '민들레 언덕',
    figureId: 'boss-meadow-bee',
    baseName: '꿀벌 여왕 버즈',
    imageUrl: '/assets/monsters/boss_meadow.webp',
    color: '#FACC15',
    accentColor: '#2B2338',
    baseHp: 420,
    baseSpeed: 102,
    phase1Desc: '부채꼴 침 미사일 + 독구름 폭탄',
    phase2Desc: '분노 10방향 침 폭풍 + 일벌 무리 소환',
  },
  {
    slot: 3,
    theme: 'toy_castle',
    areaName: '블록 장난감 성',
    figureId: 'boss-toy-robot',
    baseName: '태엽 로봇 캡틴',
    imageUrl: '/assets/monsters/boss_toy.webp',
    color: '#38BDF8',
    accentColor: '#FF6B9D',
    baseHp: 540,
    baseSpeed: 96,
    phase1Desc: '추적 미사일 3연발 + 예고선 돌진',
    phase2Desc: '회전 레이저 링 + 미니 드론 소환 + 예고 장판',
  },
  {
    slot: 4,
    theme: 'toy_castle',
    areaName: '곰인형 왕좌',
    figureId: 'boss-toy-bear',
    baseName: '거대 킹 테디베어',
    imageUrl: '/assets/monsters/boss_toy.webp',
    color: '#D97706',
    accentColor: '#FDE68A',
    baseHp: 680,
    baseSpeed: 100,
    phase1Desc: '단추 미사일 난사 + 쿵쿵 바닥 장판',
    phase2Desc: '연속 충격파 장판 + 사방 단추 폭풍 + 돌진',
  },
  {
    slot: 5,
    theme: 'candy_forest',
    areaName: '솜사탕 과자 숲',
    figureId: 'boss-candy-golem',
    baseName: '쿠키 마법 골렘',
    imageUrl: '/assets/monsters/boss_candy.webp',
    color: '#F472B6',
    accentColor: '#FEF08A',
    baseHp: 850,
    baseSpeed: 98,
    phase1Desc: '초코칩 부채꼴 미사일 + 독설탕 장판',
    phase2Desc: '초고속 12방향 사탕 탄막 + 미니 쿠키 소환',
  },
  {
    slot: 6,
    theme: 'candy_forest',
    areaName: '아이스크림 궁전',
    figureId: 'boss-candy-witch',
    baseName: '슈가 캔디 마녀',
    imageUrl: '/assets/monsters/boss_candy.webp',
    color: '#C084FC',
    accentColor: '#F9A8D4',
    baseHp: 1050,
    baseSpeed: 112,
    phase1Desc: '순간 가속 돌진 + 유도 별사탕 미사일',
    phase2Desc: '분노 나선 탄막 + 연쇄 독구름 + 소환수',
  },
  {
    slot: 7,
    theme: 'volcano_canyon',
    areaName: '불꽃 화산 협곡',
    figureId: 'boss-volcano-drake',
    baseName: '용암 꼬마 드래곤',
    imageUrl: '/assets/monsters/boss_volcano.webp',
    color: '#EF4444',
    accentColor: '#FACC15',
    baseHp: 1280,
    baseSpeed: 116,
    phase1Desc: '화염 미사일 5방향 + 용암 독구름',
    phase2Desc: '불꽃 폭풍 14방향 + 초고속 연쇄 돌진',
  },
  {
    slot: 8,
    theme: 'volcano_canyon',
    areaName: '마그마 분화구',
    figureId: 'boss-volcano-titan',
    baseName: '마그마 바위 거인',
    imageUrl: '/assets/monsters/boss_volcano.webp',
    color: '#B91C1C',
    accentColor: '#FB923C',
    baseHp: 1550,
    baseSpeed: 108,
    phase1Desc: '화산탄 낙하 장판 + 8방향 마그마',
    phase2Desc: '지진 3연속 장판 + 전방위 용암탄 + 미니 골렘',
  },
  {
    slot: 9,
    theme: 'space_station',
    areaName: '은하수 우주 정거장',
    figureId: 'boss-space-ufo',
    baseName: '외계 함장 UFO-X',
    imageUrl: '/assets/monsters/boss_space.webp',
    color: '#38BDF8',
    accentColor: '#A78BFA',
    baseHp: 1880,
    baseSpeed: 122,
    phase1Desc: '플라즈마 유도 미사일 + 궤도 레이저 장판',
    phase2Desc: '초고속 16방향 탄막 + 우주 드론 군단 소환',
  },
  {
    slot: 10,
    theme: 'space_station',
    areaName: '별빛 코어 사령실',
    figureId: 'boss-space-emperor',
    baseName: '다크 스타 엠페러',
    imageUrl: '/assets/monsters/boss_space.webp',
    color: '#7C3AED',
    accentColor: '#FFCE31',
    baseHp: 2250,
    baseSpeed: 128,
    phase1Desc: '우주 탄막 10방향 + 암흑 독구름 장판',
    phase2Desc: '각성 폭주: 18방향 별빛 탄막 + 연쇄 돌진 + 소환',
  },
];

const HIGH_STAGE_PREFIXES = [
  '',
  '강화된 ',
  '각성한 ',
  '전설의 ',
  '신화의 ',
  '초월한 ',
  '우주의 ',
  '심연의 ',
  '무한의 ',
];

/** 스테이지 동적 설정 데이터 */
export interface StageConfig {
  level: number;
  bossSlot: number; // 1~10 (명예 진열장 매핑용)
  theme: StageThemeId;
  title: string;
  areaName: string;
  recommendedPower: number;
  /** 대형 20배 맵 일반 방 총 몬스터 수 (Stage 1: 15~18 → 고스테이지 40~80+) */
  baseEnemyCount: number;
  /** 몬스터 체력 배율 (가파른 선형+지수 곡선) */
  enemyHpMultiplier: number;
  /** 몬스터 공격력 배율 */
  enemyDamageMultiplier: number;
  /** 투사체 속도 */
  projectileSpeed: number;
  /** 특수 적 출현 비율 (0.35 ~ 0.88) */
  specialEnemyRatio: number;
  /** 보스 탄막 개수 가산 */
  bossBarrageBonus: number;
  allowedPatterns: EnemyPatternType[];
  boss: {
    figureId: string;
    name: string;
    imageUrl: string;
    color: string;
    accentColor: string;
    maxHp: number;
    speed: number;
    phase1Desc: string;
    phase2Desc: string;
  };
}

/**
 * 스테이지 번호(1 ~ 9,999)를 받아 결정론적으로 스테이지 설정을 동적 생성
 * - V5 Phase 3: 난이도 대폭 상향 + 20배 맵 대규모 스폰 + 특수 적 5종 단계적 해금
 */
export function getStageConfig(rawStage: number): StageConfig {
  const stage = Math.max(1, Math.min(MAX_INTERNAL_STAGE, Math.floor(rawStage) || 1));
  const bossIdx = (stage - 1) % BOSS_ARCHETYPES.length;
  const cycle = Math.floor((stage - 1) / BOSS_ARCHETYPES.length);
  const arch = BOSS_ARCHETYPES[bossIdx];

  const prefix =
    cycle === 0
      ? ''
      : HIGH_STAGE_PREFIXES[Math.min(HIGH_STAGE_PREFIXES.length - 1, cycle)];
  const bossName = `${prefix}${arch.baseName}`;

  // 난이도 상향 곡선: 초반부터 긴장감 있게, 고스테이지로 갈수록 가파른 선형 + 지수 혼합 성장
  const s = stage - 1;
  const enemyHpMultiplier = Number(
    (1.25 + s * 0.45 + Math.pow(s, 1.42) * 0.16).toFixed(2),
  );
  const enemyDamageMultiplier = Number(
    (1.0 + s * 0.22 + Math.pow(s, 1.2) * 0.05).toFixed(2),
  );

  // 20배 대형 맵 스폰 수: Stage 1 = 16마리, Stage 5 = 28마리, Stage 10 = 42마리, 고스테이지 최대 84마리
  const baseEnemyCount = Math.min(
    84,
    Math.round(16 + s * 2.8 + Math.min(24, cycle * 8)),
  );

  // 탄막 속도: 155 -> 고스테이지 최대 380
  const projectileSpeed = Math.min(
    380,
    Math.round(155 + s * 8 + Math.sqrt(stage) * 10),
  );

  // 특수 적 비율: Stage 1에서도 45% 출현, 고스테이지 85%
  const specialEnemyRatio = Math.min(0.85, 0.45 + s * 0.025);

  // 허용 패턴: Stage 1부터 speedster/missile/shielded 등장, Stage 2부터 toxic, Stage 3부터 spawner 전부 해금!
  const allowedPatterns: EnemyPatternType[] = [
    'charger',
    'speedster',
    'missile',
    'shielded',
  ];
  if (stage >= 2) {
    allowedPatterns.push('toxic', 'shooter3');
  }
  if (stage >= 3) {
    allowedPatterns.push('spawner', 'aoe');
  }

  // 보스 체력: V5 Phase 4 보스 난이도 대폭 상향 (기본 체력 2.6배 + 가파른 스테이지 스케일링)
  const bossMaxHp = Math.round(
    arch.baseHp * 2.6 * (1 + cycle * 2.2 + Math.pow(s, 1.44) * 0.12),
  );
  const bossSpeed = Math.min(265, Math.round(arch.baseSpeed * 1.15 + s * 4.0 + cycle * 16));
  const bossBarrageBonus = Math.min(16, Math.floor(s / 2) + cycle * 3);

  return {
    level: stage,
    bossSlot: arch.slot,
    theme: arch.theme,
    title: `STAGE ${stage} · ${arch.areaName}`,
    areaName: arch.areaName,
    recommendedPower: stage,
    baseEnemyCount,
    enemyHpMultiplier,
    enemyDamageMultiplier,
    projectileSpeed,
    specialEnemyRatio,
    bossBarrageBonus,
    allowedPatterns,
    boss: {
      figureId: arch.figureId,
      name: bossName,
      imageUrl: arch.imageUrl,
      color: arch.color,
      accentColor: arch.accentColor,
      maxHp: bossMaxHp,
      speed: bossSpeed,
      phase1Desc: arch.phase1Desc,
      phase2Desc: arch.phase2Desc,
    },
  };
}

/** 명예 진열장(ShowcaseModal) 호환용 대표 보스 10종 리스트 */
export const STAGE_CONFIGS: StageConfig[] = Array.from({ length: 10 }, (_, i) =>
  getStageConfig(i + 1),
);
