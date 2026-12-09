import type {
  CombatEquipment,
  EquipmentRarity,
  EquipmentSlot,
  PetSpeciesId,
} from '../types/game';
import {
  GEAR_SET_VISUALS,
  getGearSetVisual,
  type GearSetVisualTheme,
  type TwoSetStatBonus,
} from './gearSetVisuals';

/** 5등급 희귀도 메타 정보 (일반·고급·희귀·영웅·전설) */
export const RARITY_META: Record<
  EquipmentRarity,
  {
    label: string;
    bg: string;
    text: string;
    border: string;
    order: number;
    statMult: number;
    isRainbow?: boolean;
  }
> = {
  common: {
    label: '일반',
    bg: '#F3F4F6',
    text: '#4B5563',
    border: '#9CA3AF',
    order: 1,
    statMult: 1.0,
  },
  uncommon: {
    label: '고급',
    bg: '#DCFCE7',
    text: '#15803D',
    border: '#22C55E',
    order: 2,
    statMult: 1.22,
  },
  rare: {
    label: '희귀',
    bg: '#DBEAFE',
    text: '#1D4ED8',
    border: '#3B82F6',
    order: 3,
    statMult: 1.48,
  },
  epic: {
    label: '영웅',
    bg: '#EDE9FE',
    text: '#6D28D9',
    border: '#8B5CF6',
    order: 4,
    statMult: 1.8,
  },
  legendary: {
    label: '전설',
    bg: '#FEF3C7',
    text: '#B45309',
    border: '#F59E0B',
    order: 5,
    statMult: 2.2,
    isRainbow: true,
  },
};

export const RARITY_ORDER_LIST: EquipmentRarity[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
];

/** 장비 부위 라벨 */
export const GEAR_SLOT_LABELS: Record<EquipmentSlot, string> = {
  hat: '모자',
  cape: '망토',
  charm: '부적',
};

/** 8종 활성 3부위 세트 정의 (빈 세트 cloud_dream 제거로 미달성 세트 노출 방지) */
export interface GearSetMeta {
  id: string;
  name: string;
  badgeColor: string;
  icon: string;
}

export const GEAR_SETS: Record<string, GearSetMeta> = {
  star_knight: { id: 'star_knight', name: '별빛 기사 세트', badgeColor: '#FFCF33', icon: '⭐' },
  flame_hero: { id: 'flame_hero', name: '불꽃 용사 세트', badgeColor: '#EF4444', icon: '🔥' },
  cosmos_explorer: { id: 'cosmos_explorer', name: '우주 탐험가 세트', badgeColor: '#6366F1', icon: '🌌' },
  aegis_guard: { id: 'aegis_guard', name: '초원 수호 세트', badgeColor: '#22C55E', icon: '🌿' },
  thunder_dash: { id: 'thunder_dash', name: '번개 질주 세트', badgeColor: '#38BDF8', icon: '⚡' },
  venom_hunter: { id: 'venom_hunter', name: '맹독 사냥꾼 세트', badgeColor: '#A855F7', icon: '☠️' },
  frost_ice: { id: 'frost_ice', name: '서리 얼음 세트', badgeColor: '#06B6D4', icon: '❄️' },
  mecha_cyber: { id: 'mecha_cyber', name: '메카 사이버 세트', badgeColor: '#EC4899', icon: '🤖' },
};

/** 12종 세트 전용 고정 랜덤 패시브 풀 */
export type SetPassiveId =
  | 'invuln_shield'
  | 'star_meteor'
  | 'kill_heal_pct'
  | 'dash_berserk'
  | 'shock_aura'
  | 'extra_missile'
  | 'boss_slayer'
  | 'toxic_immune'
  | 'crit_surge'
  | 'skill_overdrive'
  | 'room_barrier'
  | 'vampire_fang';

export interface SetPassiveMeta {
  id: SetPassiveId;
  name: string;
  icon: string;
  description: string;
}

export const SET_PASSIVE_POOL: SetPassiveMeta[] = [
  {
    id: 'invuln_shield',
    name: '별빛 절대 방벽',
    icon: '🛡️',
    description: '피격 시 3초 무적 보호막 발동 (쿨타임 15초)',
  },
  {
    id: 'star_meteor',
    name: '별빛 운석 소환',
    icon: '☄️',
    description: '공격 시 15% 확률로 적 위치에 별빛 운석 낙하 (2.2배 광역 피해)',
  },
  {
    id: 'kill_heal_pct',
    name: '생명력 수확',
    icon: '💚',
    description: '적 처치 시 최대 체력의 3% 즉시 회복',
  },
  {
    id: 'dash_berserk',
    name: '질주 폭주',
    icon: '💨',
    description: '대시 사용 후 2.5초간 공격력 +40% 증가',
  },
  {
    id: 'shock_aura',
    name: '번개 감전 오라',
    icon: '⚡',
    description: '1.2초마다 주변 적에게 자동 감전 오라 피해',
  },
  {
    id: 'extra_missile',
    name: '추적 미사일 지원',
    icon: '🚀',
    description: '공격 시 20% 확률로 유도 별빛 미사일 추가 발사 (1.25배 피해)',
  },
  {
    id: 'boss_slayer',
    name: '거인 사냥꾼',
    icon: '👑',
    description: '보스 몬스터에게 주는 모든 피해 +25%',
  },
  {
    id: 'toxic_immune',
    name: '맹독 면역과 질주',
    icon: '🧪',
    description: '독구름 피해 완전 면역 + 독구름 위에서 이동속도 +25%',
  },
  {
    id: 'crit_surge',
    name: '치명타 극대화',
    icon: '💥',
    description: '치명타 확률 +12% & 치명타 피해 배율 +25%',
  },
  {
    id: 'skill_overdrive',
    name: '스킬 과충전',
    icon: '🔋',
    description: '펫 고유 스킬 게이지 충전 속도 +55%',
  },
  {
    id: 'room_barrier',
    name: '수호자의 가호',
    icon: '✨',
    description: '방 입장 시 보호막 +2회 & 체력 10% 회복',
  },
  {
    id: 'vampire_fang',
    name: '흡혈 별빛 송곳니',
    icon: '🩸',
    description: '적 적중 시 12% 확률로 체력 +4 흡수',
  },
];

export const SET_PASSIVE_MAP: Record<string, SetPassiveMeta> = Object.fromEntries(
  SET_PASSIVE_POOL.map((p) => [p.id, p]),
);

export function rollRandomSetPassiveId(): SetPassiveId {
  return SET_PASSIVE_POOL[Math.floor(Math.random() * SET_PASSIVE_POOL.length)].id;
}

/** 장비 기본 특수효과 유형 */
export type GearSpecialEffectType =
  | 'critChance'
  | 'skillChargeBonus'
  | 'roomShield'
  | 'healOnKill';

/** 펫 시너지 보너스 유형 */
export type PetSynergyEffectType =
  | 'aspdPct'
  | 'atkPct'
  | 'hpPct'
  | 'critPct'
  | 'skillChargePct'
  | 'moveSpdBonus';

export interface GearBaseTemplate {
  templateId: string;
  name: string;
  slot: EquipmentSlot;
  baseAtk: number;
  baseHp: number;
  baseMoveSpd: number;
  baseAspd: number;
  baseCrit: number;
  effectType?: GearSpecialEffectType;
  effectBase?: number;
  setId?: string;
  synergyPetId?: PetSpeciesId;
  synergyEffectType?: PetSynergyEffectType;
  synergyValue?: number;
  synergyDesc?: string;
  assetPath: string;
}

/**
 * V5 Phase 4 총 42종 베이스 장비 (모자 14 + 망토 14 + 부적 14)
 * - 7종 3부위 세트 장비(21종) + 6종 펫 시너지 장비 다수 포함
 */
export const GEAR_BASE_TEMPLATES: GearBaseTemplate[] = [
  // ==================== 모자 (Hat, 14종: 8종 세트 + 6종 펫 시너지) ====================
  { templateId: 'hat-star-knight', name: '별빛 기사의 투구', slot: 'hat', baseAtk: 8, baseHp: 22, baseMoveSpd: 3, baseAspd: 0.05, baseCrit: 0.04, setId: 'star_knight', effectType: 'critChance', effectBase: 0.05, assetPath: '/assets/items/gear_hat_knight.webp' },
  { templateId: 'hat-flame-hero', name: '불꽃 용사의 왕관', slot: 'hat', baseAtk: 10, baseHp: 18, baseMoveSpd: 2, baseAspd: 0.05, baseCrit: 0.05, setId: 'flame_hero', assetPath: '/assets/items/gear_hat_dragon.webp' },
  { templateId: 'hat-cosmos-explorer', name: '우주 탐험 헬멧', slot: 'hat', baseAtk: 8, baseHp: 20, baseMoveSpd: 5, baseAspd: 0.06, baseCrit: 0.04, setId: 'cosmos_explorer', effectType: 'skillChargeBonus', effectBase: 0.15, assetPath: '/assets/items/gear_hat_cosmic.webp' },
  { templateId: 'hat-aegis-guard', name: '초원 수호 철투구', slot: 'hat', baseAtk: 5, baseHp: 32, baseMoveSpd: 2, baseAspd: 0.03, baseCrit: 0.02, setId: 'aegis_guard', effectType: 'roomShield', effectBase: 1, assetPath: '/assets/items/gear_hat_knight.webp' },
  { templateId: 'hat-thunder-dash', name: '번개 질주 바이저', slot: 'hat', baseAtk: 7, baseHp: 14, baseMoveSpd: 9, baseAspd: 0.08, baseCrit: 0.05, setId: 'thunder_dash', assetPath: '/assets/items/acc_sunglasses.webp' },
  { templateId: 'hat-venom-hunter', name: '맹독 사냥꾼 후드', slot: 'hat', baseAtk: 9, baseHp: 16, baseMoveSpd: 5, baseAspd: 0.06, baseCrit: 0.06, setId: 'venom_hunter', assetPath: '/assets/items/gear_hat_venom.webp' },
  { templateId: 'hat-frost-ice', name: '서리 얼음 왕관', slot: 'hat', baseAtk: 8, baseHp: 24, baseMoveSpd: 4, baseAspd: 0.06, baseCrit: 0.05, setId: 'frost_ice', effectType: 'roomShield', effectBase: 1, assetPath: '/assets/items/gear_hat_frost.webp' },
  { templateId: 'hat-mecha-cyber', name: '메카 사이버 헬멧', slot: 'hat', baseAtk: 9, baseHp: 22, baseMoveSpd: 6, baseAspd: 0.08, baseCrit: 0.05, setId: 'mecha_cyber', effectType: 'critChance', effectBase: 0.06, assetPath: '/assets/items/gear_hat_mecha.webp' },
  // 펫 시너지 모자 6종
  { templateId: 'hat-corgi-cap', name: '코기 황금 캡모자', slot: 'hat', baseAtk: 7, baseHp: 18, baseMoveSpd: 5, baseAspd: 0.06, baseCrit: 0.03, synergyPetId: 'corgi', synergyEffectType: 'aspdPct', synergyValue: 0.18, synergyDesc: '코기 착용 시 공격속도 +18%', assetPath: '/assets/items/gear_hat_knight.webp' },
  { templateId: 'hat-cat-ear', name: '치즈냥 번개 머리띠', slot: 'hat', baseAtk: 8, baseHp: 15, baseMoveSpd: 6, baseAspd: 0.07, baseCrit: 0.06, synergyPetId: 'cat', synergyEffectType: 'critPct', synergyValue: 0.16, synergyDesc: '치즈냥 착용 시 치명타 확률 +16%', assetPath: '/assets/items/acc_ribbon.webp' },
  { templateId: 'hat-tyranno-horn', name: '티라노 화염 뿔투구', slot: 'hat', baseAtk: 10, baseHp: 20, baseMoveSpd: 2, baseAspd: 0.04, baseCrit: 0.05, synergyPetId: 'tyranno', synergyEffectType: 'atkPct', synergyValue: 0.25, synergyDesc: '티라노 착용 시 화염 공격력 +25%', assetPath: '/assets/items/gear_hat_dragon.webp' },
  { templateId: 'hat-tricera-crest', name: '트리케라 강철 볏', slot: 'hat', baseAtk: 6, baseHp: 30, baseMoveSpd: 2, baseAspd: 0.03, baseCrit: 0.02, synergyPetId: 'triceratops', synergyEffectType: 'hpPct', synergyValue: 0.28, synergyDesc: '트리케라 착용 시 최대 체력 +28%', assetPath: '/assets/items/gear_hat_mecha.webp' },
  { templateId: 'hat-mochi-ribbon', name: '모찌 쫀득 리본모', slot: 'hat', baseAtk: 7, baseHp: 22, baseMoveSpd: 5, baseAspd: 0.05, baseCrit: 0.04, synergyPetId: 'mochi', synergyEffectType: 'skillChargePct', synergyValue: 0.35, synergyDesc: '모찌 착용 시 스킬 충전 +35%', assetPath: '/assets/items/gear_hat_frost.webp' },
  { templateId: 'hat-cloudy-crown', name: '구름이 바람 왕관', slot: 'hat', baseAtk: 8, baseHp: 18, baseMoveSpd: 8, baseAspd: 0.06, baseCrit: 0.04, synergyPetId: 'cloudy', synergyEffectType: 'moveSpdBonus', synergyValue: 32, synergyDesc: '구름이 착용 시 이동속도 +32', assetPath: '/assets/items/gear_hat_cosmic.webp' },
  { templateId: 'hat-spino-fin', name: '스피노 아쿠아 볏투구', slot: 'hat', baseAtk: 9, baseHp: 22, baseMoveSpd: 5, baseAspd: 0.07, baseCrit: 0.05, synergyPetId: 'spino', synergyEffectType: 'atkPct', synergyValue: 0.24, synergyDesc: '스피노 착용 시 물결 공격력 +24%', assetPath: '/assets/items/gear_hat_frost.webp' },

  // ==================== 망토 (Cape, 14종: 8종 세트 + 6종 펫 시너지) ====================
  { templateId: 'cape-star-knight', name: '별빛 기사의 망토', slot: 'cape', baseAtk: 5, baseHp: 28, baseMoveSpd: 8, baseAspd: 0.04, baseCrit: 0.02, setId: 'star_knight', effectType: 'roomShield', effectBase: 1, assetPath: '/assets/items/acc_cape_hero.webp' },
  { templateId: 'cape-flame-hero', name: '불꽃 용사의 불망토', slot: 'cape', baseAtk: 8, baseHp: 24, baseMoveSpd: 7, baseAspd: 0.05, baseCrit: 0.04, setId: 'flame_hero', assetPath: '/assets/items/acc_cape_hero.webp' },
  { templateId: 'cape-cosmos-explorer', name: '우주 탐험 제트망토', slot: 'cape', baseAtk: 6, baseHp: 26, baseMoveSpd: 11, baseAspd: 0.06, baseCrit: 0.03, setId: 'cosmos_explorer', assetPath: '/assets/items/gear_cape_galaxy.webp' },
  { templateId: 'cape-aegis-guard', name: '초원 수호 나뭇잎망토', slot: 'cape', baseAtk: 4, baseHp: 38, baseMoveSpd: 5, baseAspd: 0.02, baseCrit: 0.01, setId: 'aegis_guard', effectType: 'roomShield', effectBase: 1, assetPath: '/assets/items/gear_cape_forest.webp' },
  { templateId: 'cape-thunder-dash', name: '번개 질주 바람망토', slot: 'cape', baseAtk: 6, baseHp: 20, baseMoveSpd: 14, baseAspd: 0.07, baseCrit: 0.03, setId: 'thunder_dash', assetPath: '/assets/items/gear_cape_lightning.webp' },
  { templateId: 'cape-venom-hunter', name: '맹독 사냥꾼 외투', slot: 'cape', baseAtk: 7, baseHp: 24, baseMoveSpd: 9, baseAspd: 0.05, baseCrit: 0.04, setId: 'venom_hunter', assetPath: '/assets/items/gear_cape_venom.webp' },
  { templateId: 'cape-frost-ice', name: '서리 얼음 결정망토', slot: 'cape', baseAtk: 6, baseHp: 30, baseMoveSpd: 8, baseAspd: 0.05, baseCrit: 0.03, setId: 'frost_ice', assetPath: '/assets/items/gear_cape_frost.webp' },
  { templateId: 'cape-mecha-cyber', name: '메카 사이버 윙팩', slot: 'cape', baseAtk: 7, baseHp: 26, baseMoveSpd: 12, baseAspd: 0.07, baseCrit: 0.04, setId: 'mecha_cyber', assetPath: '/assets/items/gear_cape_mecha.webp' },
  // 펫 시너지 망토 6종
  { templateId: 'cape-corgi-hero', name: '코기 별빛 히어로망토', slot: 'cape', baseAtk: 6, baseHp: 24, baseMoveSpd: 10, baseAspd: 0.05, baseCrit: 0.03, synergyPetId: 'corgi', synergyEffectType: 'atkPct', synergyValue: 0.2, synergyDesc: '코기 착용 시 공격력 +20%', assetPath: '/assets/items/acc_cape_hero.webp' },
  { templateId: 'cape-cat-shadow', name: '치즈냥 그림자 망토', slot: 'cape', baseAtk: 7, baseHp: 20, baseMoveSpd: 12, baseAspd: 0.06, baseCrit: 0.04, synergyPetId: 'cat', synergyEffectType: 'moveSpdBonus', synergyValue: 28, synergyDesc: '치즈냥 착용 시 이동속도 +28', assetPath: '/assets/items/gear_cape_lightning.webp' },
  { templateId: 'cape-tyranno-scale', name: '티라노 용비늘 망토', slot: 'cape', baseAtk: 7, baseHp: 30, baseMoveSpd: 6, baseAspd: 0.04, baseCrit: 0.03, synergyPetId: 'tyranno', synergyEffectType: 'hpPct', synergyValue: 0.22, synergyDesc: '티라노 착용 시 최대 체력 +22%', assetPath: '/assets/items/gear_cape_venom.webp' },
  { templateId: 'cape-tricera-fort', name: '트리케라 요새 망토', slot: 'cape', baseAtk: 4, baseHp: 36, baseMoveSpd: 6, baseAspd: 0.03, baseCrit: 0.01, synergyPetId: 'triceratops', synergyEffectType: 'atkPct', synergyValue: 0.18, synergyDesc: '트리케라 착용 시 반격 공격력 +18%', assetPath: '/assets/items/gear_cape_forest.webp' },
  { templateId: 'cape-mochi-berry', name: '모찌 딸기크림 망토', slot: 'cape', baseAtk: 5, baseHp: 28, baseMoveSpd: 9, baseAspd: 0.05, baseCrit: 0.02, synergyPetId: 'mochi', synergyEffectType: 'hpPct', synergyValue: 0.25, synergyDesc: '모찌 착용 시 최대 체력 +25%', assetPath: '/assets/items/gear_cape_frost.webp' },
  { templateId: 'cape-cloudy-sky', name: '구름이 하늘날개 망토', slot: 'cape', baseAtk: 6, baseHp: 24, baseMoveSpd: 12, baseAspd: 0.06, baseCrit: 0.03, synergyPetId: 'cloudy', synergyEffectType: 'aspdPct', synergyValue: 0.2, synergyDesc: '구름이 착용 시 공격속도 +20%', assetPath: '/assets/items/gear_cape_galaxy.webp' },
  { templateId: 'cape-spino-wave', name: '스피노 해일 비늘망토', slot: 'cape', baseAtk: 7, baseHp: 28, baseMoveSpd: 9, baseAspd: 0.06, baseCrit: 0.03, synergyPetId: 'spino', synergyEffectType: 'skillChargePct', synergyValue: 0.32, synergyDesc: '스피노 착용 시 해일 충전 +32%', assetPath: '/assets/items/gear_cape_frost.webp' },

  // ==================== 부적 (Charm, 14종: 8종 세트 + 6종 펫 시너지) ====================
  { templateId: 'charm-star-knight', name: '별빛 기사의 문장', slot: 'charm', baseAtk: 7, baseHp: 18, baseMoveSpd: 5, baseAspd: 0.07, baseCrit: 0.04, setId: 'star_knight', effectType: 'skillChargeBonus', effectBase: 0.2, assetPath: '/assets/items/gear_charm_shield.webp' },
  { templateId: 'charm-flame-hero', name: '불꽃 용사의 불씨', slot: 'charm', baseAtk: 9, baseHp: 16, baseMoveSpd: 4, baseAspd: 0.07, baseCrit: 0.06, setId: 'flame_hero', assetPath: '/assets/items/gear_charm_cosmic.webp' },
  { templateId: 'charm-cosmos-explorer', name: '우주 탐험 나침반', slot: 'charm', baseAtk: 7, baseHp: 18, baseMoveSpd: 6, baseAspd: 0.08, baseCrit: 0.05, setId: 'cosmos_explorer', effectType: 'skillChargeBonus', effectBase: 0.25, assetPath: '/assets/items/gear_charm_cosmic.webp' },
  { templateId: 'charm-aegis-guard', name: '초원 수호 네잎부적', slot: 'charm', baseAtk: 5, baseHp: 28, baseMoveSpd: 4, baseAspd: 0.05, baseCrit: 0.02, setId: 'aegis_guard', effectType: 'healOnKill', effectBase: 4, assetPath: '/assets/items/gear_charm_clover.webp' },
  { templateId: 'charm-thunder-dash', name: '번개 질주 배터리', slot: 'charm', baseAtk: 6, baseHp: 14, baseMoveSpd: 8, baseAspd: 0.1, baseCrit: 0.04, setId: 'thunder_dash', effectType: 'skillChargeBonus', effectBase: 0.22, assetPath: '/assets/items/gear_charm_shield.webp' },
  { templateId: 'charm-venom-hunter', name: '맹독 사냥꾼 독병', slot: 'charm', baseAtk: 8, baseHp: 16, baseMoveSpd: 5, baseAspd: 0.08, baseCrit: 0.05, setId: 'venom_hunter', effectType: 'healOnKill', effectBase: 3, assetPath: '/assets/items/gear_charm_venom.webp' },
  { templateId: 'charm-frost-ice', name: '서리 얼음 눈꽃보석', slot: 'charm', baseAtk: 7, baseHp: 22, baseMoveSpd: 5, baseAspd: 0.07, baseCrit: 0.04, setId: 'frost_ice', effectType: 'healOnKill', effectBase: 4, assetPath: '/assets/items/gear_charm_frost.webp' },
  { templateId: 'charm-mecha-cyber', name: '메카 사이버 코어칩', slot: 'charm', baseAtk: 8, baseHp: 20, baseMoveSpd: 6, baseAspd: 0.09, baseCrit: 0.05, setId: 'mecha_cyber', effectType: 'skillChargeBonus', effectBase: 0.24, assetPath: '/assets/items/gear_charm_mecha.webp' },
  // 펫 시너지 부적 6종
  { templateId: 'charm-corgi-bone', name: '코기 황금 뼈다귀 부적', slot: 'charm', baseAtk: 7, baseHp: 18, baseMoveSpd: 5, baseAspd: 0.08, baseCrit: 0.04, synergyPetId: 'corgi', synergyEffectType: 'skillChargePct', synergyValue: 0.3, synergyDesc: '코기 착용 시 스킬 충전 +30%', assetPath: '/assets/items/gear_charm_shield.webp' },
  { templateId: 'charm-cat-bell', name: '치즈냥 은방울 부적', slot: 'charm', baseAtk: 8, baseHp: 15, baseMoveSpd: 6, baseAspd: 0.09, baseCrit: 0.05, synergyPetId: 'cat', synergyEffectType: 'aspdPct', synergyValue: 0.2, synergyDesc: '치즈냥 착용 시 공격속도 +20%', assetPath: '/assets/items/gear_charm_clover.webp' },
  { templateId: 'charm-tyranno-tooth', name: '티라노 불꽃 이빨 부적', slot: 'charm', baseAtk: 9, baseHp: 18, baseMoveSpd: 4, baseAspd: 0.06, baseCrit: 0.06, synergyPetId: 'tyranno', synergyEffectType: 'critPct', synergyValue: 0.18, synergyDesc: '티라노 착용 시 치명타 확률 +18%', assetPath: '/assets/items/gear_charm_venom.webp' },
  { templateId: 'charm-tricera-amber', name: '트리케라 호박 보석', slot: 'charm', baseAtk: 6, baseHp: 26, baseMoveSpd: 4, baseAspd: 0.06, baseCrit: 0.03, synergyPetId: 'triceratops', synergyEffectType: 'skillChargePct', synergyValue: 0.32, synergyDesc: '트리케라 착용 시 스킬 충전 +32%', assetPath: '/assets/items/gear_charm_mecha.webp' },
  { templateId: 'charm-mochi-star', name: '모찌 별사탕 부적', slot: 'charm', baseAtk: 7, baseHp: 20, baseMoveSpd: 6, baseAspd: 0.08, baseCrit: 0.04, synergyPetId: 'mochi', synergyEffectType: 'atkPct', synergyValue: 0.22, synergyDesc: '모찌 착용 시 공격력 +22%', assetPath: '/assets/items/gear_charm_frost.webp' },
  { templateId: 'charm-cloudy-rainbow', name: '구름이 무지개 방울', slot: 'charm', baseAtk: 7, baseHp: 18, baseMoveSpd: 7, baseAspd: 0.08, baseCrit: 0.05, synergyPetId: 'cloudy', synergyEffectType: 'critPct', synergyValue: 0.16, synergyDesc: '구름이 착용 시 치명타 확률 +16%', assetPath: '/assets/items/gear_charm_cosmic.webp' },
  { templateId: 'charm-spino-pearl', name: '스피노 심해 진주부적', slot: 'charm', baseAtk: 8, baseHp: 22, baseMoveSpd: 6, baseAspd: 0.08, baseCrit: 0.05, synergyPetId: 'spino', synergyEffectType: 'aspdPct', synergyValue: 0.22, synergyDesc: '스피노 착용 시 공격속도 +22%', assetPath: '/assets/items/gear_charm_frost.webp' },
];

export const GEAR_TEMPLATE_MAP: Record<string, GearBaseTemplate> = Object.fromEntries(
  GEAR_BASE_TEMPLATES.map((t) => [t.templateId, t]),
);

/** 장비 인스턴스로 원본 템플릿 조회 (구버전 장비 이름 매칭 폴백 포함) */
export function findGearTemplate(gear: CombatEquipment): GearBaseTemplate | undefined {
  if (gear.templateId && GEAR_TEMPLATE_MAP[gear.templateId]) {
    return GEAR_TEMPLATE_MAP[gear.templateId];
  }
  return GEAR_BASE_TEMPLATES.find((t) => t.name === gear.name && t.slot === gear.slot);
}

/** 구버전 세이브 장비도 100% 실제 존재하는 WebP 아이콘으로 자동 매핑 (.png 구경로 자동 보정 포함) */
export function getGearIconUrl(gear: CombatEquipment): string {
  const tpl = findGearTemplate(gear);
  if (tpl?.assetPath) return tpl.assetPath;
  if (gear.assetPath && !gear.assetPath.includes('gear-')) {
    return gear.assetPath.replace(
      /^(\/assets\/(?:rooms|furniture|items|monsters|pets)\/.+)\.png$/i,
      '$1.webp',
    );
  }
  if (gear.slot === 'hat') return '/assets/items/gear_hat_knight.webp';
  if (gear.slot === 'cape') return '/assets/items/gear_cape_forest.webp';
  return '/assets/items/gear_charm_clover.webp';
}

/** 5등급별 카드/아이콘 오라·광택 스타일 */
export function getRarityVisualClasses(rarity: EquipmentRarity): {
  cardClass: string;
  iconFrameClass: string;
} {
  switch (rarity) {
    case 'legendary':
      return {
        cardClass:
          'bg-gradient-to-r from-[#FEF3C7] via-[#FCE7F3] to-[#EDE9FE] shadow-[0_0_16px_rgba(245,158,11,0.55)] ring-2 ring-[#F59E0B]/70',
        iconFrameClass:
          'bg-gradient-to-br from-[#FEF08A] via-[#FDE68A] to-[#FBCFE8] border-[#D97706] shadow-[0_0_12px_rgba(245,158,11,0.75)]',
      };
    case 'epic':
      return {
        cardClass:
          'bg-gradient-to-r from-[#F3E8FF] to-[#EDE9FE] shadow-[0_0_12px_rgba(139,92,246,0.38)]',
        iconFrameClass:
          'bg-gradient-to-br from-[#EDE9FE] to-[#DDD6FE] border-[#7C3AED] shadow-[0_0_9px_rgba(139,92,246,0.55)]',
      };
    case 'rare':
      return {
        cardClass:
          'bg-gradient-to-r from-[#EFF6FF] to-[#DBEAFE] shadow-[0_0_8px_rgba(59,130,246,0.28)]',
        iconFrameClass:
          'bg-gradient-to-br from-[#E0F2FE] to-[#BFDBFE] border-[#2563EB] shadow-[0_0_7px_rgba(59,130,246,0.45)]',
      };
    case 'uncommon':
      return {
        cardClass:
          'bg-gradient-to-r from-[#F0FDF4] to-[#DCFCE7] shadow-[0_0_6px_rgba(34,197,94,0.22)]',
        iconFrameClass:
          'bg-[#DCFCE7] border-[#16A34A] shadow-[0_0_5px_rgba(34,197,94,0.35)]',
      };
    default:
      return {
        cardClass: 'bg-[#F9FAFB]',
        iconFrameClass: 'bg-white border-[#9CA3AF]',
      };
  }
}

/**
 * 스테이지 및 보스 여부에 따른 5등급 장비 획득 확률 계산 (합계 항상 1.000000 보장)
 * - Stage 1~10 일반 상자: 일반 58%, 고급 28%, 희귀 10%, 영웅 3.2%, 전설 0.8%
 * - Stage 50+ 일반 상자: 일반 36%, 고급 28%, 희귀 21%, 영웅 11.5%, 전설 3.5%
 * - Stage 11~49: 선형 보간
 * - 보스 보상: 일반 확률에서 6%p를 희귀(+3%p)·영웅(+2%p)·전설(+1%p)로 이전해 확실한 보스 우대
 */
export function getEquipmentRarityRates(
  stageLevel: number,
  isBossDrop = false,
): Record<EquipmentRarity, number> {
  const safeStage = Math.max(1, Math.floor(stageLevel) || 1);
  const t = Math.max(0, Math.min(1, (safeStage - 10) / 40));

  const uncommon = 0.28;
  const baseRare = 0.1 + t * (0.21 - 0.1);
  const baseEpic = 0.032 + t * (0.115 - 0.032);
  const baseLegendary = 0.008 + t * (0.035 - 0.008);

  const rare = baseRare + (isBossDrop ? 0.03 : 0);
  const epic = baseEpic + (isBossDrop ? 0.02 : 0);
  const legendary = baseLegendary + (isBossDrop ? 0.01 : 0);
  const common = Math.max(0, Number((1 - (uncommon + rare + epic + legendary)).toFixed(6)));

  return {
    common,
    uncommon,
    rare: Number(rare.toFixed(6)),
    epic: Number(epic.toFixed(6)),
    legendary: Number(legendary.toFixed(6)),
  };
}

/**
 * 5등급 희귀도 추첨 (Stage 1~10 / 11~49 보간 / 50+ 및 보스 차별화)
 */
export function rollEquipmentRarity(
  stageLevel: number,
  isBossDrop = false,
): EquipmentRarity {
  const rates = getEquipmentRarityRates(stageLevel, isBossDrop);
  const roll = Math.random();
  if (roll < rates.legendary) return 'legendary';
  if (roll < rates.legendary + rates.epic) return 'epic';
  if (roll < rates.legendary + rates.epic + rates.rare) return 'rare';
  if (roll < rates.legendary + rates.epic + rates.rare + rates.uncommon) return 'uncommon';
  return 'common';
}

/**
 * 스테이지 번호 및 보스 여부에 따른 5등급 랜덤 전투 장비 생성
 * - 세트 장비는 드랍 시 lockedSetPassiveId: null (미감정) 상태로 생성
 */
export function rollRandomGear(
  stageLevel: number,
  isBossDrop = false,
): CombatEquipment {
  const safeStage = Math.max(1, Math.floor(stageLevel) || 1);
  const rarity = rollEquipmentRarity(safeStage, isBossDrop);
  const rm = RARITY_META[rarity];

  // 보스 드랍일수록 세트 장비 출현 확률 살짝 높임
  const setPool = GEAR_BASE_TEMPLATES.filter((t) => !!t.setId);
  const nonSetPool = GEAR_BASE_TEMPLATES.filter((t) => !t.setId);
  const useSet = Math.random() < (isBossDrop ? 0.58 : 0.44);
  const pool = useSet ? setPool : nonSetPool;
  const tpl = pool[Math.floor(Math.random() * pool.length)];

  // 드랍 스테이지 비례 스탯 스케일링 (선형 + 완만한 제곱근 성장)
  const stageScale = 1 + (safeStage - 1) * 0.14 + Math.sqrt(safeStage - 1) * 0.18;
  const mult = rm.statMult * stageScale;

  const attackBonus = Math.max(1, Math.round(tpl.baseAtk * mult));
  const hpBonus = Math.max(4, Math.round(tpl.baseHp * mult));
  const moveSpeedBonus = Math.min(48, Math.round(tpl.baseMoveSpd * rm.statMult));
  const attackSpeedBonus = Number(
    Math.min(0.6, tpl.baseAspd * rm.statMult).toFixed(2),
  );
  const critChanceBonus = Number(
    Math.min(0.35, tpl.baseCrit * rm.statMult).toFixed(2),
  );

  let specialEffect: string | undefined;
  if (rarity !== 'common' && tpl.effectType && tpl.effectBase) {
    if (tpl.effectType === 'critChance') {
      specialEffect = `치명타 확률 +${Math.round(tpl.effectBase * rm.statMult * 100)}%`;
    } else if (tpl.effectType === 'roomShield') {
      const sh = Math.min(4, Math.max(1, Math.round(tpl.effectBase * (rm.order >= 4 ? 2 : 1))));
      specialEffect = `방 시작 시 보호막 ${sh}회`;
    } else if (tpl.effectType === 'skillChargeBonus') {
      specialEffect = `스킬 충전 속도 +${Math.round(tpl.effectBase * rm.statMult * 100)}%`;
    } else if (tpl.effectType === 'healOnKill') {
      specialEffect = `적 처치 시 체력 +${Math.round(tpl.effectBase * rm.statMult)} 회복`;
    }
  }

  return {
    id: `gear-${tpl.templateId}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    templateId: tpl.templateId,
    name: tpl.name,
    slot: tpl.slot,
    rarity,
    dropStage: safeStage,
    attackBonus,
    hpBonus,
    moveSpeedBonus,
    attackSpeedBonus,
    critChanceBonus,
    specialEffect,
    synergyPetId: tpl.synergyPetId,
    synergyDesc: tpl.synergyDesc,
    setId: tpl.setId,
    lockedSetPassiveId: tpl.setId ? null : undefined,
    assetPath: tpl.assetPath,
    acquiredAt: new Date().toISOString().slice(0, 10),
  };
}

/**
 * 별빛 도전의 탑 A안 전용 5등급 확률 보정표 (이번 판 최고 돌파 보스 층 기준)
 * - 5~10층: 일반 48% / 고급 28% / 희귀 16% / 영웅 6% / 전설 2%
 * - 15~25층: 일반 40% / 고급 28% / 희귀 20% / 영웅 9% / 전설 3%
 * - 30~45층: 일반 32% / 고급 27% / 희귀 24% / 영웅 12% / 전설 5%
 * - 50~70층: 일반 23% / 고급 26% / 희귀 27% / 영웅 16% / 전설 8%
 * - 75~95층: 일반 14% / 고급 23% / 희귀 29% / 영웅 22% / 전설 12%
 * - 100층 완주: 일반 5% / 고급 19% / 희귀 32% / 영웅 28% / 전설 16%
 */
export function getTowerEquipmentRarityRates(
  highestBossFloor: number,
): Record<EquipmentRarity, number> {
  if (highestBossFloor >= 100) {
    return { common: 0.05, uncommon: 0.19, rare: 0.32, epic: 0.28, legendary: 0.16 };
  }
  if (highestBossFloor >= 75) {
    return { common: 0.14, uncommon: 0.23, rare: 0.29, epic: 0.22, legendary: 0.12 };
  }
  if (highestBossFloor >= 50) {
    return { common: 0.23, uncommon: 0.26, rare: 0.27, epic: 0.16, legendary: 0.08 };
  }
  if (highestBossFloor >= 30) {
    return { common: 0.32, uncommon: 0.27, rare: 0.24, epic: 0.12, legendary: 0.05 };
  }
  if (highestBossFloor >= 15) {
    return { common: 0.4, uncommon: 0.28, rare: 0.2, epic: 0.09, legendary: 0.03 };
  }
  return { common: 0.48, uncommon: 0.28, rare: 0.16, epic: 0.06, legendary: 0.02 };
}

/**
 * 별빛 도전의 탑 최종 정산 장비 1개 생성 (A안: 최고 돌파 보스 층 stageScale + 타워 5등급 보정)
 */
export function rollTowerRewardGear(highestBossFloor: number): CombatEquipment {
  const safeFloor = Math.max(5, Math.min(100, Math.floor(highestBossFloor)));
  const rates = getTowerEquipmentRarityRates(safeFloor);
  const roll = Math.random();
  let rarity: EquipmentRarity = 'common';
  if (roll < rates.legendary) rarity = 'legendary';
  else if (roll < rates.legendary + rates.epic) rarity = 'epic';
  else if (roll < rates.legendary + rates.epic + rates.rare) rarity = 'rare';
  else if (roll < rates.legendary + rates.epic + rates.rare + rates.uncommon) rarity = 'uncommon';

  const rm = RARITY_META[rarity];
  const setPool = GEAR_BASE_TEMPLATES.filter((t) => !!t.setId);
  const nonSetPool = GEAR_BASE_TEMPLATES.filter((t) => !t.setId);
  const pool = Math.random() < 0.58 ? setPool : nonSetPool;
  const tpl = pool[Math.floor(Math.random() * pool.length)];

  const stageScale = 1 + (safeFloor - 1) * 0.14 + Math.sqrt(safeFloor - 1) * 0.18;
  const mult = rm.statMult * stageScale;

  const attackBonus = Math.max(1, Math.round(tpl.baseAtk * mult));
  const hpBonus = Math.max(4, Math.round(tpl.baseHp * mult));
  const moveSpeedBonus = Math.min(48, Math.round(tpl.baseMoveSpd * rm.statMult));
  const attackSpeedBonus = Number(Math.min(0.6, tpl.baseAspd * rm.statMult).toFixed(2));
  const critChanceBonus = Number(Math.min(0.35, tpl.baseCrit * rm.statMult).toFixed(2));

  let specialEffect: string | undefined;
  if (rarity !== 'common' && tpl.effectType && tpl.effectBase) {
    if (tpl.effectType === 'critChance') {
      specialEffect = `치명타 확률 +${Math.round(tpl.effectBase * rm.statMult * 100)}%`;
    } else if (tpl.effectType === 'roomShield') {
      const sh = Math.min(4, Math.max(1, Math.round(tpl.effectBase * (rm.order >= 4 ? 2 : 1))));
      specialEffect = `방 시작 시 보호막 ${sh}회`;
    } else if (tpl.effectType === 'skillChargeBonus') {
      specialEffect = `스킬 충전 속도 +${Math.round(tpl.effectBase * rm.statMult * 100)}%`;
    } else if (tpl.effectType === 'healOnKill') {
      specialEffect = `적 처치 시 체력 +${Math.round(tpl.effectBase * rm.statMult)} 회복`;
    }
  }

  return {
    id: `tower-gear-${tpl.templateId}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    templateId: tpl.templateId,
    name: tpl.name,
    slot: tpl.slot,
    rarity,
    dropStage: safeFloor,
    attackBonus,
    hpBonus,
    moveSpeedBonus,
    attackSpeedBonus,
    critChanceBonus,
    specialEffect,
    synergyPetId: tpl.synergyPetId,
    synergyDesc: tpl.synergyDesc,
    setId: tpl.setId,
    lockedSetPassiveId: tpl.setId ? null : undefined,
    assetPath: tpl.assetPath,
    acquiredAt: new Date().toISOString().slice(0, 10),
  };
}

/** 현재 장착된 3부위(모자·망토·부적)로 활성화된 세트 ID 및 고정 패시브 판별 (기존 3세트 호환) */
export function resolveActiveSetBonus(
  hat: CombatEquipment | null,
  cape: CombatEquipment | null,
  charm: CombatEquipment | null,
): {
  setId: string | null;
  setMeta: GearSetMeta | null;
  passiveId: SetPassiveId | null;
  passiveMeta: SetPassiveMeta | null;
} {
  if (
    hat?.setId &&
    cape?.setId &&
    charm?.setId &&
    hat.setId === cape.setId &&
    cape.setId === charm.setId &&
    GEAR_SETS[hat.setId]
  ) {
    const pid = (hat.lockedSetPassiveId ||
      cape.lockedSetPassiveId ||
      charm.lockedSetPassiveId ||
      null) as SetPassiveId | null;
    return {
      setId: hat.setId,
      setMeta: GEAR_SETS[hat.setId] ?? null,
      passiveId: pid,
      passiveMeta: pid ? SET_PASSIVE_MAP[pid] ?? null : null,
    };
  }
  return { setId: null, setMeta: null, passiveId: null, passiveMeta: null };
}

export interface EquippedSetStatus {
  tier: 0 | 2 | 3;
  pieceCount: number;
  setId: string | null;
  setMeta: GearSetMeta | null;
  visual: GearSetVisualTheme | null;
  twoSetBonus: TwoSetStatBonus | null;
  passiveId: SetPassiveId | null;
  passiveMeta: SetPassiveMeta | null;
}

/**
 * V7 Phase 2: 2세트·3세트 통합 판정 헬퍼
 * - 동일 활성 setId를 2부위 장착 시 tier=2 (2세트 보너스 + 링 오라)
 * - 3부위 모두 장착 시 tier=3 (2세트 보너스 + 3세트 영구 각인 패시브 + 풀세트 시각 이펙트)
 */
export function resolveEquippedSetStatus(
  hat: CombatEquipment | null,
  cape: CombatEquipment | null,
  charm: CombatEquipment | null,
): EquippedSetStatus {
  const counts: Record<string, number> = {};
  for (const gear of [hat, cape, charm]) {
    if (gear?.setId && GEAR_SETS[gear.setId]) {
      counts[gear.setId] = (counts[gear.setId] ?? 0) + 1;
    }
  }

  let matchedSetId: string | null = null;
  let maxCount = 0;
  for (const [sid, cnt] of Object.entries(counts)) {
    if (cnt >= 2 && cnt > maxCount) {
      matchedSetId = sid;
      maxCount = cnt;
    }
  }

  if (!matchedSetId) {
    return {
      tier: 0,
      pieceCount: 0,
      setId: null,
      setMeta: null,
      visual: null,
      twoSetBonus: null,
      passiveId: null,
      passiveMeta: null,
    };
  }

  const visual = getGearSetVisual(matchedSetId) ?? GEAR_SET_VISUALS.star_knight;
  const setMeta = GEAR_SETS[matchedSetId] ?? null;
  if (maxCount >= 3) {
    const full = resolveActiveSetBonus(hat, cape, charm);
    return {
      tier: 3,
      pieceCount: 3,
      setId: matchedSetId,
      setMeta,
      visual,
      twoSetBonus: visual.twoSetBonus,
      passiveId: full.passiveId,
      passiveMeta: full.passiveMeta,
    };
  }

  return {
    tier: 2,
    pieceCount: 2,
    setId: matchedSetId,
    setMeta,
    visual,
    twoSetBonus: visual.twoSetBonus,
    passiveId: null,
    passiveMeta: null,
  };
}

/** 개별 장비 최대 강화 단계 */
export const MAX_GEAR_ENHANCE_LEVEL = 20;

const GEAR_ENHANCE_RARITY_FACTOR: Record<EquipmentRarity, number> = {
  common: 1.0,
  uncommon: 1.25,
  rare: 1.5,
  epic: 1.85,
  legendary: 2.2,
};

/** 개별 장비 다음 단계(+1) 강화 비용 (common 0->+1: 20별) */
export function getGearEnhanceCost(gear: Pick<CombatEquipment, 'rarity' | 'enhanceLevel'>): number {
  const lv = Math.max(0, Math.floor(gear.enhanceLevel ?? 0));
  const factor = GEAR_ENHANCE_RARITY_FACTOR[gear.rarity] ?? 1.0;
  return Math.floor((20 + 15 * lv) * factor);
}

/** 개별 장비 1회 강화(+1) 시 능력치 상승량 (공격력·체력) */
export function getGearEnhanceGain(gear: Pick<CombatEquipment, 'rarity'>): {
  atkGain: number;
  hpGain: number;
} {
  const factor = GEAR_ENHANCE_RARITY_FACTOR[gear.rarity] ?? 1.0;
  return {
    atkGain: Math.max(2, Math.round(2 * factor)),
    hpGain: Math.max(6, Math.round(6 * factor)),
  };
}

/** 튜토리얼 환영 선물 기본 장비 고정 식별자 (중복 지급 방지용) */
export const WELCOME_GEAR_ID = 'gear-tutorial-welcome';

/**
 * 튜토리얼 환영 선물용 기본 모험 장비 템플릿 자동 선정
 * - 특수효과 없는 가장 기본적인 템플릿 중 기본 능력치 합이 가장 낮은 1종을 동적 선정한다.
 */
export function getDefaultWelcomeGearTemplate(): GearBaseTemplate {
  const sorted = [...GEAR_BASE_TEMPLATES].sort((a, b) => {
    const aBasic = a.effectType ? 1 : 0;
    const bBasic = b.effectType ? 1 : 0;
    if (aBasic !== bBasic) return aBasic - bBasic;
    const aScore = a.baseAtk * 2 + a.baseHp + a.baseMoveSpd;
    const bScore = b.baseAtk * 2 + b.baseHp + b.baseMoveSpd;
    return aScore - bScore;
  });
  return sorted[0] ?? GEAR_BASE_TEMPLATES[0];
}

/** 튜토리얼 환영 선물용 최저 등급(common) 기본 모험 장비 인스턴스 생성 */
export function createDefaultWelcomeGear(): CombatEquipment {
  const tpl = getDefaultWelcomeGearTemplate();
  const rarity: EquipmentRarity = RARITY_ORDER_LIST[0] ?? 'common';
  const rm = RARITY_META[rarity];

  return {
    id: WELCOME_GEAR_ID,
    templateId: tpl.templateId,
    name: tpl.name,
    slot: tpl.slot,
    rarity,
    dropStage: 1,
    attackBonus: Math.max(1, Math.round(tpl.baseAtk * rm.statMult)),
    hpBonus: Math.max(4, Math.round(tpl.baseHp * rm.statMult)),
    moveSpeedBonus: Math.min(48, Math.round(tpl.baseMoveSpd * rm.statMult)),
    attackSpeedBonus: Number(Math.min(0.6, tpl.baseAspd * rm.statMult).toFixed(2)),
    critChanceBonus: Number(Math.min(0.35, tpl.baseCrit * rm.statMult).toFixed(2)),
    synergyPetId: tpl.synergyPetId,
    synergyDesc: tpl.synergyDesc,
    setId: tpl.setId,
    lockedSetPassiveId: tpl.setId ? null : undefined,
    assetPath: tpl.assetPath,
    acquiredAt: new Date().toISOString().slice(0, 10),
  };
}
