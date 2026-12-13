import type {
  CombatEquipment,
  PetGrowthStage,
  PetSpeciesId,
  StageLevel,
  StatUpgrades,
} from '../types/game';

/** V5 Phase 4 시너지 카드 20종 ID */
export type SynergyId =
  | 'bounce'
  | 'pierce'
  | 'homing'
  | 'freeze'
  | 'lightning'
  | 'orbit'
  | 'multishot'
  | 'atkUp'
  | 'aspdUp'
  | 'healUp'
  | 'explosive'
  | 'split3'
  | 'vampire'
  | 'giantBullet'
  | 'critPower'
  | 'shieldRegen'
  | 'miniDrone'
  | 'knockback'
  | 'skillAutoCharge'
  | 'toxicTrail';

/** 시너지 카드 3단계 등급 (일반 / 희귀 / 레어) */
export type SynergyTier = 'common' | 'rare' | 'legend';

export const SYNERGY_TIER_META: Record<
  SynergyTier,
  {
    label: string;
    multiplier: number;
    badgeBg: string;
    badgeText: string;
    borderColor: string;
    cardBg: string;
  }
> = {
  common: {
    label: '일반',
    multiplier: 1.0,
    badgeBg: '#E5E7EB',
    badgeText: '#374151',
    borderColor: '#9CA3AF',
    cardBg: '#FFFFFF',
  },
  rare: {
    label: '희귀',
    multiplier: 1.5,
    badgeBg: '#DBEAFE',
    badgeText: '#1D4ED8',
    borderColor: '#3B82F6',
    cardBg: '#EFF6FF',
  },
  legend: {
    label: '레어',
    multiplier: 2.2,
    badgeBg: '#FEF3C7',
    badgeText: '#9333EA',
    borderColor: '#A855F7',
    cardBg: '#FAF5FF',
  },
};

/** 시너지 카드 마스터 정의 */
export interface SynergyCardTemplate {
  id: SynergyId;
  title: string;
  color: string;
  icon: string;
  getDesc: (tier: SynergyTier) => string;
}

/** 실제 방 클리어 시 3택 1로 제시되는 등급 포함 시너지 카드 */
export interface SynergyCardOffer {
  id: SynergyId;
  tier: SynergyTier;
  title: string;
  description: string;
  color: string;
  icon: string;
}

/** 하위 호환 타입 별칭 */
export type SynergyCard = SynergyCardOffer;

/** 전투 모드: 일반 모험 vs 별빛 도전의 탑 (1~100층) */
export type BattleMode = 'adventure' | 'tower';

/** React HUD 갱신용 스냅샷 */
export interface BattleHudSnapshot {
  mode: BattleMode;
  hp: number;
  maxHp: number;
  shieldCharges: number;
  roomIndex: number; // 일반: 1~4, 타워: 1~100 (현재 층)
  totalRooms: number; // 일반: 4, 타워: 100
  skillCharge: number; // 0 ~ 100
  dashCooldownRatio: number; // 0 ~ 1
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase2: boolean;
  bossPhase?: 1 | 2 | 3;
  doorOpen: boolean;
  enemiesLeft: number;
  activeSynergies: SynergyId[];
  lootCount: number;
  bannerText: string | null;
  /** V7 Phase 2: 활성 세트 정보 (HUD 배지 표시용) */
  activeSetTier: 0 | 2 | 3;
  activeSetName: string | null;
  activeSetIcon: string | null;
  activeSetColor: string | null;
  /** V7 Phase 3: 타워 전용 HUD 메타 */
  towerFloor?: number;
  towerStartFloor?: number;
  towerCardsRemaining?: number;
  towerHighestClearedFloor?: number;
  towerHighestBossFloor?: number;
  towerMonstersKilled?: number;
}

/** 전투 종료 결과 */
export interface BattleEndResult {
  mode: BattleMode;
  victory: boolean;
  exitedEarly?: boolean;
  stageLevel: StageLevel;
  droppedGears: CombatEquipment[];
  roomsCleared: number;
  /** 타워 전용 정산 메타 */
  towerStartFloor?: number;
  towerHighestClearedFloor?: number;
  towerHighestBossFloor?: number;
  towerDefeatedBossIds?: string[];
  towerMonstersKilled?: number;
}

/** AdventureEngine 초기화 설정 */
export interface AdventureEngineConfig {
  mode?: BattleMode;
  stageLevel: StageLevel;
  /** 타워 시작 층 (1, 6, 11, ... 96) */
  towerStartFloor?: number;
  speciesId: PetSpeciesId;
  petStage: PetGrowthStage;
  petLevel: number;
  petNickname: string;
  isAdult: boolean;
  statUpgrades: StatUpgrades;
  petSkillLevel: number;
  equippedHat: CombatEquipment | null;
  equippedCape: CombatEquipment | null;
  equippedCharm: CombatEquipment | null;
  /** V14 당일 학습 1세트 이상 완료 시 공격력·체력 +10% 공부 파워 버프 */
  studyBuffActive?: boolean;
  onHudUpdate: (hud: BattleHudSnapshot) => void;
  onRequestSynergy: (choices: SynergyCardOffer[]) => void;
  onBattleEnd: (result: BattleEndResult) => void;
}

/** 20종 시너지 카드 마스터 풀 (일반 1.0x / 희귀 1.5x / 레어 2.2x) */
export const SYNERGY_TEMPLATES: SynergyCardTemplate[] = [
  {
    id: 'bounce',
    title: '벽 튕김 탄환',
    color: '#4CC9F0',
    icon: '🔁',
    getDesc: (t) =>
      t === 'legend'
        ? '탄환이 벽에 5회 튕기며 튕길 때마다 피해 +15%!'
        : t === 'rare'
          ? '탄환이 벽에 3회 튕겨서 적을 추격해요!'
          : '탄환이 벽에 2회 튕겨서 적을 추격해요!',
  },
  {
    id: 'pierce',
    title: '관통 별빛샷',
    color: '#A78BFA',
    icon: '⚡',
    getDesc: (t) =>
      t === 'legend'
        ? '모든 적을 관통하며 관통 공격력 +45% 증가!'
        : t === 'rare'
          ? '적을 관통하며 공격력 +20% 증가!'
          : '탄환이 적을 뚫고 뒤의 적도 함께 맞혀요!',
  },
  {
    id: 'homing',
    title: '유도 별탄',
    color: '#FF6B9D',
    icon: '🎯',
    getDesc: (t) =>
      t === 'legend'
        ? '초강력 추적 유도로 화면 내 적을 끝까지 추격!'
        : t === 'rare'
          ? '강력한 유도 탄환이 가까운 적을 빠르게 추격해요!'
          : '탄환이 가까운 적을 향해 부드럽게 휘어 날아가요!',
  },
  {
    id: 'freeze',
    title: '빙결 얼음탄',
    color: '#38BDF8',
    icon: '❄️',
    getDesc: (t) =>
      t === 'legend'
        ? '적중 시 4초간 강하게 얼리고 빙결 적에게 피해 +25%!'
        : t === 'rare'
          ? '적중 시 적을 2.8초 동안 느리게 얼려버려요!'
          : '적중 시 적을 1.8초 동안 느리게 얼려버려요!',
  },
  {
    id: 'lightning',
    title: '번개 연쇄',
    color: '#FFCE31',
    icon: '🌩️',
    getDesc: (t) =>
      t === 'legend'
        ? '적중 시 6연쇄 번개 + 감전 피해 2배 폭격!'
        : t === 'rare'
          ? '적중 시 주변 적 4마리에게 번개가 연쇄돼요!'
          : '적중 시 주변 적 2마리에게 번개가 튕겨요!',
  },
  {
    id: 'orbit',
    title: '회전 궤도탄',
    color: '#F472B6',
    icon: '🪐',
    getDesc: (t) =>
      t === 'legend'
        ? '펫 주위를 초고속으로 도는 별빛 구슬 5개 추가!'
        : t === 'rare'
          ? '펫 주위를 도는 별빛 구슬 3개 추가!'
          : '펫 주위를 도는 별빛 구슬 2개 추가!',
  },
  {
    id: 'multishot',
    title: '탄환 추가 발사',
    color: '#FF924C',
    icon: '✨',
    getDesc: (t) =>
      t === 'legend'
        ? '한 번에 발사되는 탄환 수가 +3발 대폭 증가!'
        : t === 'rare'
          ? '한 번에 발사되는 탄환 수가 +2발 증가!'
          : '한 번에 발사되는 탄환 수가 +1발 늘어나요!',
  },
  {
    id: 'atkUp',
    title: '공격력 강화',
    color: '#EF4444',
    icon: '💥',
    getDesc: (t) =>
      t === 'legend'
        ? '모든 공격력이 55% 폭발적으로 강해져요!'
        : t === 'rare'
          ? '모든 공격력이 35% 강해져요!'
          : '모든 공격력이 22% 강해져요!',
  },
  {
    id: 'aspdUp',
    title: '연사 속도 폭주',
    color: '#4ADE80',
    icon: '💨',
    getDesc: (t) =>
      t === 'legend'
        ? '공격 속도가 50% 초고속으로 빨라져요!'
        : t === 'rare'
          ? '공격 속도가 32% 빨라져요!'
          : '공격 속도가 20% 빨라져요!',
  },
  {
    id: 'healUp',
    title: '체력 회복 + 강화',
    color: '#FB7185',
    icon: '❤️',
    getDesc: (t) =>
      t === 'legend'
        ? '최대 체력 +70 증가 & 체력 70% 대량 회복!'
        : t === 'rare'
          ? '최대 체력 +40 증가 & 체력 45% 회복!'
          : '최대 체력 +22 증가 & 체력 30% 회복!',
  },
  {
    id: 'explosive',
    title: '폭발 별탄',
    color: '#F97316',
    icon: '💣',
    getDesc: (t) =>
      t === 'legend'
        ? '적중 시 대형 광역 폭발(공격력 115%) 발생!'
        : t === 'rare'
          ? '적중 시 주변에 폭발(공격력 75%) 발생!'
          : '적중 시 작은 광역 폭발(공격력 45%) 발생!',
  },
  {
    id: 'split3',
    title: '분산 파편탄',
    color: '#FACC15',
    icon: '🌟',
    getDesc: (t) =>
      t === 'legend'
        ? '적중 시 사방 5갈래로 별빛 파편탄이 분열!'
        : t === 'rare'
          ? '적중 시 3갈래로 별빛 파편탄이 분열!'
          : '적중 시 2갈래로 별빛 파편탄이 분열!',
  },
  {
    id: 'vampire',
    title: '흡혈 별빛',
    color: '#BE123C',
    icon: '🩸',
    getDesc: (t) =>
      t === 'legend'
        ? '적 처치 시 체력을 +11씩 강하게 흡수해요!'
        : t === 'rare'
          ? '적 처치 시 체력을 +6씩 회복해요!'
          : '적 처치 시 체력을 +3씩 회복해요!',
  },
  {
    id: 'giantBullet',
    title: '거대화 탄환',
    color: '#8B5CF6',
    icon: '🔮',
    getDesc: (t) =>
      t === 'legend'
        ? '탄환 크기 2배 + 공격력 +55% 거대 별탄!'
        : t === 'rare'
          ? '탄환 크기 1.6배 + 공격력 +37.5% 증가!'
          : '탄환 크기 1.35배 + 공격력 +25% 증가!',
  },
  {
    id: 'critPower',
    title: '치명타 극대화',
    color: '#F59E0B',
    icon: '⚡',
    getDesc: (t) =>
      t === 'legend'
        ? '치명타 확률 +24% & 치명타 배율 +80%!'
        : t === 'rare'
          ? '치명타 확률 +16% & 치명타 배율 +50%!'
          : '치명타 확률 +10% & 치명타 배율 +30%!',
  },
  {
    id: 'shieldRegen',
    title: '보호막 재생',
    color: '#06B6D4',
    icon: '🛡️',
    getDesc: (t) =>
      t === 'legend'
        ? '즉시 보호막 +3회 & 매 방 보호막 +2회 충전!'
        : t === 'rare'
          ? '즉시 보호막 +2회 & 매 방 보호막 +1회 충전!'
          : '즉시 보호막 +1회 & 매 방 보호막 +1회 충전!',
  },
  {
    id: 'miniDrone',
    title: '미니 드론 소환',
    color: '#3B82F6',
    icon: '🤖',
    getDesc: (t) =>
      t === 'legend'
        ? '자동 사격 별빛 드론 3기가 적을 집중 포격!'
        : t === 'rare'
          ? '자동 사격 별빛 드론 2기가 함께 싸워요!'
          : '자동 사격 별빛 드론 1기가 함께 싸워요!',
  },
  {
    id: 'knockback',
    title: '넉백 충격파',
    color: '#10B981',
    icon: '🌊',
    getDesc: (t) =>
      t === 'legend'
        ? '적중 시 적을 강하게 밀쳐내고 충격 피해 +35%!'
        : t === 'rare'
          ? '적중 시 적을 멀리 밀쳐내 접근을 막아요!'
          : '적중 시 적을 뒤로 밀쳐내요!',
  },
  {
    id: 'skillAutoCharge',
    title: '스킬 자동 충전',
    color: '#C084FC',
    icon: '🔋',
    getDesc: (t) =>
      t === 'legend'
        ? '매초 스킬 게이지 +12% 초고속 자동 충전!'
        : t === 'rare'
          ? '매초 스킬 게이지 +7% 자동 충전!'
          : '매초 스킬 게이지 +4% 자동 충전!',
  },
  {
    id: 'toxicTrail',
    title: '맹독 장판 추가',
    color: '#84CC16',
    icon: '🧪',
    getDesc: (t) =>
      t === 'legend'
        ? '적 처치 시 6초간 강력한 아군 독구름 장판 생성!'
        : t === 'rare'
          ? '적 처치 시 4.5초간 아군 독구름 장판 생성!'
          : '적 처치 시 3초간 아군 독구름 장판 생성!',
  },
];

/** 무작위 3택 1 시너지 카드 + 등급(일반 60% / 희귀 28% / 레어 12%) 추첨 */
export function rollSynergyChoices(count = 3): SynergyCardOffer[] {
  const shuffled = [...SYNERGY_TEMPLATES].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((tpl) => {
    const r = Math.random();
    const tier: SynergyTier = r < 0.12 ? 'legend' : r < 0.4 ? 'rare' : 'common';
    return {
      id: tpl.id,
      tier,
      title: tpl.title,
      description: tpl.getDesc(tier),
      color: tpl.color,
      icon: tpl.icon,
    };
  });
}
