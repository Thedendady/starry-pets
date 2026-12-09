import type { PetGrowthStage, PetSpeciesId, PetSpeciesMeta } from '../types/game';

/** V5 4단계 성장 필요 경험치 기준 (밥 한 번에 진화 불가, 꾸준한 학습·육성 설계) */
export const PET_GROWTH_THRESHOLDS: Record<PetGrowthStage, number> = {
  egg: 0,
  baby: 150,
  child: 600,
  adult: 1800,
};

/** 성체 이후 최대 무한 레벨 */
export const MAX_PET_LEVEL = 9999;

/** 성체 달성 시 기본 모험 전투 능력치 보너스 (+35%) */
export const ADULT_COMBAT_STAT_BONUS = 0.35;

/** 성체 달성 시 고유 액티브 스킬 위력 배율 (×1.4, AdventureEngine.ts 동기화) */
export const ADULT_SKILL_POWER_MULT = 1.4;

/** 성체 달성 시 이동속도 보너스 (+12%, AdventureEngine.ts 동기화) */
export const ADULT_MOVE_SPEED_BONUS_PCT = 12;

/** 펫 종별 기본 공격 명칭 (AdventureEngine.ts 전투 투사체 연출 기준) */
export const PET_BASIC_ATTACK_LABELS: Record<PetSpeciesId, string> = {
  corgi: '황금 뼈다귀 부메랑',
  cat: '빠른 발톱 연사',
  tyranno: '꼬마 화염구',
  triceratops: '단단한 뿔 충격탄',
  mochi: '폭신한 찹쌀떡탄',
  cloudy: '별빛 구름탄',
  spino: '아쿠아 제트',
};

export function getPetBasicAttackLabel(speciesId: PetSpeciesId): string {
  return PET_BASIC_ATTACK_LABELS[speciesId] ?? '별빛 기본 탄환';
}

/** 구(V5 초기) 성체 레벨업 필요 경험치 공식 (구 세이브 진행률 비례 마이그레이션 전용) */
export function getLegacyPetLevelExp(level: number): number {
  const safeLv = Math.max(1, Math.min(MAX_PET_LEVEL, level));
  return Math.floor(120 * Math.pow(safeLv, 1.35) + 40 * safeLv);
}

/** 성체 이후 레벨업 필요 경험치 재설계 곡선 (현실적 장기 성장: floor(80 + 18 * L^0.72)) */
export function getNextPetLevelExp(level: number): number {
  const safeLv = Math.max(1, Math.min(MAX_PET_LEVEL, level));
  return Math.floor(80 + 18 * Math.pow(safeLv, 0.72));
}

/**
 * 성체 레벨 비례 추가 전투력 점감 보너스 (0 ~ 2.95, 점근 상한 +300%)
 * - 기존 성체 Lv.1~100 능력치 하락을 방지(동등~소폭 우위)하면서 기존 Lv.150 하드캡(+200%)을 해소
 */
export function getPetLevelCombatBonus(level: number): number {
  if (level <= 1) return 0;
  const d = level - 1;
  const extra = 240 * (d / (d + 85)) + 60 * (d / (d + 600));
  return Math.round(extra) / 100;
}

/** 성체 레벨업(+1 Lv) 시 증가하는 전투 능력치 % 미리보기 (실제 공식 기반) */
export function getPetNextLevelDeltaPct(level: number): number {
  const safeLv = Math.max(1, Math.min(MAX_PET_LEVEL - 1, level));
  const curApplied = Math.round(getPetLevelCombatBonus(safeLv) * 100);
  const nextApplied = Math.round(getPetLevelCombatBonus(safeLv + 1) * 100);
  if (nextApplied > curApplied) {
    return nextApplied - curApplied;
  }
  const d1 = safeLv - 1;
  const d2 = safeLv;
  const exact1 = 240 * (d1 / (d1 + 85)) + 60 * (d1 / (d1 + 600));
  const exact2 = 240 * (d2 / (d2 + 85)) + 60 * (d2 / (d2 + 600));
  return Math.max(0.1, Math.round((exact2 - exact1) * 10) / 10);
}

/** 성체 총 전투 능력치 보너스 % (각성 +35% + 성체 Lv 추가 보너스) */
export function getPetTotalAdultBonusPct(level: number): number {
  return Math.round((ADULT_COMBAT_STAT_BONUS + getPetLevelCombatBonus(level)) * 100);
}

/** 모험 슬롯·진열장용 펫 성장 단계 및 적용 능력치 간결 요약 */
export function getPetCombatAbilityTag(
  stage: PetGrowthStage,
  level = 1,
): string {
  if (stage === 'egg') return '알 · 부화 필요';
  if (stage === 'baby') return '아기 · 기본 스킬';
  if (stage === 'child') return '어린이 · 기본 스킬';
  return `어른 Lv.${level} · +${getPetTotalAdultBonusPct(level)}%`;
}

/**
 * V5 펫 6종 마스터 데이터 배열 (초기 4종 + 신규 2종 모찌·구름이)
 */
export const PET_SPECIES_LIST: PetSpeciesMeta[] = [
  {
    id: 'corgi',
    name: '웰시코기',
    speciesLabel: '강아지',
    defaultNickname: '코기',
    skillName: '물어오기',
    skillDescription: '빠르게 달려가 주변 적에게 강력한 박치기 공격을 합니다.',
    awakenedSkillName: '황금빛 물어오기',
    awakenedSkillDescription:
      '성체 각성: 황금 오라를 두르고 더 넓은 범위로 초고속 돌진 공격을 합니다. (전투 능력치 +35%)',
    adultAuraColor: '#FFCE31',
    assetBase: '/assets/pets/corgi',
    themeColor: '#FF924C',
    accentColor: '#FFF3D6',
    eggPatternColor: '#FF924C',
    speechLines: [
      '멍멍! 오늘도 별 모으러 가자!',
      '쓰다듬어 줘서 기분 최고야!',
      '간식 냄새가 나는 것 같아!',
      '내 방이 점점 더 예뻐지고 있어!',
    ],
  },
  {
    id: 'cat',
    name: '치즈 고양이',
    speciesLabel: '고양이',
    defaultNickname: '치즈냥',
    skillName: '사뿐사뿐',
    skillDescription: '민첩하게 3연속 할퀴기 발톱 파동을 날립니다.',
    awakenedSkillName: '별빛 사뿐사뿐',
    awakenedSkillDescription:
      '성체 각성: 별빛 발톱이 5방향으로 퍼지며 적을 관통합니다. (전투 능력치 +35%)',
    adultAuraColor: '#FF6B9D',
    assetBase: '/assets/pets/cat',
    themeColor: '#FFB703',
    accentColor: '#FFE599',
    eggPatternColor: '#FF6B9D',
    speechLines: [
      '야옹~ 폭신한 침대가 좋아!',
      '그르릉... 기분이 날아갈 것 같아!',
      '별을 모아서 예쁜 리본 달아줘!',
      '사뿐사뿐 모험 떠날 준비 완료!',
    ],
  },
  {
    id: 'tyranno',
    name: '티라노사우루스',
    speciesLabel: '공룡',
    defaultNickname: '티라노',
    skillName: '꼬마 불꽃',
    skillDescription: '전방에 뜨거운 불꽃 구슬을 뿜어 범위 피해를 줍니다.',
    awakenedSkillName: '유성 꼬마 불꽃',
    awakenedSkillDescription:
      '성체 각성: 거대한 유성 불꽃을 발사해 넓은 범위를 태웁니다. (전투 능력치 +35%)',
    adultAuraColor: '#FF595E',
    assetBase: '/assets/pets/tyrano',
    themeColor: '#4ADE80',
    accentColor: '#BBF7D0',
    eggPatternColor: '#22C55E',
    speechLines: [
      '크앙! 나는 멋쟁이 꼬마 공룡이야!',
      '특제 영양식 먹으면 쑥쑥 클래!',
      '불꽃 연습 중이야, 후~!',
      '우리 방이 세상에서 제일 멋져!',
    ],
  },
  {
    id: 'triceratops',
    name: '트리케라톱스',
    speciesLabel: '공룡',
    defaultNickname: '트리케라',
    skillName: '단단한 방패',
    skillDescription: '일시적으로 무적 방패를 생성하고 주변 적을 밀어냅니다.',
    awakenedSkillName: '별빛 단단한 방패',
    awakenedSkillDescription:
      '성체 각성: 무적 방패가 지속되며 충격파로 주변 적에게 큰 피해를 줍니다. (전투 능력치 +35%)',
    adultAuraColor: '#4CC9F0',
    assetBase: '/assets/pets/tricera',
    themeColor: '#4CC9F0',
    accentColor: '#CAF0F8',
    eggPatternColor: '#0096C7',
    speechLines: [
      '쿵쿵! 내가 튼튼하게 지켜줄게!',
      '세 개의 뿔이 반짝반짝해!',
      '쓰다듬어 주니까 힘이 솟아나!',
      '공부하고 오면 같이 놀자!',
    ],
  },
  {
    id: 'mochi',
    name: '모찌',
    speciesLabel: '별빛 찹쌀떡',
    defaultNickname: '모찌',
    skillName: '별빛 찹쌀떡 폭발',
    skillDescription: '주변 적을 팡! 밀어내는 광역 폭발과 함께 체력을 회복합니다.',
    awakenedSkillName: '각성 별빛 찹쌀떡 폭발',
    awakenedSkillDescription:
      '성체 각성: 더 넓은 찹쌀떡 충격파로 적을 크게 밀어내고 체력을 대폭 회복합니다. (전투 능력치 +35%)',
    adultAuraColor: '#F472B6',
    assetBase: '/assets/pets/mochi',
    themeColor: '#F9A8D4',
    accentColor: '#FCE7F3',
    eggPatternColor: '#EC4899',
    speechLines: [
      '말랑말랑~ 오늘도 공부 화이팅!',
      '별빛 찹쌀떡처럼 쫀득하게 풀어보자!',
      '쓰다듬으면 기분이 폭신폭신해져!',
      '모험에서 내가 체력을 지켜줄게!',
    ],
  },
  {
    id: 'cloudy',
    name: '구름이',
    speciesLabel: '하늘 구름',
    defaultNickname: '구름이',
    skillName: '뭉게구름 돌풍',
    skillDescription: '이동 속도가 대폭 빨라지며 적을 추적하는 유도 깃털탄을 발사합니다.',
    awakenedSkillName: '각성 뭉게구름 돌풍',
    awakenedSkillDescription:
      '성체 각성: 초고속 바람을 타고 6발의 별빛 유도 깃털탄을 쏟아붓습니다. (전투 능력치 +35%)',
    adultAuraColor: '#38BDF8',
    assetBase: '/assets/pets/cloudy',
    themeColor: '#7DD3FC',
    accentColor: '#E0F2FE',
    eggPatternColor: '#0284C7',
    speechLines: [
      '둥실둥실~ 하늘처럼 기분이 맑아!',
      '바람을 타고 퀴즈도 척척 맞혀보자!',
      '구름 침대 위에서 쉬는 게 최고야!',
      '유도 깃털탄으로 보스를 혼내주자!',
    ],
  },
  {
    id: 'spino',
    name: '스피노사우루스',
    speciesLabel: '물결 공룡',
    defaultNickname: '스피노',
    skillName: '해일 쓰나미',
    skillDescription:
      '전방 넓은 범위에 거대한 청록 해일 파도를 일으키고 3초간 소용돌이 물장판을 생성합니다.',
    awakenedSkillName: '메가 해일 쓰나미',
    awakenedSkillDescription:
      '성체 각성: 초대형 해일 파도와 강화 소용돌이로 적을 쓸어버립니다. (전투 능력치 +35%)',
    adultAuraColor: '#06B6D4',
    assetBase: '/assets/pets/spino',
    themeColor: '#06B6D4',
    accentColor: '#FB7185',
    eggPatternColor: '#0891B2',
    speechLines: [
      '내 등지느러미 멋지지?',
      '물놀이 가고 싶어!',
      '파도처럼 빠르게 모험하자!',
      '오늘 퀴즈도 멋지게 풀자!',
    ],
  },
];

/** ID 기준 빠른 조회 맵 */
export const PET_SPECIES_MAP: Record<string, PetSpeciesMeta> = Object.fromEntries(
  PET_SPECIES_LIST.map((pet) => [pet.id, pet]),
);

/** 펫 종 ID로 마스터 정보 조회 */
export function getPetSpeciesById(speciesId: PetSpeciesId): PetSpeciesMeta {
  return PET_SPECIES_MAP[speciesId] ?? PET_SPECIES_LIST[0];
}

/** 실제 2D 카툰 PNG 파일 베이스명 매핑 */
const PET_PNG_BASE: Record<string, string> = {
  corgi: 'corgi',
  cat: 'cat',
  tyranno: 'tyrano',
  triceratops: 'tricera',
  mochi: 'mochi',
  cloudy: 'cloudy',
  spino: 'spino',
};

/** 모든 7종 펫이 전용 _egg.webp / _adult.webp 변형 보유 */
const HAS_STAGE_VARIANTS = new Set<string>([
  'corgi',
  'cat',
  'tyranno',
  'triceratops',
  'mochi',
  'cloudy',
  'spino',
]);

export function hasDedicatedAdultPng(speciesId: PetSpeciesId): boolean {
  return HAS_STAGE_VARIANTS.has(speciesId);
}

/**
 * 펫 성장 단계별 실제 WebP 이미지 경로 반환 (7종 모두 100% WebP)
 * - egg -> /assets/pets/{base}_egg.webp
 * - baby / child -> /assets/pets/{base}.webp
 * - adult -> /assets/pets/{base}_adult.webp
 */
export function getPetImageUrl(
  speciesId: PetSpeciesId,
  stage: PetGrowthStage = 'child',
): string {
  const base = PET_PNG_BASE[speciesId] ?? speciesId;
  if (stage === 'egg') return `/assets/pets/${base}_egg.webp`;
  if (stage === 'adult') return `/assets/pets/${base}_adult.webp`;
  return `/assets/pets/${base}.webp`;
}
