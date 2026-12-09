/**
 * V7 Phase 2: 8개 활성 3슬롯 장비 세트 시각 테마 & 2세트 보너스 단일 정의
 * - 실제 3부위 템플릿이 존재하는 8개 세트만 관리 (빈 세트 cloud_dream 제외)
 * - 전투(AdventureEngine/BattleCanvas), 내 방(RoomStage), 장착창(AdventureTab)이 모두 이 매핑을 공유
 */

export type ActiveGearSetId =
  | 'star_knight'
  | 'flame_hero'
  | 'cosmos_explorer'
  | 'aegis_guard'
  | 'thunder_dash'
  | 'venom_hunter'
  | 'frost_ice'
  | 'mecha_cyber';

export type SetParticleKind =
  | 'star'
  | 'flame'
  | 'cosmos'
  | 'leaf'
  | 'spark'
  | 'venom'
  | 'frost'
  | 'pixel';

export type SetAuraStyle =
  | 'golden_ring'
  | 'ember_ring'
  | 'orbit_ring'
  | 'leaf_shield'
  | 'volt_ring'
  | 'toxic_ring'
  | 'crystal_ring'
  | 'hex_ring';

export interface TwoSetStatBonus {
  label: string;
  atkPct?: number;
  hpPct?: number;
  moveSpdPct?: number;
  aspdPct?: number;
  critPct?: number;
  skillChargePct?: number;
}

export interface GearSetVisualTheme {
  id: ActiveGearSetId;
  name: string;
  shortName: string;
  icon: string;
  primary: string;
  secondary: string;
  glow: string;
  projectileTint: string;
  auraStyle: SetAuraStyle;
  particleKind: SetParticleKind;
  particleSymbols: [string, string];
  twoSetBonus: TwoSetStatBonus;
  twoSetDesc: string;
  threeSetVisualDesc: string;
}

export const GEAR_SET_VISUALS: Record<ActiveGearSetId, GearSetVisualTheme> = {
  star_knight: {
    id: 'star_knight',
    name: '별빛 기사 세트',
    shortName: '별빛 기사',
    icon: '⭐',
    primary: '#FFCF33',
    secondary: '#FFF3B0',
    glow: 'rgba(255, 207, 51, 0.55)',
    projectileTint: '#FFD95A',
    auraStyle: 'golden_ring',
    particleKind: 'star',
    particleSymbols: ['✦', '★'],
    twoSetBonus: { label: '공격력 +8%', atkPct: 0.08 },
    twoSetDesc: '황금 별빛 링 오라 · 공격력 +8%',
    threeSetVisualDesc: '별가루 발걸음 잔상 + 황금 탄환 글로우 + 5타 별빛 파동',
  },
  flame_hero: {
    id: 'flame_hero',
    name: '불꽃 용사 세트',
    shortName: '불꽃 용사',
    icon: '🔥',
    primary: '#FF595E',
    secondary: '#FDBA74',
    glow: 'rgba(255, 89, 94, 0.55)',
    projectileTint: '#FF7043',
    auraStyle: 'ember_ring',
    particleKind: 'flame',
    particleSymbols: ['🔥', '✦'],
    twoSetBonus: { label: '공격력 +6% · 치확 +4%', atkPct: 0.06, critPct: 0.04 },
    twoSetDesc: '불꽃 회전 링 오라 · 공격력 +6% · 치명타 +4%',
    threeSetVisualDesc: '불티 잔상 파티클 + 화염 탄환 궤적 + 5타 불꽃 충격파',
  },
  cosmos_explorer: {
    id: 'cosmos_explorer',
    name: '우주 탐험가 세트',
    shortName: '우주 탐험가',
    icon: '🌌',
    primary: '#818CF8',
    secondary: '#C4B5FD',
    glow: 'rgba(129, 140, 248, 0.58)',
    projectileTint: '#A78BFA',
    auraStyle: 'orbit_ring',
    particleKind: 'cosmos',
    particleSymbols: ['✧', '⋆'],
    twoSetBonus: { label: '스킬 충전 +14%', skillChargePct: 0.14 },
    twoSetDesc: '은하 궤도 링 오라 · 스킬 충전 속도 +14%',
    threeSetVisualDesc: '은하수 별먼지 잔상 + 성운 탄환 궤적 + 5타 우주 파동',
  },
  aegis_guard: {
    id: 'aegis_guard',
    name: '초원 수호 세트',
    shortName: '초원 수호',
    icon: '🌿',
    primary: '#34D399',
    secondary: '#BBF7D0',
    glow: 'rgba(52, 211, 153, 0.52)',
    projectileTint: '#4ADE80',
    auraStyle: 'leaf_shield',
    particleKind: 'leaf',
    particleSymbols: ['🍃', '✦'],
    twoSetBonus: { label: '최대 체력 +12%', hpPct: 0.12 },
    twoSetDesc: '초원 수호 링 오라 · 최대 체력 +12%',
    threeSetVisualDesc: '나뭇잎 잔상 파티클 + 에메랄드 탄환 + 5타 수호 파동',
  },
  thunder_dash: {
    id: 'thunder_dash',
    name: '번개 질주 세트',
    shortName: '번개 질주',
    icon: '⚡',
    primary: '#38BDF8',
    secondary: '#FEF08A',
    glow: 'rgba(56, 189, 248, 0.58)',
    projectileTint: '#38BDF8',
    auraStyle: 'volt_ring',
    particleKind: 'spark',
    particleSymbols: ['⚡', '✦'],
    twoSetBonus: { label: '이동속도 +6% · 공속 +6%', moveSpdPct: 0.06, aspdPct: 0.06 },
    twoSetDesc: '전격 스파크 링 오라 · 이동속도 +6% · 공속 +6%',
    threeSetVisualDesc: '번개 스파크 잔상 + 전격 탄환 글로우 + 5타 번개 파동',
  },
  venom_hunter: {
    id: 'venom_hunter',
    name: '맹독 사냥꾼 세트',
    shortName: '맹독 사냥꾼',
    icon: '☠️',
    primary: '#A855F7',
    secondary: '#A3E635',
    glow: 'rgba(168, 85, 247, 0.55)',
    projectileTint: '#C084FC',
    auraStyle: 'toxic_ring',
    particleKind: 'venom',
    particleSymbols: ['✦', '●'],
    twoSetBonus: { label: '공격력 +5% · 치확 +5%', atkPct: 0.05, critPct: 0.05 },
    twoSetDesc: '보랏빛 맹독 링 오라 · 공격력 +5% · 치명타 +5%',
    threeSetVisualDesc: '라임·보라 포자 잔상 + 독빛 탄환 궤적 + 5타 맹독 파동',
  },
  frost_ice: {
    id: 'frost_ice',
    name: '서리 얼음 세트',
    shortName: '서리 얼음',
    icon: '❄️',
    primary: '#22D3EE',
    secondary: '#E0F2FE',
    glow: 'rgba(34, 211, 238, 0.56)',
    projectileTint: '#67E8F9',
    auraStyle: 'crystal_ring',
    particleKind: 'frost',
    particleSymbols: ['❄', '✧'],
    twoSetBonus: { label: '최대 체력 +10% · 공속 +5%', hpPct: 0.1, aspdPct: 0.05 },
    twoSetDesc: '얼음 결정 링 오라 · 최대 체력 +10% · 공속 +5%',
    threeSetVisualDesc: '서리 눈결정 잔상 + 빙결 탄환 글로우 + 5타 서리 파동',
  },
  mecha_cyber: {
    id: 'mecha_cyber',
    name: '메카 사이버 세트',
    shortName: '메카 사이버',
    icon: '🤖',
    primary: '#F472B6',
    secondary: '#67E8F9',
    glow: 'rgba(244, 114, 182, 0.58)',
    projectileTint: '#EC4899',
    auraStyle: 'hex_ring',
    particleKind: 'pixel',
    particleSymbols: ['◆', '✦'],
    twoSetBonus: { label: '공속 +8% · 치확 +4%', aspdPct: 0.08, critPct: 0.04 },
    twoSetDesc: '사이버 홀로 링 오라 · 공속 +8% · 치명타 +4%',
    threeSetVisualDesc: '네온 픽셀 잔상 + 사이버 탄환 궤적 + 5타 홀로그램 파동',
  },
};

export const ACTIVE_GEAR_SET_LIST: GearSetVisualTheme[] = Object.values(GEAR_SET_VISUALS);

export function getGearSetVisual(setId: string | null | undefined): GearSetVisualTheme | null {
  if (!setId) return null;
  return (GEAR_SET_VISUALS as Record<string, GearSetVisualTheme | undefined>)[setId] ?? null;
}
