import {
  findGearTemplate,
  resolveActiveSetBonus,
  resolveEquippedSetStatus,
  rollRandomGear,
  type EquippedSetStatus,
  type SetPassiveId,
} from '../data/gears';
import {
  TOWER_MAX_CARD_PICKS,
  TOWER_MAX_FLOOR,
  TOWER_MAX_SIMULTANEOUS_MOBS,
  getTowerFairness,
  getTowerFloorConfig,
  getTowerInitialPrepCardPicks,
  shouldOfferTowerCardOnFloorClear,
  type TowerFloorConfig,
} from '../data/tower';
import {
  getTowerBossImageUrl,
  type TowerBossMeta,
  type TowerBossPatternId,
} from '../data/towerBosses';
import type { SetParticleKind } from '../data/gearSetVisuals';
import {
  ADULT_COMBAT_STAT_BONUS,
  getPetImageUrl,
  getPetLevelCombatBonus,
  getPetSpeciesById,
} from '../data/pets';
import {
  STAGE_THEMES,
  getStageConfig,
  type EnemyPatternType,
  type StageConfig,
  type StageThemeVisual,
} from '../data/stages';
import type { CombatEquipment } from '../types/game';
import {
  playBossClearFanfare,
  playDashSound,
  playHitSound,
  playLootSound,
  playShootSound,
  playSkillSound,
} from '../utils/sound';
import {
  SYNERGY_TIER_META,
  rollSynergyChoices,
  type AdventureEngineConfig,
  type BattleMode,
  type SynergyCardOffer,
  type SynergyId,
} from './types';
import {
  CraftPixPropsLayer,
  createAdventureThemeRenderer,
  type AdventureThemeRenderer,
} from './themes';

interface SpriteStampPair {
  outline: HTMLCanvasElement;
  flash: HTMLCanvasElement;
}

/** 전투 파티클 상한 (다수 몬스터 동시 처치 시 모바일 프레임 드랍 방지) */
const MAX_COMBAT_PARTICLES = 140;
/** 3세트 펫 이동 잔상 파티클 상한 (모바일 60fps 보호) */
const MAX_SET_TRAIL_PARTICLES = 18;

/** 장비 등급별 보물상자 빛기둥 색상 (RARITY_META와 시각 통일) */
const LOOT_RARITY_BEAM: Record<
  CombatEquipment['rarity'],
  { beam: string; glow: string; ring: string }
> = {
  common: {
    beam: 'rgba(226, 232, 240, 0.42)',
    glow: 'rgba(255, 255, 255, 0.25)',
    ring: 'rgba(203, 213, 225, 0.8)',
  },
  uncommon: {
    beam: 'rgba(74, 222, 128, 0.5)',
    glow: 'rgba(134, 239, 172, 0.28)',
    ring: 'rgba(34, 197, 94, 0.85)',
  },
  rare: {
    beam: 'rgba(56, 189, 248, 0.54)',
    glow: 'rgba(125, 211, 252, 0.3)',
    ring: 'rgba(14, 165, 233, 0.88)',
  },
  epic: {
    beam: 'rgba(192, 132, 252, 0.58)',
    glow: 'rgba(216, 180, 254, 0.34)',
    ring: 'rgba(168, 85, 247, 0.92)',
  },
  legendary: {
    beam: 'rgba(250, 204, 21, 0.66)',
    glow: 'rgba(254, 240, 138, 0.38)',
    ring: 'rgba(245, 158, 11, 0.95)',
  },
};

// 뷰포트(캔버스 논리 해상도) — 모바일 세로 비율 유지
const VIEW_W = 400;
const VIEW_H = 520;
// 카메라 줌 아웃 배율 (0.68: 넓은 전투 시야 확보, HUD/미니맵은 1.0 유지)
const CAMERA_ZOOM = 0.68;
const VISIBLE_W = VIEW_W / CAMERA_ZOOM;
const VISIBLE_H = VIEW_H / CAMERA_ZOOM;

// 20배+ 대형 전투 월드 (기존 400x520 대비 면적 25배)
const WORLD_W = 2000;
const WORLD_H = 2600;
const ARENA = { left: 72, right: WORLD_W - 72, top: 96, bottom: WORLD_H - 72 };
const DOOR = { x: WORLD_W / 2 - 58, y: 20, w: 116, h: 76 };
const INK = '#3D2314';

interface NextRoomPortal {
  x: number;
  y: number;
  r: number;
  active: boolean;
  pulse: number;
}

interface Obstacle {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  destructible: boolean;
  hp: number;
  maxHp: number;
  kind: 'crate' | 'rock' | 'pillar';
}

type MobSpriteKey =
  | 'charger'
  | 'shooter3'
  | 'aoe'
  | 'splitter'
  | 'speedster'
  | 'missile'
  | 'shielded'
  | 'toxic'
  | 'spawner';

interface Enemy {
  id: number;
  x: number;
  y: number;
  r: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  pattern: EnemyPatternType | 'boss';
  spriteKey: MobSpriteKey | 'boss';
  isBoss: boolean;
  isMini?: boolean;
  phase2: boolean;
  bossPhase: 1 | 2 | 3;
  spiralRemaining: number;
  spiralAngle: number;
  spiralTimer: number;
  wasBossDashing: boolean;
  facingLeft: boolean;
  walkBob: number;
  color: string;
  accentColor: string;
  attackTimer: number;
  slowTimer: number;
  /** 스피노사우루스 '젖음' 디버프 타이머 (지속 중 받는 피해 +15%) */
  wetTimer: number;
  hitFlash: number;
  // 돌진 & 빨간 예고선 (speedster / boss)
  dashVx: number;
  dashVy: number;
  dashTimer: number;
  telegraphTimer: number;
  telegraphAngle: number;
  // 횟수 쉴드 (shielded)
  shieldHits: number;
  maxShieldHits: number;
  shieldFlash: number;
  // 소환 타이머 (spawner / boss)
  spawnTimer: number;
  // 도전의 탑 정예·보스 확장 필드
  isElite?: boolean;
  elitePattern?: TowerBossPatternId;
  towerBossMeta?: TowerBossMeta;
  bossPatternIdx?: number;
  bossShieldTimer?: number;
  bossWhirlTimer?: number;
  bossZigzagLeft?: number;
  bossJumpTarget?: { x: number; y: number } | null;
  bossChainPending?: TowerBossPatternId | null;
  bossPostRecovery?: number;
}

interface LaserBeam {
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  telegraphTimer: number;
  maxTelegraph: number;
  activeTimer: number;
  damage: number;
  hitCooldown: number;
  color: string;
}

interface SetTrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  secondary: string;
  life: number;
  maxLife: number;
  kind: SetParticleKind;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  damage: number;
  fromPlayer: boolean;
  color: string;
  isMissile?: boolean;
  /** 7종 펫 고유 기본 공격 스타일 */
  attackStyle?:
    | 'boomerang'
    | 'claw'
    | 'fireball'
    | 'wave'
    | 'mochi'
    | 'feather'
    | 'aquaSpear';
  returning?: boolean;
  traveled?: number;
  maxRange?: number;
  ricochetLeft?: number;
  slowOnHit?: number;
  wetOnHit?: number;
  splashRadius?: number;
  knockbackPower?: number;
  spinAngle?: number;
  bouncesLeft: number;
  pierce: boolean;
  homing: boolean;
  freeze: boolean;
  lightning: boolean;
  isCrit: boolean;
  hitIds: Set<number>;
  life: number;
  trail: { x: number; y: number }[];
}

interface AoeHazard {
  x: number;
  y: number;
  r: number;
  timer: number;
  maxTimer: number;
  damage: number;
  triggered: boolean;
}

interface ToxicCloud {
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
  damage: number;
  tickTimer: number;
  bubblePhase: number;
  fromPlayer?: boolean;
  /** 스피노사우루스 '해일 쓰나미' 소용돌이 물장판 여부 */
  isWhirlpool?: boolean;
}

interface RoomPickup {
  x: number;
  y: number;
  kind: 'gear' | 'heart';
  isRoomReward: boolean;
  bobTime: number;
  /** 바닥 보물상자의 등급별 빛기둥 표시용 사전 롤링 장비 (확률 로직 불변) */
  previewGear?: CombatEquipment;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  shape?: 'circle' | 'shard' | 'star' | 'heart';
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  stroke: string;
  size: number;
  life: number;
  maxLife: number;
}

interface SkillRingVfx {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  accent: string;
  life: number;
  maxLife: number;
  kind: 'ring' | 'pillars' | 'flame' | 'lightning' | 'wind' | 'starDash' | 'heartWave' | 'tsunami';
  /** 방향성 스킬(스피노 해일 쓰나미 등)의 실제 발사 각도 */
  angle?: number;
}

interface LightningArc {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
}

/**
 * 60fps 순수 TypeScript 탑뷰 액션 전투 엔진 (V5 Phase 3: 20배 카메라 맵 + 특수 적 5종 + 화려한 이펙트)
 * React UI 상태(useGameStore)와 완전히 분리되어 동작한다.
 */
export class AdventureEngine {
  private ctx: CanvasRenderingContext2D;
  private config: AdventureEngineConfig;
  private stageConfig: StageConfig;
  private theme: StageThemeVisual;

  private rafId: number | null = null;
  private lastTime = 0;
  private hudThrottle = 0;
  private running = false;
  private paused = false;
  private ended = false;

  // 카메라 & 부드러운 감속 화면 흔들림 (micro-shake)
  private camX = WORLD_W / 2 - VISIBLE_W / 2;
  private camY = WORLD_H - VISIBLE_H;
  private shakeTime = 0;
  private shakeDuration = 0.12;
  private shakeIntensity = 0;
  private shakeEnabled =
    typeof window === 'undefined' ||
    !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  private muzzleFlashTimer = 0;
  private muzzleX = 0;
  private muzzleY = 0;

  // UI-3: 비충돌 환경 프롭 레이어 & 오프스크린 외곽 컨투어/화이트 플래시 스탬프 캐시
  private propsLayer = new CraftPixPropsLayer();
  private spriteStampCache = new Map<string, SpriteStampPair>();

  // 플레이어 상태
  private px = WORLD_W / 2;
  private py = WORLD_H - 220;
  private playerVx = 0;
  private playerVy = 0;
  private pr = 18;
  private facingAngle = -Math.PI / 2;
  private facingLeft = false;
  private walkBobTime = 0;
  private petImg: HTMLImageElement | null = null;
  private petImgLoaded = false;
  private bossImg: HTMLImageElement | null = null;
  private bossImgLoaded = false;
  private mobImgs: Partial<
    Record<MobSpriteKey, { img: HTMLImageElement; loaded: boolean }>
  > = {};
  private lootChestImg: HTMLImageElement | null = null;
  private lootChestLoaded = false;
  private dashTrails: { x: number; y: number; facingLeft: boolean; life: number }[] = [];

  private hp = 100;
  private maxHp = 100;
  private baseAttack = 16;
  private moveSpeed = 195;
  private attackInterval = 0.48;
  private attackTimer = 0;
  private invulnTimer = 0;
  private shieldCharges = 0;
  private roomShieldPerRoom = 0;
  private critChance = 0.06;
  private critMultiplier = 1.85;
  private skillChargeRate = 1.0;
  private healOnKill = 0;

  // 세트 고정 패시브 & 2/3세트 시각 이펙트 & 이속 초과 대시 버프 상태
  private activeSetPassive: SetPassiveId | null = null;
  private equippedSetStatus: EquippedSetStatus = {
    tier: 0,
    pieceCount: 0,
    setId: null,
    setMeta: null,
    visual: null,
    twoSetBonus: null,
    passiveId: null,
    passiveMeta: null,
  };
  private setTrailParticles: SetTrailParticle[] = [];
  private setTrailSpawnTimer = 0;
  private setAttackCounter = 0;
  private invulnShieldCd = 0;
  private dashBerserkTimer = 0;
  private dashPostAtkBonus = 0;
  private dashPostAtkTimer = 0;
  private shockAuraTimer = 0;
  private inToxicBoost = false;

  // 별빛 도전의 탑 (100층 무한 모드) 전용 상태
  private mode: BattleMode = 'adventure';
  private towerStartFloor = 1;
  private towerFloor = 1;
  private towerHighestClearedFloor = 0;
  private towerHighestBossFloor = 0;
  private towerDefeatedBossIds: string[] = [];
  private towerMonstersKilled = 0;
  private towerCardsOffered = 0;
  private towerPrepCardsLeft = 0;
  private towerInPrepCards = false;
  private towerBossesDefeatedInRun = 0;
  private towerFloorCfg: TowerFloorConfig | null = null;
  private laserBeams: LaserBeam[] = [];

  // 대시 & 스킬
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashMaxCooldown = 1.5;
  private dashDirX = 0;
  private dashDirY = -1;
  private skillCharge = 0;
  private skillFlashTimer = 0;
  private speedBoostTimer = 0;

  // 20종 등급별 시너지 상태
  private synergies: SynergyId[] = [];
  private orbitAngle = 0;
  private orbitCount = 0;
  private multishotCount = 1;
  private bounceCount = 0;
  private homingTurnRate = 5.5;
  private freezeDuration = 1.8;
  private lightningChains = 2;
  private lightningDmgMult = 0.55;
  private explosiveRatio = 0;
  private splitCount = 0;
  private bulletScale = 1.0;
  private knockbackForce = 0;
  private skillAutoChargeRate = 0;
  private allyToxicDuration = 0;
  private droneCount = 0;
  private droneTimer = 0;

  // 방 진행 상태 (1~4)
  private roomIndex = 1;
  private roomCleared = false;
  private waitingForSynergy = false;
  private doorOpen = false;
  private portal: NextRoomPortal | null = null;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private pendingWaveSpawns = 0;
  private waveSpawnTimer = 0;

  // 엔티티
  private nextId = 1;
  private obstacles: Obstacle[] = [];
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private aoeHazards: AoeHazard[] = [];
  private toxicClouds: ToxicCloud[] = [];
  private pickups: RoomPickup[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private skillRings: SkillRingVfx[] = [];
  private lightningArcs: LightningArc[] = [];
  private droppedGears: CombatEquipment[] = [];

  // V6 Phase B 5대 모험 테마 공통 렌더러 & 실제 프레임 계측 상태
  private canvasEl: HTMLCanvasElement;
  private themeRenderer: AdventureThemeRenderer;
  private worldTime = 0;
  private smoothDt = 1 / 60;
  private lastStepDt = 1 / 60;
  private perfFrameDts: number[] = [];
  private perfRenderMs: number[] = [];
  private perfMaxParticles = 0;
  private perfPublishTimer = 0;

  // 입력 (키보드 + 가상 조이스틱)
  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;

  constructor(canvas: HTMLCanvasElement, config: AdventureEngineConfig) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D 컨텍스트를 생성할 수 없습니다.');
    }
    this.ctx = ctx;
    this.canvasEl = canvas;
    this.config = config;
    this.mode = config.mode ?? 'adventure';
    this.towerStartFloor = Math.max(1, Math.min(TOWER_MAX_FLOOR, config.towerStartFloor ?? 1));
    this.towerFloor = this.towerStartFloor;
    this.towerPrepCardsLeft =
      this.mode === 'tower' ? getTowerInitialPrepCardPicks(this.towerStartFloor) : 0;

    this.stageConfig = getStageConfig(config.stageLevel);
    const initialThemeId =
      this.mode === 'tower'
        ? getTowerFloorConfig(this.towerStartFloor).theme
        : this.stageConfig.theme;
    this.theme = STAGE_THEMES[initialThemeId];
    this.themeRenderer = createAdventureThemeRenderer(this.theme.id);

    this.initPlayerStats();
    this.preloadAssets();
    this.themeRenderer.init(this.ctx);

    this.boundKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      this.keys.add(k);
      if (k === ' ') this.triggerDash();
      if (k === 'e' || k === 'q') this.triggerSkill();
    };
    this.boundKeyUp = (e) => {
      this.keys.delete(e.key.toLowerCase());
    };
  }

  private preloadAssets() {
    const petUrl = getPetImageUrl(this.config.speciesId, this.config.petStage);
    const petImg = new Image();
    petImg.onload = () => {
      this.petImgLoaded = true;
    };
    petImg.src = petUrl;
    this.petImg = petImg;

    if (this.stageConfig.boss.imageUrl) {
      const bossImg = new Image();
      bossImg.onload = () => {
        this.bossImgLoaded = true;
      };
      bossImg.src = this.stageConfig.boss.imageUrl;
      this.bossImg = bossImg;
    }

    const mobAssetMap: Record<MobSpriteKey, string> = {
      charger: '/assets/monsters/mob_charger.webp',
      shooter3: '/assets/monsters/mob_shooter.webp',
      aoe: '/assets/monsters/mob_bomber.webp',
      splitter: '/assets/monsters/mob_splitter.webp',
      speedster: '/assets/monsters/mob_speedster.webp',
      missile: '/assets/monsters/mob_missile.webp',
      shielded: '/assets/monsters/mob_shielded.webp',
      toxic: '/assets/monsters/mob_toxic.webp',
      spawner: '/assets/monsters/mob_spawner.webp',
    };
    (Object.keys(mobAssetMap) as MobSpriteKey[]).forEach((key) => {
      const entry = { img: new Image(), loaded: false };
      entry.img.onload = () => {
        entry.loaded = true;
      };
      entry.img.src = mobAssetMap[key];
      this.mobImgs[key] = entry;
    });

    const chestImg = new Image();
    chestImg.onload = () => {
      this.lootChestLoaded = true;
    };
    chestImg.src = '/assets/items/loot_chest.webp';
    this.lootChestImg = chestImg;
  }

  private initPlayerStats() {
    const {
      speciesId,
      statUpgrades,
      petSkillLevel,
      isAdult,
      petLevel,
      equippedHat,
      equippedCape,
      equippedCharm,
    } = this.config;
    const gears = [equippedHat, equippedCape, equippedCharm].filter(
      (g): g is CombatEquipment => g !== null,
    );

    let atk = 18 + statUpgrades.attackPower * 4.5;
    let maxHp = 115 + statUpgrades.maxHp * 22;
    let spd = 200 + Math.min(18, statUpgrades.moveSpeed) * 9;
    let aspdBonus = statUpgrades.attackSpeed * 0.06;

    // 이동속도 초과 레벨(Lv.19~200): 대시 쿨타임 점감 단축 + 대시 후 2초 공격력 점감 보너스로 전환 (무효 구간 0%)
    const moveOverflow = Math.max(0, statUpgrades.moveSpeed - 18);
    this.dashMaxCooldown = Number(
      Math.max(0.65, 1.5 - 0.85 * (moveOverflow / (moveOverflow + 50))).toFixed(3),
    );
    this.dashPostAtkBonus =
      moveOverflow > 0 ? 0.3 * (moveOverflow / (moveOverflow + 90)) : 0;

    // 펫별 스킬 레벨 효율 반영
    this.skillChargeRate += Math.max(0, petSkillLevel - 1) * 0.015;

    let atkPctBonus = 0;
    let hpPctBonus = 0;

    for (const g of gears) {
      atk += g.attackBonus;
      maxHp += g.hpBonus;
      spd += g.moveSpeedBonus;
      aspdBonus += g.attackSpeedBonus;
      if (g.critChanceBonus) this.critChance += g.critChanceBonus;

      const tpl = findGearTemplate(g);
      if (tpl?.effectType === 'critChance' && tpl.effectBase) {
        this.critChance += tpl.effectBase;
      } else if (tpl?.effectType === 'roomShield' && tpl.effectBase) {
        this.roomShieldPerRoom += Math.round(tpl.effectBase);
      } else if (tpl?.effectType === 'skillChargeBonus' && tpl.effectBase) {
        this.skillChargeRate += tpl.effectBase;
      } else if (tpl?.effectType === 'healOnKill' && tpl.effectBase) {
        this.healOnKill += Math.round(tpl.effectBase);
      }

      // 펫 전용 시너지 장비 실시간 발동!
      if (tpl?.synergyPetId && tpl.synergyPetId === speciesId && tpl.synergyValue) {
        switch (tpl.synergyEffectType) {
          case 'aspdPct':
            aspdBonus += tpl.synergyValue;
            break;
          case 'atkPct':
            atkPctBonus += tpl.synergyValue;
            break;
          case 'hpPct':
            hpPctBonus += tpl.synergyValue;
            break;
          case 'critPct':
            this.critChance += tpl.synergyValue;
            break;
          case 'skillChargePct':
            this.skillChargeRate += tpl.synergyValue;
            break;
          case 'moveSpdBonus':
            spd += tpl.synergyValue;
            break;
        }
      }
    }

    // 2세트·3세트 판정 및 2세트 경량 보너스 적용 (기존 3세트 고정 패시브 보존)
    this.equippedSetStatus = resolveEquippedSetStatus(
      equippedHat,
      equippedCape,
      equippedCharm,
    );
    if (this.equippedSetStatus.tier >= 2 && this.equippedSetStatus.visual) {
      const b = this.equippedSetStatus.visual.twoSetBonus;
      if (b.atkPct) atkPctBonus += b.atkPct;
      if (b.hpPct) hpPctBonus += b.hpPct;
      if (b.moveSpdPct) spd *= 1 + b.moveSpdPct;
      if (b.aspdPct) aspdBonus += b.aspdPct;
      if (b.critPct) this.critChance += b.critPct;
      if (b.skillChargePct) this.skillChargeRate += b.skillChargePct;
    }

    // 3부위 세트 고정 패시브 연동
    const activeSet = resolveActiveSetBonus(equippedHat, equippedCape, equippedCharm);
    this.activeSetPassive = activeSet.passiveId;
    if (this.activeSetPassive === 'crit_surge') {
      this.critChance += 0.12;
      this.critMultiplier += 0.25;
    } else if (this.activeSetPassive === 'skill_overdrive') {
      this.skillChargeRate += 0.55;
    } else if (this.activeSetPassive === 'room_barrier') {
      this.roomShieldPerRoom += 2;
    }

    // 공격속도 최소 간격(0.11초) 도달 이후 초과분 → 방안 B 쌍곡선 점감으로 치명타 확률·피해 전환 (폭주 차단)
    const aspdCapBonus = 0.46 / 0.11 - 1; // ≈ 3.1818 (기본 공속 Lv.54 도달 지점)
    const aspdOverflowLv = Math.max(0, (aspdBonus - aspdCapBonus) / 0.06);
    if (aspdOverflowLv > 0) {
      this.critChance += 0.25 * (aspdOverflowLv / (aspdOverflowLv + 120));
      this.critMultiplier += 1.2 * (aspdOverflowLv / (aspdOverflowLv + 180));
    }
    // 치명타 확률 100% 초과 및 치명타 피해 과도한 중첩 방지 상한
    this.critChance = Math.min(0.88, this.critChance);
    this.critMultiplier = Math.min(3.5, this.critMultiplier);

    // 성체 펫 +35% 각성 보너스 + 성체 Lv.9,999 점감 성장 보너스 반영
    const levelBonus = isAdult ? getPetLevelCombatBonus(petLevel) : 0;
    const studyBuffMult = this.config.studyBuffActive ? 1.1 : 1;
    const totalMult = ((isAdult ? 1 + ADULT_COMBAT_STAT_BONUS : 1) + levelBonus) * studyBuffMult;

    this.baseAttack = Math.round(atk * (1 + atkPctBonus) * totalMult);
    this.maxHp = Math.round(maxHp * (1 + hpPctBonus) * totalMult);
    this.hp = this.maxHp;
    this.moveSpeed = Math.min(380, spd * (isAdult ? 1.12 : 1));
    this.attackInterval = Math.max(0.11, 0.46 / (1 + aspdBonus));
  }

  public start() {
    if (this.running) return;
    this.running = true;
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    if (this.mode === 'tower') {
      this.setupTowerFloor(this.towerStartFloor);
      if (this.towerPrepCardsLeft > 0) {
        this.towerInPrepCards = true;
        this.waitingForSynergy = true;
        this.paused = true;
        this.emitHud();
        this.config.onRequestSynergy(rollSynergyChoices(3));
      }
    } else {
      this.setupRoom(1);
    }
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  /** 별빛 도전의 탑 중도 종료 ('기록 저장 후 나가기') — 직전 클리어 최고 층수와 보스·장비 정상 정산 */
  public exitAndSaveTower() {
    if (this.mode !== 'tower' || this.ended) return;
    this.ended = true;
    this.paused = true;
    this.emitHud();
    this.config.onBattleEnd({
      mode: 'tower',
      victory: false,
      exitedEarly: true,
      stageLevel: this.stageConfig.level,
      droppedGears: [],
      roomsCleared: Math.max(0, this.towerHighestClearedFloor - this.towerStartFloor + 1),
      towerStartFloor: this.towerStartFloor,
      towerHighestClearedFloor: this.towerHighestClearedFloor,
      towerHighestBossFloor: this.towerHighestBossFloor,
      towerDefeatedBossIds: [...this.towerDefeatedBossIds],
      towerMonstersKilled: this.towerMonstersKilled,
    });
  }

  /** 3세트 풀장착 시 테마 색상 특수 파동 링 연출 + 0.12초 미세 흔들림 */
  private emitSetPulseRing(maxR = 96) {
    if (this.equippedSetStatus.tier !== 3 || !this.equippedSetStatus.visual) return;
    const v = this.equippedSetStatus.visual;
    this.addShake(0.12, 2.8);
    this.skillRings.push({
      x: this.px,
      y: this.py,
      r: 14,
      maxR,
      color: v.primary,
      accent: v.secondary,
      life: 0.34,
      maxLife: 0.34,
      kind: 'ring',
    });
  }

  public destroy() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
  }

  public setJoystick(dx: number, dy: number) {
    this.joyX = dx;
    this.joyY = dy;
  }

  public setPaused(p: boolean) {
    if (!this.waitingForSynergy) {
      this.paused = p;
    }
  }

  public setShakeEnabled(enabled: boolean) {
    this.shakeEnabled = enabled;
    if (!enabled) {
      this.shakeTime = 0;
      this.shakeIntensity = 0;
    }
  }

  /** 오프스크린 외곽 컨투어(어두운 림) & 0.07초 피격 화이트 플래시 스탬프 1회 사전 생성 캐시 */
  private getSpriteStamps(img: HTMLImageElement, stampSize = 96): SpriteStampPair | null {
    const key = `${img.src}|${stampSize}`;
    const cached = this.spriteStampCache.get(key);
    if (cached) return cached;
    if (!img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) return null;

    const pad = 4;
    const inner = stampSize - pad * 2;
    const ratio = img.naturalWidth / img.naturalHeight;
    const dw = ratio >= 1 ? inner : inner * ratio;
    const dh = ratio >= 1 ? inner / ratio : inner;
    const dx = (stampSize - dw) / 2;
    const dy = (stampSize - dh) / 2;

    // 1) 어두운 외곽 컨투어 스탬프 (ctx.filter 없이 8방향 오프셋 실루엣 베이킹)
    const outline = document.createElement('canvas');
    outline.width = stampSize;
    outline.height = stampSize;
    const octx = outline.getContext('2d');
    if (octx) {
      const r = Math.max(2, stampSize * 0.025);
      const offsets = [
        [-r, 0],
        [r, 0],
        [0, -r],
        [0, r],
        [-r * 0.72, -r * 0.72],
        [r * 0.72, -r * 0.72],
        [-r * 0.72, r * 0.72],
        [r * 0.72, r * 0.72],
      ];
      for (const [ox, oy] of offsets) {
        octx.drawImage(img, dx + ox, dy + oy, dw, dh);
      }
      octx.globalCompositeOperation = 'source-in';
      octx.fillStyle = '#2B180E';
      octx.fillRect(0, 0, stampSize, stampSize);
    }

    // 2) 정확한 실루엣 피격 화이트 플래시 스탬프
    const flash = document.createElement('canvas');
    flash.width = stampSize;
    flash.height = stampSize;
    const fctx = flash.getContext('2d');
    if (fctx) {
      fctx.drawImage(img, dx, dy, dw, dh);
      fctx.globalCompositeOperation = 'source-in';
      fctx.fillStyle = '#FFFFFF';
      fctx.fillRect(0, 0, stampSize, stampSize);
    }

    const pair = { outline, flash };
    this.spriteStampCache.set(key, pair);
    return pair;
  }

  /** 전경 캐릭터·몬스터·보스·상자·장애물 통일 이중 타원 접지 그림자 */
  private drawContactShadow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rx: number,
    ry: number,
  ) {
    ctx.save();
    ctx.fillStyle = 'rgba(30, 18, 12, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 1.15, ry * 1.18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(22, 12, 8, 0.36)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 0.78, ry * 0.76, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  public triggerDash() {
    if (this.paused || this.ended || this.dashCooldown > 0) return;
    const { mx, my } = this.getMoveInput();
    if (Math.hypot(mx, my) > 0.1) {
      const len = Math.hypot(mx, my);
      this.dashDirX = mx / len;
      this.dashDirY = my / len;
    } else {
      this.dashDirX = Math.cos(this.facingAngle);
      this.dashDirY = Math.sin(this.facingAngle);
    }
    this.dashTimer = 0.2;
    this.invulnTimer = Math.max(this.invulnTimer, 0.3);
    this.dashCooldown = this.dashMaxCooldown;
    if (this.dashPostAtkBonus > 0) {
      this.dashPostAtkTimer = 2.0;
    }
    if (this.activeSetPassive === 'dash_berserk') {
      this.dashBerserkTimer = 2.5;
      this.spawnFloatingText(this.px, this.py - 30, '폭주 +40%!', '#F97316', '#7C2D12', 14);
      this.emitSetPulseRing(110);
    }
    playDashSound();
    this.spawnParticles(this.px, this.py, '#4CC9F0', 12, 'star');
    this.emitHud();
  }

  public triggerSkill() {
    if (this.paused || this.ended || this.skillCharge < 100) return;
    this.skillCharge = 0;
    this.skillFlashTimer = 0.55;
    playSkillSound();

    const skillLv = this.config.petSkillLevel;
    const adultMult = this.config.isAdult ? 1.4 : 1.0;
    const species = this.config.speciesId;
    const dmg = Math.round(this.baseAttack * (3.0 + skillLv * 0.48) * adultMult);
    const skillRadiusBonus = Math.min(220, (skillLv - 1) * 2.4);

    this.addShake(0.32, 9);

    if (species === 'corgi') {
      // 코기: 슈퍼 스타 대시 충격파 (실제 공격 반경과 시각 반경 정확히 일치)
      const corgiRange = 340 + skillRadiusBonus;
      this.speedBoostTimer = 3.5 + skillLv * 0.4;
      this.invulnTimer = Math.max(this.invulnTimer, 1.0);
      this.skillRings.push({
        x: this.px,
        y: this.py,
        r: 20,
        maxR: corgiRange,
        color: '#FFCE31',
        accent: '#FFF8D6',
        life: 0.55,
        maxLife: 0.55,
        kind: 'starDash',
      });
      this.damageEnemiesInRadius(this.px, this.py, corgiRange, dmg, '#FFCE31');
      this.showBanner(this.config.isAdult ? '✨ 골든 별빛 충격파!' : '⭐ 스타 대시 충격파!');
    } else if (species === 'cat') {
      // 고양이: 천둥 번개 연쇄
      this.skillRings.push({
        x: this.px,
        y: this.py,
        r: 20,
        maxR: 380,
        color: '#FF6B9D',
        accent: '#E9D5FF',
        life: 0.5,
        maxLife: 0.5,
        kind: 'lightning',
      });
      const sorted = [...this.enemies]
        .sort((a, b) => Math.hypot(a.x - this.px, a.y - this.py) - Math.hypot(b.x - this.px, b.y - this.py))
        .slice(0, 12);
      for (const e of sorted) {
        this.lightningArcs.push({
          x1: this.px,
          y1: this.py,
          x2: e.x,
          y2: e.y,
          life: 0.45,
        });
        this.applyEnemyDamage(e, Math.round(dmg * 1.15), true, false);
        e.slowTimer = Math.max(e.slowTimer, 2.5);
      }
      this.showBanner(this.config.isAdult ? '⚡ 슈퍼 번개 스톰!' : '⚡ 번개 할퀴기!');
    } else if (species === 'tyranno') {
      // 티라노: 메테오 화염 폭발
      this.skillRings.push({
        x: this.px,
        y: this.py,
        r: 24,
        maxR: 360,
        color: '#EF4444',
        accent: '#FACC15',
        life: 0.55,
        maxLife: 0.55,
        kind: 'flame',
      });
      this.damageEnemiesInRadius(this.px, this.py, 360, Math.round(dmg * 1.25), '#EF4444');
      this.showBanner(this.config.isAdult ? '🔥 메테오 파이어 포효!' : '🔥 불꽃 포효!');
    } else if (species === 'triceratops') {
      // 트리케라톱스: 철벽 빛기둥 + 쉴드 + 탄막 삭제
      this.shieldCharges += this.config.isAdult ? 3 : 2;
      this.projectiles = this.projectiles.filter((p) => p.fromPlayer);
      this.skillRings.push({
        x: this.px,
        y: this.py,
        r: 20,
        maxR: 320,
        color: '#38BDF8',
        accent: '#BAE6FD',
        life: 0.55,
        maxLife: 0.55,
        kind: 'pillars',
      });
      this.damageEnemiesInRadius(this.px, this.py, 320, dmg, '#38BDF8');
      this.showBanner(this.config.isAdult ? '🛡️ 다이아 수호 빛기둥!' : '🛡️ 철벽 수호 방패!');
    } else if (species === 'mochi') {
      // 모찌: 쫀득 별빛 회복 파동 (회복량 25% -> 14% 밸런스 유지 + 하트 회복 파티클)
      const healAmt = Math.round(this.maxHp * 0.14);
      this.hp = Math.min(this.maxHp, this.hp + healAmt);
      this.spawnFloatingText(this.px, this.py - 26, `+${healAmt}`, '#4ADE80', '#14532D', 16);
      this.spawnParticles(this.px, this.py, '#FF6B9D', 14, 'heart');
      this.skillRings.push({
        x: this.px,
        y: this.py,
        r: 20,
        maxR: 350,
        color: '#FF6B9D',
        accent: '#FFE0EC',
        life: 0.55,
        maxLife: 0.55,
        kind: 'heartWave',
      });
      this.damageEnemiesInRadius(this.px, this.py, 350, dmg, '#FF6B9D');
      this.showBanner('🌸 모찌 별빛 힐링파!');
    } else if (species === 'spino') {
      // 스피노사우루스 고유 액티브 스킬: '해일 쓰나미'
      // 전방 넓은 부채꼴(±75도) 실제 공격 범위와 시각 해일 아크를 100% 일치시킨다.
      const tsunamiRange = 370 + skillRadiusBonus;
      const whirlDur = 3.0 + Math.min(3.0, (skillLv - 1) * 0.04) + (this.config.isAdult ? 0.8 : 0);
      const waveCenterX = this.px + Math.cos(this.facingAngle) * 145;
      const waveCenterY = this.py + Math.sin(this.facingAngle) * 145;

      this.skillRings.push({
        x: this.px,
        y: this.py,
        r: 24,
        maxR: tsunamiRange,
        color: '#06B6D4',
        accent: '#A5F3FC',
        life: 0.62,
        maxLife: 0.62,
        kind: 'tsunami',
        angle: this.facingAngle,
      });

      // 전방 넓은 부채꼴(±75도) 및 근접 주변 적에게 해일 광역 피해 + 강한 넉백 + 젖음 디버프
      for (const e of [...this.enemies]) {
        const dx = e.x - this.px;
        const dy = e.y - this.py;
        const dist = Math.hypot(dx, dy);
        if (dist > tsunamiRange + e.r) continue;
        const angToE = Math.atan2(dy, dx);
        const diff = Math.abs(Math.atan2(Math.sin(angToE - this.facingAngle), Math.cos(angToE - this.facingAngle)));
        if (dist <= 130 || diff <= Math.PI * 0.48) {
          e.wetTimer = Math.max(e.wetTimer, 3.0);
          e.slowTimer = Math.max(e.slowTimer, 2.0);
          this.applyEnemyDamage(e, Math.round(dmg * 1.2), true, false);
          if (!e.isBoss) {
            e.x = Math.max(ARENA.left + e.r, Math.min(ARENA.right - e.r, e.x + Math.cos(angToE) * 95));
            e.y = Math.max(ARENA.top + e.r, Math.min(ARENA.bottom - e.r, e.y + Math.sin(angToE) * 95));
          }
          this.spawnParticles(e.x, e.y, '#22D3EE', 10, 'circle');
        }
      }

      // 파도가 지나간 자리에 회전하는 소용돌이 물장판 생성 (지속 피해 + 35% 둔화)
      this.toxicClouds.push({
        x: Math.max(ARENA.left + 90, Math.min(ARENA.right - 90, waveCenterX)),
        y: Math.max(ARENA.top + 90, Math.min(ARENA.bottom - 90, waveCenterY)),
        r: 125 + Math.min(55, (skillLv - 1) * 0.8),
        life: whirlDur,
        maxLife: whirlDur,
        damage: Math.max(12, Math.round(this.baseAttack * (0.75 + skillLv * 0.04) * adultMult)),
        tickTimer: 0.15,
        bubblePhase: 0,
        fromPlayer: true,
        isWhirlpool: true,
      });

      this.showBanner(
        this.config.isAdult ? '🌊 메가 해일 쓰나미!!' : '🌊 해일 쓰나미!',
      );
    } else {
      // 구름이 및 기타: 하늘 회오리 폭풍
      this.projectiles = this.projectiles.filter((p) => p.fromPlayer);
      this.skillRings.push({
        x: this.px,
        y: this.py,
        r: 20,
        maxR: 380,
        color: '#60A5FA',
        accent: '#FFFFFF',
        life: 0.6,
        maxLife: 0.6,
        kind: 'wind',
      });
      this.damageEnemiesInRadius(this.px, this.py, 380, Math.round(dmg * 1.1), '#60A5FA');
      this.showBanner('☁️ 구름 폭풍 회오리!');
    }

    this.spawnParticles(this.px, this.py, '#FFCE31', 28, 'star');
    this.emitHud();
  }

  public applySynergy(card: SynergyCardOffer) {
    const { id, tier } = card;
    const mult = SYNERGY_TIER_META[tier].multiplier;
    this.synergies.push(id);

    if (id === 'bounce') {
      this.bounceCount = Math.max(this.bounceCount, tier === 'legend' ? 5 : tier === 'rare' ? 3 : 2);
    } else if (id === 'pierce') {
      if (tier === 'legend') this.baseAttack = Math.round(this.baseAttack * 1.45);
      else if (tier === 'rare') this.baseAttack = Math.round(this.baseAttack * 1.2);
    } else if (id === 'homing') {
      this.homingTurnRate = Math.max(
        this.homingTurnRate,
        tier === 'legend' ? 11.5 : tier === 'rare' ? 8.0 : 5.5,
      );
    } else if (id === 'freeze') {
      this.freezeDuration = Math.max(
        this.freezeDuration,
        tier === 'legend' ? 4.0 : tier === 'rare' ? 2.8 : 1.8,
      );
    } else if (id === 'lightning') {
      this.lightningChains = Math.max(
        this.lightningChains,
        tier === 'legend' ? 6 : tier === 'rare' ? 4 : 2,
      );
      this.lightningDmgMult = tier === 'legend' ? 1.1 : tier === 'rare' ? 0.75 : 0.55;
    } else if (id === 'multishot') {
      this.multishotCount += tier === 'legend' ? 3 : tier === 'rare' ? 2 : 1;
    } else if (id === 'orbit') {
      this.orbitCount += tier === 'legend' ? 5 : tier === 'rare' ? 3 : 2;
    } else if (id === 'atkUp') {
      const pct = tier === 'legend' ? 1.55 : tier === 'rare' ? 1.35 : 1.22;
      this.baseAttack = Math.round(this.baseAttack * pct);
    } else if (id === 'aspdUp') {
      const div = tier === 'legend' ? 1.5 : tier === 'rare' ? 1.32 : 1.2;
      this.attackInterval = Math.max(0.09, this.attackInterval / div);
    } else if (id === 'healUp') {
      const addHp = tier === 'legend' ? 70 : tier === 'rare' ? 40 : 22;
      const healPct = tier === 'legend' ? 0.7 : tier === 'rare' ? 0.45 : 0.3;
      this.maxHp += addHp;
      const heal = Math.round(this.maxHp * healPct);
      this.hp = Math.min(this.maxHp, this.hp + heal);
      this.spawnFloatingText(this.px, this.py - 28, `+${heal}`, '#4ADE80', '#14532D', 16);
    } else if (id === 'explosive') {
      this.explosiveRatio = Math.max(
        this.explosiveRatio,
        tier === 'legend' ? 1.15 : tier === 'rare' ? 0.75 : 0.45,
      );
    } else if (id === 'split3') {
      this.splitCount = Math.max(
        this.splitCount,
        tier === 'legend' ? 5 : tier === 'rare' ? 3 : 2,
      );
    } else if (id === 'vampire') {
      this.healOnKill += tier === 'legend' ? 11 : tier === 'rare' ? 6 : 3;
    } else if (id === 'giantBullet') {
      this.bulletScale = Math.min(2.2, this.bulletScale + (tier === 'legend' ? 0.8 : tier === 'rare' ? 0.5 : 0.3));
      this.baseAttack = Math.round(this.baseAttack * (1 + 0.25 * mult));
    } else if (id === 'critPower') {
      this.critChance = Math.min(
        0.95,
        this.critChance + (tier === 'legend' ? 0.24 : tier === 'rare' ? 0.16 : 0.1),
      );
      this.critMultiplier = Math.min(
        3.8,
        this.critMultiplier + (tier === 'legend' ? 0.8 : tier === 'rare' ? 0.5 : 0.3),
      );
    } else if (id === 'shieldRegen') {
      const addSh = tier === 'legend' ? 3 : tier === 'rare' ? 2 : 1;
      this.shieldCharges += addSh;
      this.roomShieldPerRoom += tier === 'legend' ? 2 : 1;
    } else if (id === 'miniDrone') {
      this.droneCount += tier === 'legend' ? 3 : tier === 'rare' ? 2 : 1;
    } else if (id === 'knockback') {
      this.knockbackForce = Math.max(
        this.knockbackForce,
        tier === 'legend' ? 46 : tier === 'rare' ? 32 : 20,
      );
      if (tier === 'legend') this.baseAttack = Math.round(this.baseAttack * 1.35);
    } else if (id === 'skillAutoCharge') {
      this.skillAutoChargeRate += tier === 'legend' ? 12 : tier === 'rare' ? 7 : 4;
    } else if (id === 'toxicTrail') {
      this.allyToxicDuration = Math.max(
        this.allyToxicDuration,
        tier === 'legend' ? 6.0 : tier === 'rare' ? 4.5 : 3.0,
      );
    }

    if (this.mode === 'tower' && this.towerInPrepCards) {
      this.towerCardsOffered += 1;
      this.towerPrepCardsLeft = Math.max(0, this.towerPrepCardsLeft - 1);
      if (this.towerPrepCardsLeft > 0) {
        this.waitingForSynergy = true;
        this.paused = true;
        this.emitHud();
        this.config.onRequestSynergy(rollSynergyChoices(3));
        return;
      }
      this.towerInPrepCards = false;
      this.waitingForSynergy = false;
      this.paused = false;
      this.showBanner(
        `🗼 도전의 탑 ${this.towerFloor}층 시작! (남은 강화 카드 ${Math.max(0, TOWER_MAX_CARD_PICKS - this.towerCardsOffered)}회)`,
        2.4,
      );
      this.emitHud();
      return;
    }

    this.waitingForSynergy = false;
    this.paused = false;
    this.doorOpen = true;
    if (this.portal) {
      this.portal.active = true;
    }
    this.showBanner(
      this.mode === 'tower'
        ? `🌀 ${this.towerFloor + 1}층 이동 포털이 열렸어요! (이속 1.8배)`
        : '🌀 근처에 다음 방 포털이 열렸어요! (이속 1.8배)',
      2.4,
    );
    this.emitHud();
  }

  private addShake(duration: number, intensity: number) {
    if (!this.shakeEnabled) return;
    // 어린이 눈 피로 방지를 위해 부드러운 감속 보간 및 강도 상한 적용
    const clampedDur = Math.min(0.32, Math.max(0.08, duration));
    const clampedInt = Math.min(6.5, intensity);
    if (clampedDur >= this.shakeTime) {
      this.shakeTime = clampedDur;
      this.shakeDuration = clampedDur;
    }
    this.shakeIntensity = Math.max(this.shakeIntensity, clampedInt);
  }

  private damageEnemiesInRadius(
    cx: number,
    cy: number,
    radius: number,
    damage: number,
    color: string,
  ) {
    for (const e of [...this.enemies]) {
      const d = Math.hypot(e.x - cx, e.y - cy);
      if (d <= radius + e.r) {
        this.applyEnemyDamage(e, damage, true, false);
        this.spawnParticles(e.x, e.y, color, 8, 'shard');
      }
    }
  }

  private showBanner(text: string, duration = 2.0) {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  /** 방 초기화 (1~3 일반 대형 방, 4 보스 대형 방) */
  private setupRoom(room: number) {
    this.roomIndex = room;
    this.roomCleared = false;
    this.doorOpen = false;
    this.portal = null;
    this.waitingForSynergy = false;
    this.projectiles = [];
    this.aoeHazards = [];
    this.toxicClouds = [];
    this.laserBeams = [];
    this.pickups = [];
    this.enemies = [];
    this.obstacles = [];
    this.pendingWaveSpawns = 0;
    this.waveSpawnTimer = 0;

    // 플레이어를 하단 중앙에 배치하고 줌 아웃 카메라 즉시 스냅
    this.px = WORLD_W / 2;
    this.py = WORLD_H - 220;
    this.camX = Math.max(0, Math.min(WORLD_W - VISIBLE_W, this.px - VISIBLE_W / 2));
    this.camY = Math.max(0, Math.min(WORLD_H - VISIBLE_H, this.py - VISIBLE_H / 2));
    this.shieldCharges = Math.max(this.shieldCharges, this.roomShieldPerRoom);
    if (this.activeSetPassive === 'room_barrier' && room > 1) {
      const heal = Math.round(this.maxHp * 0.1);
      this.hp = Math.min(this.maxHp, this.hp + heal);
    }

    this.generateObstacles(room === 4);
    this.themeRenderer.buildRoom(
      ARENA,
      DOOR,
      this.obstacles,
      room,
      WORLD_W,
      WORLD_H,
    );
    this.propsLayer.build(
      this.theme.id,
      ARENA,
      DOOR,
      this.obstacles,
      this.stageConfig.level * 10 + room,
    );

    if (room < 4) {
      const totalForRoom = this.stageConfig.baseEnemyCount + (room - 1) * 3;
      // 초기 맵 전역에 65% 스폰, 나머지 35%는 전투 중 플레이어 시야 외곽 웨이브 증원
      const initialCount = Math.min(34, Math.ceil(totalForRoom * 0.65));
      this.pendingWaveSpawns = Math.max(0, totalForRoom - initialCount);
      this.waveSpawnTimer = 4.0;
      this.spawnRoomEnemies(initialCount, false);
      this.showBanner(`STAGE ${this.stageConfig.level} · 방 ${room}/4`, 1.8);
    } else {
      this.spawnBoss();
      // 보스 방에서도 호위 몬스터 몇 마리 배치 (스테이지가 높을수록 증가)
      const escortCount = Math.min(10, 2 + Math.floor(this.stageConfig.level / 2));
      this.spawnRoomEnemies(escortCount, true);
      this.addShake(0.4, 8);
      this.showBanner(`⚠️ BOSS: ${this.stageConfig.boss.name}`, 2.4);
    }

    this.emitHud();
  }

  /** 별빛 도전의 탑 층 초기화 (1~100층, X1~X4 일반 리듬 + 5의 배수 보스 20종) */
  private setupTowerFloor(floor: number) {
    const cfg = getTowerFloorConfig(floor);
    this.towerFloor = floor;
    this.towerFloorCfg = cfg;
    this.roomIndex = floor;
    this.roomCleared = false;
    this.doorOpen = false;
    this.portal = null;
    this.waitingForSynergy = false;
    this.projectiles = [];
    this.aoeHazards = [];
    this.toxicClouds = [];
    this.laserBeams = [];
    this.pickups = [];
    this.enemies = [];
    this.obstacles = [];
    this.pendingWaveSpawns = 0;
    this.waveSpawnTimer = 0;

    // 테마 전환 시 해당 테마 렌더러로 즉시 교체
    if (this.theme.id !== cfg.theme) {
      this.theme = STAGE_THEMES[cfg.theme];
      this.themeRenderer = createAdventureThemeRenderer(this.theme.id);
      this.themeRenderer.init(this.ctx);
    }

    // 플레이어 하단 중앙 배치 및 카메라 스냅
    this.px = WORLD_W / 2;
    this.py = WORLD_H - 220;
    this.camX = Math.max(0, Math.min(WORLD_W - VISIBLE_W, this.px - VISIBLE_W / 2));
    this.camY = Math.max(0, Math.min(WORLD_H - VISIBLE_H, this.py - VISIBLE_H / 2));
    this.shieldCharges = Math.max(this.shieldCharges, this.roomShieldPerRoom);
    if (this.activeSetPassive === 'room_barrier' && floor > this.towerStartFloor) {
      const heal = Math.round(this.maxHp * 0.1);
      this.hp = Math.min(this.maxHp, this.hp + heal);
    }

    const isBossFloor = cfg.rhythm === 'boss';
    this.generateObstacles(isBossFloor, cfg.normalHpMultiplier);
    this.themeRenderer.buildRoom(
      ARENA,
      DOOR,
      this.obstacles,
      ((floor - 1) % 4) + 1,
      WORLD_W,
      WORLD_H,
    );
    this.propsLayer.build(
      this.theme.id,
      ARENA,
      DOOR,
      this.obstacles,
      1000 + floor,
    );

    if (isBossFloor && cfg.boss) {
      // customAssetReady === false일 때 /assets/bosses/ 요청 없이 기존 폴백 WebP만 로드 (404 0건)
      this.loadBossSpriteUrl(getTowerBossImageUrl(cfg.boss));
      this.spawnTowerBoss(cfg);
      this.addShake(0.36, 7.5);
      this.showBanner(`⚠️ ${floor}층 BOSS · ${cfg.boss.name}`, 2.4);
    } else {
      const initialCount = Math.min(TOWER_MAX_SIMULTANEOUS_MOBS, cfg.initialSpawnCount);
      this.pendingWaveSpawns = Math.max(0, cfg.totalEnemies - initialCount);
      this.waveSpawnTimer = 2.6;
      this.spawnTowerFloorEnemies(cfg, initialCount);
      this.showBanner(`🗼 도전의 탑 ${floor}층 · ${cfg.rhythmLabel}`, 1.9);
    }

    this.emitHud();
  }

  private loadBossSpriteUrl(url: string) {
    this.bossImgLoaded = false;
    const img = new Image();
    img.onload = () => {
      this.bossImgLoaded = true;
    };
    img.src = url;
    this.bossImg = img;
  }

  private createTowerEnemy(
    cfg: TowerFloorConfig,
    pattern: EnemyPatternType,
    x: number,
    y: number,
    isElite = false,
    isMinion = false,
  ): Enemy {
    const base = this.createEnemy(pattern, x, y, isMinion);
    const patternBaseHp = isMinion
      ? 18
      : pattern === 'spawner'
        ? 64
        : pattern === 'shielded'
          ? 54
          : pattern === 'aoe'
            ? 52
            : pattern === 'speedster'
              ? 38
              : 46;
    const eliteMult = isElite ? cfg.eliteHpMultiplier : 1;
    const maxHp = Math.max(20, Math.round(patternBaseHp * cfg.normalHpMultiplier * eliteMult));
    const dmg = Math.max(
      6,
      Math.round(cfg.normalAtk * (isMinion ? 0.65 : isElite ? 1.18 : 1.0)),
    );
    const elitePatterns: TowerBossPatternId[] = ['P01', 'P02', 'P03', 'P04'];

    base.hp = maxHp;
    base.maxHp = maxHp;
    base.damage = dmg;
    base.speed = Math.min(245, base.speed + (cfg.act - 1) * 10);
    if (isElite) {
      base.isElite = true;
      base.r = Math.round(base.r * 1.38);
      base.elitePattern = elitePatterns[(cfg.floor + this.nextId) % elitePatterns.length];
      base.attackTimer = 1.6;
    }
    return base;
  }

  private spawnTowerFloorEnemies(cfg: TowerFloorConfig, count: number) {
    const eliteSlots = cfg.eliteCount;
    for (let i = 0; i < count; i++) {
      const isElite = i < eliteSlots;
      const pool = cfg.allowedPatterns;
      const pattern = pool[i % pool.length];
      let x = ARENA.left + 90 + Math.random() * (ARENA.right - ARENA.left - 180);
      let y = ARENA.top + 140 + Math.random() * (ARENA.bottom - ARENA.top - 520);
      if (Math.hypot(x - this.px, y - this.py) < 280) {
        y = Math.max(ARENA.top + 140, this.py - 360 - Math.random() * 260);
        x = Math.max(ARENA.left + 90, Math.min(ARENA.right - 90, x));
      }
      this.enemies.push(this.createTowerEnemy(cfg, pattern, x, y, isElite, false));
    }
  }

  private spawnTowerWaveNearPlayer(count: number) {
    const cfg = this.towerFloorCfg;
    if (!cfg) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 340 + Math.random() * 220;
      const x = Math.max(
        ARENA.left + 60,
        Math.min(ARENA.right - 60, this.px + Math.cos(angle) * dist),
      );
      const y = Math.max(
        ARENA.top + 80,
        Math.min(ARENA.bottom - 80, this.py + Math.sin(angle) * dist),
      );
      const pattern =
        cfg.allowedPatterns[Math.floor(Math.random() * cfg.allowedPatterns.length)];
      this.enemies.push(this.createTowerEnemy(cfg, pattern, x, y, false, false));
      this.spawnParticles(x, y, '#A78BFA', 8, 'star');
    }
  }

  private spawnTowerBoss(cfg: TowerFloorConfig) {
    if (!cfg.boss) return;
    const meta = cfg.boss;
    const bossMaxHp = meta.maxHp;
    const bossAtk = meta.atk;
    this.enemies.push({
      id: this.nextId++,
      x: WORLD_W / 2,
      y: WORLD_H * 0.42,
      r: 46,
      hp: bossMaxHp,
      maxHp: bossMaxHp,
      speed: 96 + meta.act * 14,
      damage: bossAtk,
      pattern: 'boss',
      spriteKey: 'boss',
      isBoss: true,
      phase2: false,
      bossPhase: 1,
      spiralRemaining: 0,
      spiralAngle: 0,
      spiralTimer: 0,
      wasBossDashing: false,
      facingLeft: false,
      walkBob: 0,
      color: meta.fallbackTint,
      accentColor: meta.accentColor,
      attackTimer: 1.5,
      slowTimer: 0,
      wetTimer: 0,
      hitFlash: 0,
      dashVx: 0,
      dashVy: 0,
      dashTimer: 0,
      telegraphTimer: 0,
      telegraphAngle: 0,
      shieldHits: 0,
      maxShieldHits: 0,
      shieldFlash: 0,
      spawnTimer: 99,
      towerBossMeta: meta,
      bossPatternIdx: 0,
      bossShieldTimer: 0,
      bossWhirlTimer: 0,
      bossZigzagLeft: 0,
      bossJumpTarget: null,
      bossChainPending: null,
      bossPostRecovery: 0,
    });
  }

  /** 20배 대형 맵에 바위·기둥·파괴 가능한 상자 배치 (이동 동선 확보를 위해 55~58% 컴팩트 크기) */
  private generateObstacles(isBossRoom: boolean, crateHpMult?: number) {
    const count = isBossRoom ? 16 : 26;
    const kinds: ('crate' | 'rock' | 'pillar')[] = ['crate', 'rock', 'pillar'];

    for (let i = 0; i < count; i++) {
      let tries = 0;
      while (tries < 20) {
        tries++;
        const kind = kinds[i % kinds.length];
        // 기존 대비 55~58% 크기로 대폭 축소 (렌더링 + 히트박스 동시 적용)
        const w = kind === 'pillar' ? 32 : kind === 'rock' ? 40 : 31;
        const h = kind === 'pillar' ? 41 : kind === 'rock' ? 33 : 31;
        const x = ARENA.left + 80 + Math.random() * (ARENA.right - ARENA.left - 160 - w);
        const y = ARENA.top + 140 + Math.random() * (ARENA.bottom - ARENA.top - 360 - h);

        // 플레이어 스폰 지점 / 보스 중앙 / 출구 문 주변은 비워두기
        const cx = x + w / 2;
        const cy = y + h / 2;
        if (Math.hypot(cx - this.px, cy - this.py) < 220) continue;
        if (isBossRoom && Math.hypot(cx - WORLD_W / 2, cy - WORLD_H * 0.36) < 240) continue;
        if (Math.hypot(cx - WORLD_W / 2, cy - DOOR.y) < 180) continue;

        const overlaps = this.obstacles.some(
          (o) =>
            x < o.x + o.w + 48 &&
            x + w + 48 > o.x &&
            y < o.y + o.h + 48 &&
            y + h + 48 > o.y,
        );
        if (overlaps) continue;

        const destructible = kind === 'crate';
        const crateHp = Math.round(40 * (crateHpMult ?? this.stageConfig.enemyHpMultiplier));
        this.obstacles.push({
          id: this.nextId++,
          x,
          y,
          w,
          h,
          destructible,
          hp: destructible ? crateHp : 999999,
          maxHp: destructible ? crateHp : 999999,
          kind,
        });
        break;
      }
    }
  }

  private pickEnemyPattern(): EnemyPatternType {
    const allowed = this.stageConfig.allowedPatterns;
    const specials = allowed.filter((p) =>
      ['speedster', 'missile', 'shielded', 'toxic', 'spawner'].includes(p),
    );
    const basics = allowed.filter((p) => ['charger', 'shooter3', 'aoe'].includes(p));

    if (specials.length > 0 && Math.random() < this.stageConfig.specialEnemyRatio) {
      return specials[Math.floor(Math.random() * specials.length)];
    }
    const pool = basics.length > 0 ? basics : allowed;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  private createEnemy(
    pattern: EnemyPatternType,
    x: number,
    y: number,
    isMini = false,
  ): Enemy {
    const hpMult = this.stageConfig.enemyHpMultiplier;
    const dmgMult = this.stageConfig.enemyDamageMultiplier;

    let baseHp = 46;
    let speed = 82;
    let r = 18;
    let color = '#FF6B9D';
    let accent = '#FFF8D6';
    let spriteKey: MobSpriteKey = 'charger';
    let shieldHits = 0;

    if (isMini) {
      baseHp = 22;
      speed = 148;
      r = 12;
      color = '#F472B6';
      accent = '#FDE047';
      spriteKey = 'splitter';
    } else if (pattern === 'speedster') {
      baseHp = 38;
      speed = 152;
      r = 16;
      color = '#EF4444';
      accent = '#FEF08A';
      spriteKey = 'speedster';
    } else if (pattern === 'missile') {
      baseHp = 50;
      speed = 76;
      r = 18;
      color = '#F97316';
      accent = '#FED7AA';
      spriteKey = 'missile';
    } else if (pattern === 'shielded') {
      baseHp = 58;
      speed = 74;
      r = 21;
      color = '#06B6D4';
      accent = '#CFFAFE';
      spriteKey = 'shielded';
      // 3~8회 타격 쉴드
      shieldHits = Math.min(8, 3 + Math.floor(this.stageConfig.level / 4));
    } else if (pattern === 'toxic') {
      baseHp = 54;
      speed = 86;
      r = 19;
      color = '#A855F7';
      accent = '#84CC16';
      spriteKey = 'toxic';
    } else if (pattern === 'spawner') {
      baseHp = 78;
      speed = 64;
      r = 22;
      color = '#EC4899';
      accent = '#FBCFE8';
      spriteKey = 'spawner';
    } else if (pattern === 'shooter3') {
      baseHp = 48;
      speed = 74;
      r = 17;
      color = '#38BDF8';
      accent = '#E0F2FE';
      spriteKey = 'shooter3';
    } else if (pattern === 'aoe') {
      baseHp = 56;
      speed = 68;
      r = 19;
      color = '#C084FC';
      accent = '#FEF08A';
      spriteKey = 'aoe';
    }

    const maxHp = Math.round(baseHp * hpMult);
    const damage = Math.round((isMini ? 8 : 13) * dmgMult);

    return {
      id: this.nextId++,
      x,
      y,
      r,
      hp: maxHp,
      maxHp,
      speed: Math.min(240, speed + this.stageConfig.level * 1.4),
      damage,
      pattern,
      spriteKey,
      isBoss: false,
      isMini,
      phase2: false,
      bossPhase: 1,
      spiralRemaining: 0,
      spiralAngle: 0,
      spiralTimer: 0,
      wasBossDashing: false,
      facingLeft: false,
      walkBob: Math.random() * Math.PI * 2,
      color,
      accentColor: accent,
      attackTimer: 1.0 + Math.random() * 1.5,
      slowTimer: 0,
      wetTimer: 0,
      hitFlash: 0,
      dashVx: 0,
      dashVy: 0,
      dashTimer: 0,
      telegraphTimer: 0,
      telegraphAngle: 0,
      shieldHits,
      maxShieldHits: shieldHits,
      shieldFlash: 0,
      spawnTimer: 3.8 + Math.random() * 1.6,
    };
  }

  private spawnRoomEnemies(count: number, nearTop: boolean) {
    for (let i = 0; i < count; i++) {
      const pattern = this.pickEnemyPattern();
      let x = ARENA.left + 80 + Math.random() * (ARENA.right - ARENA.left - 160);
      let y = nearTop
        ? ARENA.top + 120 + Math.random() * 700
        : ARENA.top + 120 + Math.random() * (ARENA.bottom - ARENA.top - 480);

      // 플레이어 바로 위 스폰 방지
      if (Math.hypot(x - this.px, y - this.py) < 260) {
        y = Math.max(ARENA.top + 120, this.py - 340 - Math.random() * 300);
        x = Math.max(ARENA.left + 80, Math.min(ARENA.right - 80, x));
      }

      this.enemies.push(this.createEnemy(pattern, x, y, false));
    }
  }

  /** 플레이어 주변 시야 외곽 링에서 웨이브 증원 스폰 */
  private spawnWaveNearPlayer(count: number) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 340 + Math.random() * 240;
      const x = Math.max(
        ARENA.left + 60,
        Math.min(ARENA.right - 60, this.px + Math.cos(angle) * dist),
      );
      const y = Math.max(
        ARENA.top + 80,
        Math.min(ARENA.bottom - 80, this.py + Math.sin(angle) * dist),
      );
      const pattern = this.pickEnemyPattern();
      this.enemies.push(this.createEnemy(pattern, x, y, false));
      this.spawnParticles(x, y, '#A78BFA', 8, 'star');
    }
  }

  private spawnBoss() {
    const b = this.stageConfig.boss;
    const dmg = Math.round(18 * this.stageConfig.enemyDamageMultiplier);
    this.enemies.push({
      id: this.nextId++,
      x: WORLD_W / 2,
      y: WORLD_H * 0.38,
      r: 44,
      hp: b.maxHp,
      maxHp: b.maxHp,
      speed: b.speed,
      damage: dmg,
      pattern: 'boss',
      spriteKey: 'boss',
      isBoss: true,
      phase2: false,
      bossPhase: 1,
      spiralRemaining: 0,
      spiralAngle: 0,
      spiralTimer: 0,
      wasBossDashing: false,
      facingLeft: false,
      walkBob: 0,
      color: b.color,
      accentColor: b.accentColor,
      attackTimer: 1.2,
      slowTimer: 0,
      wetTimer: 0,
      hitFlash: 0,
      dashVx: 0,
      dashVy: 0,
      dashTimer: 0,
      telegraphTimer: 0,
      telegraphAngle: 0,
      shieldHits: 0,
      maxShieldHits: 0,
      shieldFlash: 0,
      spawnTimer: 5.5,
    });
  }

  private loop = (now: number) => {
    if (!this.running) return;
    const rawFrameMs = Math.max(0.1, now - this.lastTime);
    const dt = Math.min(0.05, Math.max(0, rawFrameMs / 1000));
    this.lastTime = now;

    if (!this.paused && !this.ended) {
      this.update(dt);
    }
    const rStart = performance.now();
    this.render();
    const rMs = performance.now() - rStart;

    // 실제 브라우저 Canvas 프레임 시간 계측 (React 상태 무변경, 0.8초마다 1회 data-perf 갱신)
    if (!this.paused && !this.ended) {
      this.perfFrameDts.push(rawFrameMs);
      this.perfRenderMs.push(rMs);
      if (this.perfFrameDts.length > 120) this.perfFrameDts.shift();
      if (this.perfRenderMs.length > 120) this.perfRenderMs.shift();
      const totalPts = this.particles.length + 24;
      if (totalPts > this.perfMaxParticles) this.perfMaxParticles = totalPts;
      this.perfPublishTimer += dt;
      if (this.perfPublishTimer >= 0.8 && this.perfFrameDts.length >= 10) {
        this.perfPublishTimer = 0;
        const sortedDt = [...this.perfFrameDts].sort((a, b) => a - b);
        const sortedRender = [...this.perfRenderMs].sort((a, b) => a - b);
        const avgDt =
          this.perfFrameDts.reduce((acc, v) => acc + v, 0) / this.perfFrameDts.length;
        const medianDt = sortedDt[Math.floor(sortedDt.length * 0.5)];
        const p95Dt = sortedDt[Math.min(sortedDt.length - 1, Math.floor(sortedDt.length * 0.95))];
        const avgRender =
          this.perfRenderMs.reduce((acc, v) => acc + v, 0) / this.perfRenderMs.length;
        const p95Render =
          sortedRender[Math.min(sortedRender.length - 1, Math.floor(sortedRender.length * 0.95))];
        this.canvasEl.dataset.perf = JSON.stringify({
          theme: this.theme.id,
          stage: this.stageConfig.level,
          samples: this.perfFrameDts.length,
          avgFps: Number((1000 / Math.max(1, avgDt)).toFixed(1)),
          medianFrameMs: Number(medianDt.toFixed(2)),
          p95FrameMs: Number(p95Dt.toFixed(2)),
          avgRenderMs: Number(avgRender.toFixed(2)),
          p95RenderMs: Number(p95Render.toFixed(2)),
          maxParticles: this.perfMaxParticles,
          ...this.themeRenderer.getStats(),
        });
      }
    }

    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.08) {
      this.hudThrottle = 0;
      this.emitHud();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private getMoveInput(): { mx: number; my: number } {
    let mx = this.joyX;
    let my = this.joyY;
    if (this.keys.has('w') || this.keys.has('arrowup')) my -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) my += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) mx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) mx += 1;
    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }
    return { mx, my };
  }

  private update(dt: number) {
    this.worldTime += dt;
    this.lastStepDt = dt;
    this.smoothDt = this.smoothDt * 0.92 + dt * 0.08;
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.invulnShieldCd > 0) this.invulnShieldCd = Math.max(0, this.invulnShieldCd - dt);
    if (this.dashBerserkTimer > 0) this.dashBerserkTimer = Math.max(0, this.dashBerserkTimer - dt);
    if (this.dashPostAtkTimer > 0) this.dashPostAtkTimer = Math.max(0, this.dashPostAtkTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.skillFlashTimer > 0) this.skillFlashTimer -= dt;
    if (this.speedBoostTimer > 0) this.speedBoostTimer -= dt;
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer -= dt;

    // 시너지: 스킬 자동 충전
    if (this.skillAutoChargeRate > 0 && this.enemies.length > 0) {
      this.skillCharge = Math.min(100, this.skillCharge + this.skillAutoChargeRate * dt);
    }

    // 세트 패시브: 번개 감전 오라 (1.2초마다 주변 적 자동 피해)
    if (this.activeSetPassive === 'shock_aura' && this.enemies.length > 0) {
      this.shockAuraTimer -= dt;
      if (this.shockAuraTimer <= 0) {
        this.shockAuraTimer = 1.2;
        const nearby = this.enemies.filter(
          (e) => Math.hypot(e.x - this.px, e.y - this.py) <= 230,
        );
        if (nearby.length > 0) {
          this.emitSetPulseRing(105);
        }
        for (const e of nearby.slice(0, 4)) {
          this.lightningArcs.push({ x1: this.px, y1: this.py, x2: e.x, y2: e.y, life: 0.22 });
          this.applyEnemyDamage(e, Math.round(this.baseAttack * 0.85), false, false);
        }
      }
    }

    // 시너지: 미니 드론 자동 사격
    if (this.droneCount > 0 && this.enemies.length > 0) {
      this.droneTimer -= dt;
      if (this.droneTimer <= 0) {
        this.droneTimer = Math.max(0.32, 0.95 - this.droneCount * 0.12);
        const targets = [...this.enemies]
          .sort((a, b) => Math.hypot(a.x - this.px, a.y - this.py) - Math.hypot(b.x - this.px, b.y - this.py))
          .slice(0, this.droneCount);
        for (const t of targets) {
          const ang = Math.atan2(t.y - this.py, t.x - this.px);
          this.projectiles.push({
            x: this.px,
            y: this.py - 18,
            vx: Math.cos(ang) * 480,
            vy: Math.sin(ang) * 480,
            r: 5.5,
            damage: Math.round(this.baseAttack * 0.65),
            fromPlayer: true,
            color: '#38BDF8',
            bouncesLeft: 0,
            pierce: false,
            homing: true,
            freeze: false,
            lightning: false,
            isCrit: false,
            hitIds: new Set(),
            life: 1.4,
            trail: [{ x: this.px, y: this.py - 18 }],
          });
        }
      }
    }

    // 웨이브 증원 처리 (일반 방 vs 도전의 탑 동시 7마리 상한)
    if (this.pendingWaveSpawns > 0) {
      if (this.mode === 'tower') {
        if (this.enemies.length < TOWER_MAX_SIMULTANEOUS_MOBS) {
          this.waveSpawnTimer -= dt;
          if (this.waveSpawnTimer <= 0) {
            const roomLeft = TOWER_MAX_SIMULTANEOUS_MOBS - this.enemies.length;
            const batch = Math.min(this.pendingWaveSpawns, roomLeft, 3);
            if (batch > 0) {
              this.pendingWaveSpawns -= batch;
              this.spawnTowerWaveNearPlayer(batch);
            }
            this.waveSpawnTimer = 2.0;
          }
        }
      } else if (this.enemies.length < 28) {
        this.waveSpawnTimer -= dt;
        if (this.waveSpawnTimer <= 0) {
          const batch = Math.min(this.pendingWaveSpawns, 6);
          this.pendingWaveSpawns -= batch;
          this.spawnWaveNearPlayer(batch);
          this.waveSpawnTimer = 3.6;
        }
      }
    }

    this.updatePlayer(dt);
    this.updateCamera(dt);
    this.updateAutoAttack(dt);
    this.updateOrbitals(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateAoeHazards(dt);
    this.updateLaserBeams(dt);
    this.updateToxicClouds(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    this.updateSkillRings(dt);
    this.checkRoomClear();
  }

  private updateCamera(dt: number) {
    const targetX = Math.max(
      0,
      Math.min(WORLD_W - VISIBLE_W, this.px - VISIBLE_W / 2),
    );
    const targetY = Math.max(
      0,
      Math.min(WORLD_H - VISIBLE_H, this.py - VISIBLE_H / 2),
    );
    const factor = 1 - Math.exp(-9.5 * dt);
    this.camX += (targetX - this.camX) * factor;
    this.camY += (targetY - this.camY) * factor;
  }

  private updatePlayer(dt: number) {
    let vx = 0;
    let vy = 0;
    // 방 클리어 상태에서는 비전투 이동속도 1.8배 부스트 자동 적용 + 독구름 면역 시 이속 +25%
    const nonCombatBoost =
      this.roomCleared && this.enemies.length === 0 ? 1.8 : 1.0;
    const toxicBoost = this.inToxicBoost ? 1.25 : 1.0;
    const speedMult =
      (this.speedBoostTimer > 0 ? 1.32 : 1.0) * nonCombatBoost * toxicBoost;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      vx = this.dashDirX * this.moveSpeed * 2.75;
      vy = this.dashDirY * this.moveSpeed * 2.75;
      if (Math.random() < 0.72) {
        this.dashTrails.push({
          x: this.px,
          y: this.py,
          facingLeft: this.facingLeft,
          life: 0.24,
        });
      }
    } else {
      const { mx, my } = this.getMoveInput();
      vx = mx * this.moveSpeed * speedMult;
      vy = my * this.moveSpeed * speedMult;
      if (Math.hypot(mx, my) > 0.1) {
        this.facingAngle = Math.atan2(my, mx);
        if (mx < -0.1) this.facingLeft = true;
        else if (mx > 0.1) this.facingLeft = false;
        this.walkBobTime += dt * 15;
      }
    }

    for (const t of this.dashTrails) t.life -= dt;
    this.dashTrails = this.dashTrails.filter((t) => t.life > 0);

    this.playerVx = vx;
    this.playerVy = vy;
    this.px += vx * dt;
    this.py += vy * dt;

    // 3세트(풀세트) 이동 시 발뒤꿈치 테마 잔상 파티클 (최대 18개 상한으로 모바일 60fps 보호)
    if (this.equippedSetStatus.tier === 3 && this.equippedSetStatus.visual) {
      this.setTrailSpawnTimer -= dt;
      if (
        Math.hypot(vx, vy) > 25 &&
        this.setTrailSpawnTimer <= 0 &&
        this.setTrailParticles.length < MAX_SET_TRAIL_PARTICLES
      ) {
        this.setTrailSpawnTimer = 0.068;
        const v = this.equippedSetStatus.visual;
        const life = 0.42 + Math.random() * 0.22;
        this.setTrailParticles.push({
          x: this.px + (Math.random() - 0.5) * 14,
          y: this.py + 12 + (Math.random() - 0.5) * 6,
          vx: -vx * 0.08 + (Math.random() - 0.5) * 24,
          vy: -vy * 0.08 - 10 - Math.random() * 14,
          r: 3.5 + Math.random() * 3,
          color: v.primary,
          secondary: v.secondary,
          life,
          maxLife: life,
          kind: v.particleKind,
        });
      }
    }

    // 1) 플레이어 근처에 소환된 다음 방/다음 층 이동 포털 진입 시 즉시 이동
    if (this.portal) {
      this.portal.pulse += dt * 6;
      if (
        this.portal.active &&
        Math.hypot(this.px - this.portal.x, this.py - this.portal.y) <
          this.pr + this.portal.r - 4
      ) {
        if (this.mode === 'tower') {
          if (this.towerFloor < TOWER_MAX_FLOOR) {
            this.setupTowerFloor(this.towerFloor + 1);
            return;
          }
        } else if (this.roomIndex < 4) {
          this.setupRoom(this.roomIndex + 1);
          return;
        }
      }
    }

    // 2) 기존 상단 출구 문도 호환 유지
    if (
      this.doorOpen &&
      this.px > DOOR.x &&
      this.px < DOOR.x + DOOR.w &&
      this.py < ARENA.top + 12
    ) {
      if (this.mode === 'tower') {
        if (this.towerFloor < TOWER_MAX_FLOOR) {
          this.setupTowerFloor(this.towerFloor + 1);
          return;
        }
      } else if (this.roomIndex < 4) {
        this.setupRoom(this.roomIndex + 1);
        return;
      }
    }

    // 아레나 경계 클램핑
    this.px = Math.max(ARENA.left + this.pr, Math.min(ARENA.right - this.pr, this.px));
    this.py = Math.max(ARENA.top + this.pr, Math.min(ARENA.bottom - this.pr, this.py));

    // 장애물 충돌 밀어내기
    for (const o of this.obstacles) {
      const nearestX = Math.max(o.x, Math.min(this.px, o.x + o.w));
      const nearestY = Math.max(o.y, Math.min(this.py, o.y + o.h));
      const dx = this.px - nearestX;
      const dy = this.py - nearestY;
      const dist = Math.hypot(dx, dy);
      if (dist < this.pr && dist > 0.0001) {
        const push = this.pr - dist;
        this.px += (dx / dist) * push;
        this.py += (dy / dist) * push;
      }
    }
  }

  private updateAutoAttack(dt: number) {
    this.attackTimer -= dt;
    if (this.attackTimer > 0 || this.enemies.length === 0) return;

    // 가장 가까운 적 조준 (사거리 520px 이내 우선)
    let nearest: Enemy | null = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - this.px, e.y - this.py);
      if (d < bestDist) {
        bestDist = d;
        nearest = e;
      }
    }
    if (!nearest || bestDist > 580) return;

    this.attackTimer = this.attackInterval;
    const baseAngle = Math.atan2(nearest.y - this.py, nearest.x - this.px);
    this.facingAngle = baseAngle;
    this.facingLeft = Math.cos(baseAngle) < 0;

    const count = this.multishotCount;
    const spread = 0.17;
    const hasBounce = this.synergies.includes('bounce');
    const hasPierce = this.synergies.includes('pierce');
    const hasHoming = this.synergies.includes('homing');
    const hasFreeze = this.synergies.includes('freeze');
    const hasLightning = this.synergies.includes('lightning');

    const species = this.config.speciesId;
    const speciesMeta = getPetSpeciesById(species);
    const berserkMult =
      (this.dashBerserkTimer > 0 ? 1.4 : 1.0) *
      (this.dashPostAtkTimer > 0 ? 1 + this.dashPostAtkBonus : 1.0);

    // 펫 6종 고유 기본 공격 차별화 (시너지 카드 효과 모두 정상 중첩)
    const isCat = species === 'cat';
    const isCorgi = species === 'corgi';
    const isTyranno = species === 'tyranno';
    const isTricera = species === 'triceratops';
    const isMochi = species === 'mochi';
    const isCloudy = species === 'cloudy';
    const isSpino = species === 'spino';

    this.attackTimer = isCat ? Math.max(0.08, this.attackInterval * 0.78) : this.attackInterval;

    this.muzzleFlashTimer = 0.09;
    this.muzzleX = this.px + Math.cos(baseAngle) * 20;
    this.muzzleY = this.py + Math.sin(baseAngle) * 20;

    const totalShots = isCat
      ? count + 2
      : isCloudy
        ? count + 1
        : count;
    const shotSpread = isCat ? 0.1 : isCloudy ? 0.24 : spread;
    const effectiveCrit = Math.min(0.95, this.critChance + (isCat ? 0.12 : 0));
    const effectiveCritMult = Math.min(3.8, this.critMultiplier);

    for (let i = 0; i < totalShots; i++) {
      const offset = (i - (totalShots - 1) / 2) * shotSpread;
      const angle = baseAngle + offset;
      const isCrit = Math.random() < effectiveCrit;
      const styleAtkMult = isCorgi
        ? 1.08
        : isCat
          ? 0.48
          : isTyranno
            ? 1.15
            : isTricera
              ? 1.1
              : isMochi
                ? 1.15
                : isCloudy
                  ? 0.72
                  : isSpino
                    ? 1.2
                    : 1.0;
      const dmg = Math.round(
        this.baseAttack *
          styleAtkMult *
          berserkMult *
          (isCrit ? effectiveCritMult : 1.0),
      );

      let speed = 460;
      let r = (isCrit ? 9 : 7) * this.bulletScale;
      let color = isCrit ? '#FACC15' : this.config.isAdult ? speciesMeta.adultAuraColor : '#FFCE31';
      let attackStyle: Projectile['attackStyle'] = undefined;
      let pierce = hasPierce;
      let homing = hasHoming;
      let maxRange: number | undefined;
      let ricochetLeft: number | undefined;
      let slowOnHit: number | undefined;
      let wetOnHit: number | undefined;
      let splashRadius: number | undefined;
      let knockbackPower: number | undefined;

      if (isCorgi) {
        attackStyle = 'boomerang';
        speed = 470;
        r = 10 * this.bulletScale;
        color = '#FACC15';
        pierce = true; // 왕복 관통 타격
        maxRange = 340;
      } else if (isCat) {
        attackStyle = 'claw';
        speed = 630;
        r = 7.5 * this.bulletScale;
        color = '#FF6B9D';
      } else if (isTyranno) {
        attackStyle = 'fireball';
        speed = 490;
        r = 10.5 * this.bulletScale;
        color = '#EF4444';
        splashRadius = 94;
      } else if (isTricera) {
        attackStyle = 'wave';
        speed = 440;
        r = 16 * this.bulletScale; // 넓은 가로 폭 초승달 파동
        color = '#06B6D4';
        pierce = true;
        knockbackPower = 38;
      } else if (isMochi) {
        attackStyle = 'mochi';
        speed = 445;
        r = 8.5 * this.bulletScale;
        color = '#F472B6';
        ricochetLeft = 1;
        slowOnHit = 1.5;
      } else if (isCloudy) {
        attackStyle = 'feather';
        speed = 430;
        r = 8 * this.bulletScale;
        color = '#38BDF8';
        homing = true;
      } else if (isSpino) {
        // 스피노사우루스: 청록빛 고속 물줄기 창 (관통 + 2초 젖음 디버프)
        attackStyle = 'aquaSpear';
        speed = 610;
        r = 9 * this.bulletScale;
        color = '#06B6D4';
        pierce = true;
        wetOnHit = 2.0;
      }

      this.projectiles.push({
        x: this.muzzleX,
        y: this.muzzleY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r,
        damage: dmg,
        fromPlayer: true,
        color,
        attackStyle,
        returning: false,
        traveled: 0,
        maxRange,
        ricochetLeft,
        slowOnHit,
        wetOnHit,
        splashRadius,
        knockbackPower,
        spinAngle: 0,
        bouncesLeft: hasBounce ? Math.max(2, this.bounceCount) : 0,
        pierce,
        homing,
        freeze: hasFreeze,
        lightning: hasLightning,
        isCrit,
        hitIds: new Set(),
        life: isCorgi ? 2.4 : 1.8,
        trail: [{ x: this.muzzleX, y: this.muzzleY }],
      });
    }

    // 3세트(풀세트): 공격 5회마다 펫 주변 테마 색상 특수 파동 링 연출
    if (this.equippedSetStatus.tier === 3) {
      this.setAttackCounter += 1;
      if (this.setAttackCounter % 5 === 0) {
        this.emitSetPulseRing(92);
      }
    }

    // 세트 패시브: 추적 미사일 지원 (20% 확률, 1.25배 피해)
    if (this.activeSetPassive === 'extra_missile' && Math.random() < 0.2) {
      this.emitSetPulseRing(86);
      this.projectiles.push({
        x: this.muzzleX,
        y: this.muzzleY,
        vx: Math.cos(baseAngle) * 420,
        vy: Math.sin(baseAngle) * 420,
        r: 8,
        damage: Math.round(this.baseAttack * 1.25),
        fromPlayer: true,
        isMissile: true,
        color: '#F97316',
        bouncesLeft: 0,
        pierce: false,
        homing: true,
        freeze: false,
        lightning: false,
        isCrit: false,
        hitIds: new Set(),
        life: 2.2,
        trail: [{ x: this.muzzleX, y: this.muzzleY }],
      });
    }

    playShootSound();
  }

  private updateOrbitals(dt: number) {
    if (this.orbitCount <= 0) return;
    this.orbitAngle += dt * 4.4;
    const orbitR = 54;
    for (let i = 0; i < this.orbitCount; i++) {
      const a = this.orbitAngle + (i * Math.PI * 2) / this.orbitCount;
      const ox = this.px + Math.cos(a) * orbitR;
      const oy = this.py + Math.sin(a) * orbitR;
      for (const e of [...this.enemies]) {
        if (Math.hypot(e.x - ox, e.y - oy) < e.r + 11 && e.hitFlash <= 0) {
          this.applyEnemyDamage(e, Math.round(this.baseAttack * 0.7), false, false);
        }
      }
    }
  }

  private updateEnemies(dt: number) {
    for (const e of [...this.enemies]) {
      if (e.hp <= 0) continue;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.shieldFlash > 0) e.shieldFlash -= dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;
      if (e.wetTimer > 0) e.wetTimer -= dt;

      const slowFactor = e.slowTimer > 0 ? 0.48 : 1.0;
      const dx = this.px - e.x;
      const dy = this.py - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      e.facingLeft = dx < 0;
      e.walkBob += dt * (e.isBoss ? 6 : 9) * slowFactor;

      // 보스 페이즈 전환: 도전의 탑 보스(HP <= 50% 2페이즈) vs 일반 모험 보스(2·3페이즈)
      if (e.isBoss && e.towerBossMeta) {
        if (e.bossPhase < 2 && e.hp <= e.maxHp * 0.5) {
          e.bossPhase = 2;
          e.phase2 = true;
          this.addShake(0.32, 6.5);
          this.showBanner(`🔥 ${e.towerBossMeta.name} 2페이즈 각성!`, 2.2);
          this.skillRings.push({
            x: e.x,
            y: e.y,
            r: e.r,
            maxR: 210,
            color: e.towerBossMeta.fallbackTint,
            accent: e.towerBossMeta.accentColor,
            life: 0.46,
            maxLife: 0.46,
            kind: 'flame',
          });
          this.spawnParticles(e.x, e.y, e.towerBossMeta.fallbackTint, 24, 'star');
        }

        // P12 일시 보호막(3초) 카운트다운 및 종료 시 반격 밀어내기 파동
        if (e.bossShieldTimer && e.bossShieldTimer > 0) {
          e.bossShieldTimer -= dt;
          if (e.bossShieldTimer <= 0) {
            e.bossShieldTimer = 0;
            this.skillRings.push({
              x: e.x,
              y: e.y,
              r: e.r,
              maxR: 185,
              color: '#38BDF8',
              accent: '#E0F2FE',
              life: 0.4,
              maxLife: 0.4,
              kind: 'ring',
            });
            const pDist = Math.hypot(this.px - e.x, this.py - e.y);
            if (pDist <= 185 + this.pr) {
              const pushA = Math.atan2(this.py - e.y, this.px - e.x);
              this.px = Math.max(ARENA.left + this.pr, Math.min(ARENA.right - this.pr, this.px + Math.cos(pushA) * 95));
              this.py = Math.max(ARENA.top + this.pr, Math.min(ARENA.bottom - this.pr, this.py + Math.sin(pushA) * 95));
              this.damagePlayer(Math.round(e.damage * 0.9));
            }
            // B14 2페이즈: 보호막 종료 시 부하 소환 / B15 2페이즈: 360도 탄막 동시 발사
            if (e.bossPhase >= 2 && e.towerBossMeta.id === 'B14') {
              this.summonTowerBossMinions(e, 2, false);
            } else if (e.bossPhase >= 2 && e.towerBossMeta.id === 'B15') {
              for (let i = 0; i < 10; i++) {
                this.spawnEnemyProjectile(e.x, e.y, (i * Math.PI * 2) / 10, 235, e.damage, '#F472B6', false, false);
              }
            }
          }
        }

        // P06 회전 회오리 추격 처리
        if (e.bossWhirlTimer && e.bossWhirlTimer > 0) {
          e.bossWhirlTimer -= dt;
          const whirlSpd = e.speed * 1.65 * slowFactor;
          e.x += (dx / dist) * whirlSpd * dt;
          e.y += (dy / dist) * whirlSpd * dt;
          if (Math.random() < 0.45) {
            this.spawnParticles(e.x, e.y, e.towerBossMeta.accentColor, 2, 'star');
          }
          if (e.bossWhirlTimer <= 0) {
            e.bossWhirlTimer = 0;
            // B10 2페이즈: 회오리 종료 시 원형 탄막 추가
            if (e.bossPhase >= 2 && e.towerBossMeta.id === 'B10') {
              for (let i = 0; i < 10; i++) {
                this.spawnEnemyProjectile(e.x, e.y, (i * Math.PI * 2) / 10, 225, e.damage, '#F97316', false, false);
              }
            }
          }
        }
      } else if (e.isBoss) {
        if (e.bossPhase < 2 && e.hp <= e.maxHp * 0.6) {
          e.bossPhase = 2;
          e.phase2 = true;
          this.addShake(0.35, 7);
          this.showBanner(`🔥 ${this.stageConfig.boss.name} 2페이즈 분노!`, 2.2);
          this.skillRings.push({
            x: e.x,
            y: e.y,
            r: e.r,
            maxR: 220,
            color: '#EF4444',
            accent: '#FCA5A5',
            life: 0.48,
            maxLife: 0.48,
            kind: 'flame',
          });
          this.spawnParticles(e.x, e.y, '#EF4444', 28, 'star');
        } else if (e.bossPhase < 3 && e.hp <= e.maxHp * 0.25) {
          e.bossPhase = 3;
          e.phase2 = true;
          this.addShake(0.4, 8.5);
          this.showBanner(`⚡ ${this.stageConfig.boss.name} 3페이즈 광폭화!!`, 2.5);
          this.skillRings.push({
            x: e.x,
            y: e.y,
            r: e.r,
            maxR: 260,
            color: '#A855F7',
            accent: '#FACC15',
            life: 0.52,
            maxLife: 0.52,
            kind: 'lightning',
          });
          this.spawnParticles(e.x, e.y, '#FACC15', 32, 'star');
          this.spawnParticles(e.x, e.y, '#7C3AED', 22, 'shard');
        }

        // 보스 회전 탄막 스파이럴 연속 발사 처리
        if (e.spiralRemaining > 0) {
          e.spiralTimer -= dt;
          if (e.spiralTimer <= 0) {
            e.spiralTimer = e.bossPhase === 3 ? 0.16 : 0.22;
            e.spiralRemaining -= 1;
            const arms = e.bossPhase === 3 ? 16 : e.bossPhase === 2 ? 12 : 8;
            const pSpd = this.stageConfig.projectileSpeed * (e.bossPhase === 3 ? 1.2 : 1.05);
            for (let i = 0; i < arms; i++) {
              const a = e.spiralAngle + (i * Math.PI * 2) / arms;
              this.spawnEnemyProjectile(e.x, e.y, a, pSpd, e.damage, '#FF6B9D', false, false);
            }
            e.spiralAngle += 0.24;
          }
        }
      }

      // 1) 빨간 예고선 대기 상태 (speedster / boss / 도전의 탑 P01·P02·P05)
      if (e.telegraphTimer > 0) {
        e.telegraphTimer -= dt;
        if (e.telegraphTimer <= 0) {
          if (e.bossJumpTarget) {
            // P02 점프 찍기: 예고 원 위치로 착지 + 충격파
            const jt = e.bossJumpTarget;
            e.bossJumpTarget = null;
            e.x = Math.max(ARENA.left + e.r, Math.min(ARENA.right - e.r, jt.x));
            e.y = Math.max(ARENA.top + e.r, Math.min(ARENA.bottom - e.r, jt.y));
            this.addShake(0.22, 6.5);
            this.skillRings.push({
              x: e.x,
              y: e.y,
              r: 18,
              maxR: 125,
              color: e.color,
              accent: e.accentColor,
              life: 0.36,
              maxLife: 0.36,
              kind: 'ring',
            });
            if (Math.hypot(this.px - e.x, this.py - e.y) <= 125 + this.pr) {
              this.damagePlayer(Math.round(e.damage * 1.1));
            }
            // B06 2페이즈: 점프 찍기 후 방사형 탄막 추가
            if (e.towerBossMeta?.id === 'B06' && e.bossPhase >= 2) {
              for (let i = 0; i < 8; i++) {
                this.spawnEnemyProjectile(e.x, e.y, (i * Math.PI * 2) / 8, 225, e.damage, '#F97316', false, false);
              }
            }
          } else {
            const isB01P2 = e.towerBossMeta?.id === 'B01' && e.bossPhase >= 2;
            const dashSpd = e.isBoss
              ? e.speed * (isB01P2 ? 4.3 : e.bossPhase === 3 ? 4.2 : 3.5)
              : e.isElite
                ? 390
                : 440;
            e.dashVx = Math.cos(e.telegraphAngle) * dashSpd;
            e.dashVy = Math.sin(e.telegraphAngle) * dashSpd;
            e.dashTimer = e.isBoss ? 0.5 : 0.42;
            if (e.isBoss) e.wasBossDashing = true;
            this.spawnParticles(e.x, e.y, '#EF4444', 10, 'shard');
          }
        }
      } else if (e.dashTimer > 0) {
        // 2) 고속 돌진 중
        e.dashTimer -= dt;
        e.x += e.dashVx * dt;
        e.y += e.dashVy * dt;
        if (Math.random() < 0.45) {
          this.particles.push({
            x: e.x,
            y: e.y,
            vx: (Math.random() - 0.5) * 30,
            vy: (Math.random() - 0.5) * 30,
            r: 5,
            color: '#EF4444',
            life: 0.25,
            maxLife: 0.25,
          });
        }
        // 보스 고속 돌진 종료 순간: P05 지그재그 추가 돌진 또는 도착 지점 충격파
        if (e.isBoss && e.dashTimer <= 0 && e.wasBossDashing) {
          e.wasBossDashing = false;
          if (e.bossZigzagLeft && e.bossZigzagLeft > 0) {
            e.bossZigzagLeft -= 1;
            const nextAng = Math.atan2(this.py - e.y, this.px - e.x) + (e.bossZigzagLeft % 2 === 0 ? 0.28 : -0.28);
            e.telegraphAngle = nextAng;
            e.telegraphTimer = 0.38;
          } else {
            this.addShake(0.24, 7.5);
            this.skillRings.push({
              x: e.x,
              y: e.y,
              r: 18,
              maxR: 125,
              color: '#EF4444',
              accent: '#FACC15',
              life: 0.36,
              maxLife: 0.36,
              kind: 'flame',
            });
            this.spawnParticles(e.x, e.y, '#F97316', 18, 'star');
            if (Math.hypot(this.px - e.x, this.py - e.y) <= 125 + this.pr) {
              this.damagePlayer(Math.round(e.damage * 1.1));
            }
            // B11 2페이즈: 지그재그 돌진 직후 반사탄 발사
            if (e.towerBossMeta?.id === 'B11' && e.bossPhase >= 2) {
              const aimA = Math.atan2(this.py - e.y, this.px - e.x);
              for (const off of [-0.35, 0, 0.35]) {
                this.spawnEnemyProjectile(e.x, e.y, aimA + off, 235, e.damage, '#FB7185', false, false, 1, 3.0);
              }
            }
          }
        }
      // 3) 일반 이동 AI (P06 회오리 중에는 위에서 별도 이동)
      } else if (!(e.bossWhirlTimer && e.bossWhirlTimer > 0)) {
        const insideView = this.isEnemyInsideCamera(e, 20);
        const keepDistance = e.pattern === 'missile' || e.pattern === 'shooter3';
        let moveScale = 1.0;
        // 화면 밖에 있는 원거리 적은 사격하지 않고 먼저 플레이어 시야 안으로 다가옴
        if (insideView) {
          if (keepDistance && dist < 210) moveScale = -0.45;
          else if (keepDistance && dist < 300) moveScale = 0.2;
          else if (e.pattern === 'spawner' && dist < 240) moveScale = -0.35;
        } else {
          moveScale = 1.15;
        }

        e.x += (dx / dist) * e.speed * slowFactor * moveScale * dt;
        e.y += (dy / dist) * e.speed * slowFactor * moveScale * dt;
      }

      // 아레나 경계 클램핑
      e.x = Math.max(ARENA.left + e.r, Math.min(ARENA.right - e.r, e.x));
      e.y = Math.max(ARENA.top + e.r, Math.min(ARENA.bottom - e.r, e.y));

      // 플레이어와 접촉 피해
      if (Math.hypot(e.x - this.px, e.y - this.py) < e.r + this.pr - 3) {
        this.damagePlayer(e.damage);
      }

      // 공격 패턴: 원거리 공격 적은 반드시 현재 카메라 뷰포트 안쪽 20px 이내에 완전히 들어왔을 때만 사격!
      const isRangedAttacker =
        e.isBoss ||
        e.pattern === 'missile' ||
        e.pattern === 'shooter3' ||
        e.pattern === 'aoe';
      const canAttackNow = isRangedAttacker
        ? this.isEnemyInsideCamera(e, 20)
        : dist < 560;

      e.attackTimer -= dt * slowFactor;
      if (e.attackTimer <= 0 && canAttackNow) {
        this.fireEnemyPattern(e, Math.atan2(dy, dx));
      }

      // 새끼 소환형(spawner) 및 일반 모험 보스 정예 쫄 소환 (도전의 탑 보스는 P11 패턴으로만 소환)
      if ((e.pattern === 'spawner' || (e.isBoss && !e.towerBossMeta)) && dist < 640) {
        e.spawnTimer -= dt * slowFactor;
        if (e.spawnTimer <= 0) {
          e.spawnTimer = e.isBoss
            ? e.bossPhase === 3
              ? 6.2
              : e.bossPhase === 2
                ? 7.8
                : 9.5
            : 5.2;
          if (this.enemies.length < 40) {
            const spawnCount = e.isBoss ? (e.bossPhase === 3 ? 3 : 2) : 2;
            const elitePool: EnemyPatternType[] = ['speedster', 'shielded', 'toxic'];
            for (let k = 0; k < spawnCount; k++) {
              const ang = Math.random() * Math.PI * 2;
              const sx = Math.max(
                ARENA.left + 30,
                Math.min(ARENA.right - 30, e.x + Math.cos(ang) * 58),
              );
              const sy = Math.max(
                ARENA.top + 30,
                Math.min(ARENA.bottom - 30, e.y + Math.sin(ang) * 58),
              );
              const pat = e.isBoss
                ? elitePool[(k + e.bossPhase) % elitePool.length]
                : 'charger';
              this.enemies.push(this.createEnemy(pat, sx, sy, !e.isBoss));
              this.spawnParticles(sx, sy, '#F472B6', 10, 'star');
            }
          }
        }
      }
    }
  }

  private fireEnemyPattern(e: Enemy, angleToPlayer: number) {
    if (e.isBoss && e.towerBossMeta) {
      this.fireTowerBossPattern(e, angleToPlayer);
      return;
    }

    if (e.isElite && e.elitePattern) {
      this.fireTowerSinglePattern(e, e.elitePattern, angleToPlayer, 1.0, 2.2);
      e.attackTimer = 2.5;
      return;
    }

    const pSpd = this.stageConfig.projectileSpeed;

    if (e.isBoss) {
      const roll = Math.random();
      const phaseRate = e.bossPhase === 3 ? 1.65 : e.bossPhase === 2 ? 1.3 : 1.0;

      // 플레이어 이동 방향 예측 각도
      const leadX = this.px + this.playerVx * 0.35;
      const leadY = this.py + this.playerVy * 0.35;
      const leadAngle = Math.atan2(leadY - e.y, leadX - e.x);

      if (roll < 0.27) {
        // 패턴 1: 회전 탄막 스파이럴 (8~16방향 연속 회전 발사)
        e.spiralAngle = angleToPlayer;
        e.spiralRemaining = e.bossPhase === 3 ? 4 : e.bossPhase === 2 ? 3 : 2;
        e.spiralTimer = 0.02;
      } else if (roll < 0.54) {
        // 패턴 2: 예측 조준 고속 부채꼴 탄막 (5~7발)
        const shots = e.bossPhase === 3 ? 7 : e.bossPhase === 2 ? 6 : 5;
        for (let i = 0; i < shots; i++) {
          const a = leadAngle + (i - (shots - 1) / 2) * 0.19;
          this.spawnEnemyProjectile(
            e.x,
            e.y,
            a,
            pSpd * (e.bossPhase === 3 ? 1.28 : 1.12),
            e.damage,
            '#F97316',
            true,
            e.bossPhase >= 2,
          );
        }
      } else if (roll < 0.77) {
        // 패턴 3: 고속 돌진 + 도착 지점 원형 충격파
        e.telegraphAngle = leadAngle;
        e.telegraphTimer = e.bossPhase === 3 ? 0.34 : e.bossPhase === 2 ? 0.42 : 0.52;
      } else {
        // 패턴 4: 다중 예고 폭격 장판 (3~5개 연달아 폭파)
        const count = e.bossPhase === 3 ? 5 : e.bossPhase === 2 ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const ox = i === 0 ? 0 : (Math.random() - 0.5) * 210;
          const oy = i === 0 ? 0 : (Math.random() - 0.5) * 210;
          this.aoeHazards.push({
            x: Math.max(ARENA.left + 60, Math.min(ARENA.right - 60, leadX + ox)),
            y: Math.max(ARENA.top + 60, Math.min(ARENA.bottom - 60, leadY + oy)),
            r: 62,
            timer: 0.85 + i * 0.12,
            maxTimer: 0.85 + i * 0.12,
            damage: Math.round(e.damage * 1.15),
            triggered: false,
          });
        }
      }

      // 3페이즈 광폭화 시 복합 탄막 추가 발사!
      if (e.bossPhase === 3 && roll >= 0.54) {
        for (let i = 0; i < 8; i++) {
          const a = angleToPlayer + (i * Math.PI * 2) / 8;
          this.spawnEnemyProjectile(e.x, e.y, a, pSpd * 1.05, e.damage, '#A855F7', false, false);
        }
      }

      e.attackTimer = Math.max(0.85, 1.85 / phaseRate);
      return;
    }

    if (e.pattern === 'speedster') {
      // 빨간 예고선 0.5초 후 초고속 돌진
      e.telegraphAngle = angleToPlayer;
      e.telegraphTimer = 0.52;
      e.attackTimer = 2.6 + Math.random() * 0.8;
    } else if (e.pattern === 'missile') {
      // 화염 꼬리 미사일 3발 부채꼴 (스테이지 3 이상부터 미세 유도!)
      const homing = this.stageConfig.level >= 3;
      const spread = 0.26;
      for (const offset of [-spread, 0, spread]) {
        this.spawnEnemyProjectile(
          e.x,
          e.y,
          angleToPlayer + offset,
          pSpd * 0.96,
          e.damage,
          '#F97316',
          true,
          homing,
        );
      }
      e.attackTimer = 2.3 + Math.random() * 0.6;
    } else if (e.pattern === 'shooter3') {
      for (const offset of [-0.28, 0, 0.28]) {
        this.spawnEnemyProjectile(
          e.x,
          e.y,
          angleToPlayer + offset,
          pSpd,
          e.damage,
          '#38BDF8',
          false,
          false,
        );
      }
      e.attackTimer = 2.2 + Math.random() * 0.6;
    } else if (e.pattern === 'aoe') {
      this.aoeHazards.push({
        x: this.px,
        y: this.py,
        r: 48,
        timer: 1.15,
        maxTimer: 1.15,
        damage: e.damage,
        triggered: false,
      });
      e.attackTimer = 3.0 + Math.random() * 0.7;
    } else {
      // charger / shielded / toxic / spawner 가벼운 돌진
      e.dashVx = Math.cos(angleToPlayer) * (e.speed * 2.0);
      e.dashVy = Math.sin(angleToPlayer) * (e.speed * 2.0);
      e.dashTimer = 0.26;
      e.attackTimer = 2.2 + Math.random() * 0.8;
    }
  }

  /** 별빛 도전의 탑 보스 20종 패턴 로테이션 + 4막 공정성(예고 시간 · 확정 딜타임) 적용 */
  private fireTowerBossPattern(e: Enemy, angleToPlayer: number) {
    const meta = e.towerBossMeta;
    if (!meta) return;
    const isB20P2 = meta.id === 'B20' && e.bossPhase >= 2;
    const fairness = getTowerFairness(meta.act, isB20P2);

    let pat: TowerBossPatternId;
    if (e.bossChainPending) {
      pat = e.bossChainPending;
      e.bossChainPending = null;
      this.fireTowerSinglePattern(e, pat, angleToPlayer, fairness.telegraphSec, fairness.recoverySec);
      e.attackTimer = fairness.recoverySec;
      return;
    }

    const idx = e.bossPatternIdx ?? 0;
    pat = meta.patterns[idx % meta.patterns.length];
    e.bossPatternIdx = idx + 1;

    this.fireTowerSinglePattern(e, pat, angleToPlayer, fairness.telegraphSec, fairness.recoverySec);

    // B20 2페이즈: 2개 패턴을 연속으로 연계 후 확정 딜타임 부여
    if (isB20P2 && meta.patterns.length >= 2) {
      e.bossChainPending = meta.patterns[(idx + 1) % meta.patterns.length];
      e.attackTimer = fairness.telegraphSec + 0.55;
    } else {
      // 패턴 실행 후 막별 확정 딜타임(recoverySec) 보장
      e.attackTimer = fairness.telegraphSec + fairness.recoverySec;
    }
  }

  /** 도전의 탑 12종 재사용 패턴 모듈 (P01~P12) */
  private fireTowerSinglePattern(
    e: Enemy,
    pat: TowerBossPatternId,
    angleToPlayer: number,
    telegraphSec: number,
    _recoverySec: number,
  ) {
    const meta = e.towerBossMeta;
    const isP2 = e.bossPhase >= 2;
    const act = meta?.act ?? (this.towerFloorCfg?.act ?? 1);
    const pSpd = 205 + act * 26;
    const col = meta?.fallbackTint ?? e.color;

    switch (pat) {
      case 'P01': {
        // 직선 돌진 (예고 직선)
        e.telegraphAngle = angleToPlayer;
        e.telegraphTimer = telegraphSec;
        break;
      }
      case 'P02': {
        // 점프 찍기 (원형 예고 후 착지 충격파)
        const tx = Math.max(ARENA.left + 80, Math.min(ARENA.right - 80, this.px));
        const ty = Math.max(ARENA.top + 80, Math.min(ARENA.bottom - 80, this.py));
        e.bossJumpTarget = { x: tx, y: ty };
        e.telegraphTimer = telegraphSec;
        this.aoeHazards.push({
          x: tx,
          y: ty,
          r: 72,
          timer: telegraphSec,
          maxTimer: telegraphSec,
          damage: Math.round(e.damage * 1.05),
          triggered: false,
        });
        break;
      }
      case 'P03': {
        // 부채꼴 3~5갈래 탄막 (B02 2P +1발)
        const shots = (act >= 3 ? 5 : act >= 2 ? 4 : 3) + (meta?.id === 'B02' && isP2 ? 1 : 0);
        const spread = 0.22;
        for (let i = 0; i < shots; i++) {
          const a = angleToPlayer + (i - (shots - 1) / 2) * spread;
          this.spawnEnemyProjectile(e.x, e.y, a, pSpd, e.damage, col, false, false);
        }
        break;
      }
      case 'P04': {
        // 다중 예고 낙하 장판 (3~5곳, B03 2P +1곳)
        const count = (act >= 3 ? 5 : act >= 2 ? 4 : 3) + (meta?.id === 'B03' && isP2 ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const ox = i === 0 ? 0 : (Math.random() - 0.5) * 230;
          const oy = i === 0 ? 0 : (Math.random() - 0.5) * 230;
          this.aoeHazards.push({
            x: Math.max(ARENA.left + 64, Math.min(ARENA.right - 64, this.px + ox)),
            y: Math.max(ARENA.top + 64, Math.min(ARENA.bottom - 64, this.py + oy)),
            r: 58,
            timer: telegraphSec + i * 0.1,
            maxTimer: telegraphSec + i * 0.1,
            damage: Math.round(e.damage * 1.05),
            triggered: false,
          });
        }
        break;
      }
      case 'P05': {
        // 지그재그 2연 돌진 (B16 2P 3연 돌진)
        e.bossZigzagLeft = meta?.id === 'B16' && isP2 ? 2 : 1;
        e.telegraphAngle = angleToPlayer;
        e.telegraphTimer = telegraphSec;
        break;
      }
      case 'P06': {
        // 회전 회오리 추격 (1.55초간 빠른 회전 추격)
        e.bossWhirlTimer = isP2 ? 1.85 : 1.5;
        this.spawnParticles(e.x, e.y, col, 14, 'star');
        break;
      }
      case 'P07': {
        // 360도 원형 탄막 (B05/B12 2P 2연 발사)
        const arms = act >= 3 ? 12 : 10;
        const fireRing = (offset: number) => {
          for (let i = 0; i < arms; i++) {
            const a = offset + (i * Math.PI * 2) / arms;
            this.spawnEnemyProjectile(e.x, e.y, a, pSpd * 0.92, e.damage, col, false, false);
          }
        };
        fireRing(angleToPlayer);
        if (isP2 && (meta?.id === 'B05' || meta?.id === 'B12')) {
          fireRing(angleToPlayer + Math.PI / arms);
        }
        break;
      }
      case 'P08': {
        // 벽 반사탄 (테두리 1회 반사, B07 2P +1발)
        const shots = 4 + (meta?.id === 'B07' && isP2 ? 1 : 0);
        for (let i = 0; i < shots; i++) {
          const a = angleToPlayer + (i - (shots - 1) / 2) * 0.34;
          this.spawnEnemyProjectile(e.x, e.y, a, pSpd * 0.96, e.damage, '#FB7185', false, false, 1, 3.6);
        }
        if (meta?.id === 'B17' && isP2) {
          for (const off of [-0.25, 0, 0.25]) {
            this.spawnEnemyProjectile(e.x, e.y, angleToPlayer + off, pSpd * 1.05, e.damage, '#F97316', false, false);
          }
        }
        break;
      }
      case 'P09': {
        // 유도 느린 별탄 (시간 후 소멸, B09 2P +1발)
        const shots = (act >= 3 ? 3 : 2) + (meta?.id === 'B09' && isP2 ? 1 : 0);
        for (let i = 0; i < shots; i++) {
          const a = angleToPlayer + (i - (shots - 1) / 2) * 0.55;
          this.spawnEnemyProjectile(e.x, e.y, a, pSpd * 0.62, e.damage, '#A855F7', true, true, 0, 3.3);
        }
        break;
      }
      case 'P10': {
        // 십자·X자 레이저 빔 (예고선 후 발사, B13 2P 폭 확대, B08/B18 2P 십자+X자 연계)
        const beamWidth = meta?.id === 'B13' && isP2 ? 32 : 22;
        const addCross = (baseAngle: number, delayAdd = 0) => {
          for (let i = 0; i < 4; i++) {
            this.laserBeams.push({
              x: e.x,
              y: e.y,
              angle: baseAngle + (i * Math.PI) / 2,
              length: 760,
              width: beamWidth,
              telegraphTimer: telegraphSec + delayAdd,
              maxTelegraph: telegraphSec + delayAdd,
              activeTimer: 0.45,
              damage: Math.round(e.damage * 1.1),
              hitCooldown: 0,
              color: col,
            });
          }
        };
        const startOffset = ((e.bossPatternIdx ?? 0) % 2) * (Math.PI / 4);
        addCross(startOffset, 0);
        if (isP2 && (meta?.id === 'B08' || meta?.id === 'B18')) {
          addCross(startOffset + Math.PI / 4, 0.55);
        }
        break;
      }
      case 'P11': {
        // 부하 쫄 소환 (2~3마리, B04 2P +1마리, B19 2P 고속 쫄)
        const count = (act >= 3 ? 3 : 2) + (meta?.id === 'B04' && isP2 ? 1 : 0);
        this.summonTowerBossMinions(e, count, meta?.id === 'B19' && isP2);
        break;
      }
      case 'P12': {
        // 일시 보호막(3초 피해 감소) 후 주변 밀어내기 반격 파동
        e.bossShieldTimer = 3.0;
        this.spawnFloatingText(e.x, e.y - e.r - 12, '🛡️ 보호막!', '#38BDF8', '#0E7490', 15);
        this.spawnParticles(e.x, e.y, '#38BDF8', 16, 'star');
        break;
      }
    }
  }

  private summonTowerBossMinions(boss: Enemy, count: number, fast: boolean) {
    const cfg = this.towerFloorCfg;
    if (!cfg) return;
    const roomLeft = Math.max(0, TOWER_MAX_SIMULTANEOUS_MOBS - (this.enemies.length - 1));
    const spawnNum = Math.min(count, roomLeft);
    for (let i = 0; i < spawnNum; i++) {
      const ang = (i * Math.PI * 2) / Math.max(1, spawnNum) + Math.random() * 0.4;
      const sx = Math.max(ARENA.left + 40, Math.min(ARENA.right - 40, boss.x + Math.cos(ang) * 76));
      const sy = Math.max(ARENA.top + 40, Math.min(ARENA.bottom - 40, boss.y + Math.sin(ang) * 76));
      const minion = this.createTowerEnemy(cfg, fast ? 'speedster' : 'charger', sx, sy, false, true);
      if (fast) minion.speed = Math.min(255, minion.speed * 1.2);
      this.enemies.push(minion);
      this.spawnParticles(sx, sy, '#F472B6', 8, 'star');
    }
  }

  private updateLaserBeams(dt: number) {
    const alive: LaserBeam[] = [];
    for (const b of this.laserBeams) {
      if (b.telegraphTimer > 0) {
        b.telegraphTimer -= dt;
        alive.push(b);
      } else if (b.activeTimer > 0) {
        b.activeTimer -= dt;
        if (b.hitCooldown > 0) b.hitCooldown -= dt;
        // 플레이어와 선분(레이저 빔) 간 최단 거리 충돌 판정
        if (b.hitCooldown <= 0) {
          const dx = Math.cos(b.angle);
          const dy = Math.sin(b.angle);
          const px = this.px - b.x;
          const py = this.py - b.y;
          const proj = Math.max(0, Math.min(b.length, px * dx + py * dy));
          const cx = b.x + dx * proj;
          const cy = b.y + dy * proj;
          if (Math.hypot(this.px - cx, this.py - cy) <= b.width * 0.5 + this.pr * 0.75) {
            this.damagePlayer(b.damage);
            b.hitCooldown = 0.45;
          }
        }
        if (b.activeTimer > 0) alive.push(b);
      }
    }
    this.laserBeams = alive;
  }

  private spawnEnemyProjectile(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    color: string,
    isMissile: boolean,
    homing: boolean,
    bouncesLeft = 0,
    lifeOverride?: number,
  ) {
    this.projectiles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: isMissile ? 7.5 : 6,
      damage,
      fromPlayer: false,
      color,
      isMissile,
      bouncesLeft,
      pierce: false,
      homing,
      freeze: false,
      lightning: false,
      isCrit: false,
      hitIds: new Set(),
      life: lifeOverride ?? (isMissile ? 3.2 : 2.6),
      trail: [{ x, y }],
    });
  }

  private updateProjectiles(dt: number) {
    const alive: Projectile[] = [];

    for (const p of this.projectiles) {
      p.life -= dt;
      if (p.life <= 0) continue;

      // 유도 처리 (플레이어 유도 시너지 또는 적 유도 미사일)
      if (p.homing) {
        if (p.fromPlayer && this.enemies.length > 0) {
          let target: Enemy | null = null;
          let best = 360;
          for (const e of this.enemies) {
            if (p.hitIds.has(e.id)) continue;
            const d = Math.hypot(e.x - p.x, e.y - p.y);
            if (d < best) {
              best = d;
              target = e;
            }
          }
          if (target) {
            const curSpd = Math.hypot(p.vx, p.vy);
            const desA = Math.atan2(target.y - p.y, target.x - p.x);
            const curA = Math.atan2(p.vy, p.vx);
            const diff = Math.atan2(Math.sin(desA - curA), Math.cos(desA - curA));
            const nextA =
              curA +
              Math.max(-this.homingTurnRate * dt, Math.min(this.homingTurnRate * dt, diff));
            p.vx = Math.cos(nextA) * curSpd;
            p.vy = Math.sin(nextA) * curSpd;
          }
        } else if (!p.fromPlayer) {
          // 적 미사일 약한 유도
          const curSpd = Math.hypot(p.vx, p.vy);
          const desA = Math.atan2(this.py - p.y, this.px - p.x);
          const curA = Math.atan2(p.vy, p.vx);
          const diff = Math.atan2(Math.sin(desA - curA), Math.cos(desA - curA));
          const nextA = curA + Math.max(-1.4 * dt, Math.min(1.4 * dt, diff));
          p.vx = Math.cos(nextA) * curSpd;
          p.vy = Math.sin(nextA) * curSpd;
        }
      }

      // 코기 부메랑: 최대 사거리 도달 시 플레이어에게 왕복 회수
      if (p.attackStyle === 'boomerang') {
        p.spinAngle = (p.spinAngle ?? 0) + dt * 18;
        const stepDist = Math.hypot(p.vx * dt, p.vy * dt);
        p.traveled = (p.traveled ?? 0) + stepDist;
        if (!p.returning && p.traveled >= (p.maxRange ?? 340)) {
          p.returning = true;
          p.hitIds.clear(); // 되돌아올 때 경로상 적 재타격 허용!
        }
        if (p.returning) {
          const backAng = Math.atan2(this.py - p.y, this.px - p.x);
          p.vx = Math.cos(backAng) * 560;
          p.vy = Math.sin(backAng) * 560;
          if (Math.hypot(this.px - p.x, this.py - p.y) < this.pr + 14) {
            continue; // 회수 완료
          }
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // 발광 꼬리 좌표 기록
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > (p.isMissile ? 8 : 6)) {
        p.trail.shift();
      }

      // 벽 충돌 & 튕김
      let hitWall = false;
      if (p.x - p.r < ARENA.left || p.x + p.r > ARENA.right) {
        if (p.bouncesLeft > 0) {
          p.vx *= -1;
          p.bouncesLeft -= 1;
          p.x = Math.max(ARENA.left + p.r, Math.min(ARENA.right - p.r, p.x));
        } else {
          hitWall = true;
        }
      }
      if (p.y - p.r < ARENA.top || p.y + p.r > ARENA.bottom) {
        if (p.bouncesLeft > 0) {
          p.vy *= -1;
          p.bouncesLeft -= 1;
          p.y = Math.max(ARENA.top + p.r, Math.min(ARENA.bottom - p.r, p.y));
        } else {
          hitWall = true;
        }
      }
      if (hitWall) {
        // 티라노 화염구: 벽 충돌 시에도 화염 스플래시 폭발!
        if (p.fromPlayer && p.splashRadius) {
          this.spawnParticles(p.x, p.y, '#EF4444', 12, 'star');
          this.damageEnemiesInRadius(p.x, p.y, p.splashRadius, Math.round(p.damage * 0.65), '#EF4444');
        } else {
          this.spawnParticles(p.x, p.y, p.color, 4);
        }
        continue;
      }

      // 장애물 충돌 (파괴 가능한 상자는 파괴 시 가끔 하트 드랍)
      let hitObs = false;
      for (const o of [...this.obstacles]) {
        if (p.x > o.x && p.x < o.x + o.w && p.y > o.y && p.y < o.y + o.h) {
          if (o.destructible && p.fromPlayer) {
            o.hp -= p.damage;
            this.spawnParticles(p.x, p.y, '#D97706', 5, 'shard');
            if (o.hp <= 0) {
              this.obstacles = this.obstacles.filter((item) => item.id !== o.id);
              this.spawnParticles(o.x + o.w / 2, o.y + o.h / 2, '#F59E0B', 14, 'shard');
              if (Math.random() < 0.24) {
                this.pickups.push({
                  x: o.x + o.w / 2,
                  y: o.y + o.h / 2,
                  kind: 'heart',
                  isRoomReward: false,
                  bobTime: 0,
                });
              }
            }
          }
          hitObs = true;
          break;
        }
      }
      if (hitObs) continue;

      if (p.fromPlayer) {
        let consumed = false;
        for (const e of [...this.enemies]) {
          if (p.hitIds.has(e.id)) continue;
          if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r) {
            p.hitIds.add(e.id);
            this.applyEnemyDamage(e, p.damage, p.isCrit, p.freeze);
            // 모찌 떡탄: 1.5초 30% 둔화 + 1회 주변 적 도탄(바운스)
            if (p.slowOnHit) {
              e.slowTimer = Math.max(e.slowTimer, p.slowOnHit);
            }
            // 스피노 아쿠아 제트 창: 2초간 '젖음(받는 피해 +15%)' 디버프 + 물보라/거품 파티클
            if (p.wetOnHit) {
              e.wetTimer = Math.max(e.wetTimer, p.wetOnHit);
              this.spawnParticles(e.x, e.y, '#22D3EE', 7, 'circle');
            }
            if (p.splashRadius) {
              // 티라노 화염구 스플래시 광역 폭발
              this.spawnParticles(e.x, e.y, '#EF4444', 14, 'star');
              this.damageEnemiesInRadius(e.x, e.y, p.splashRadius, Math.round(p.damage * 0.65), '#F97316');
            }
            if (p.knockbackPower && !e.isBoss) {
              // 트리케라 초승달 파동 강넉백
              const ka = Math.atan2(e.y - this.py, e.x - this.px);
              e.x = Math.max(ARENA.left + e.r, Math.min(ARENA.right - e.r, e.x + Math.cos(ka) * p.knockbackPower));
              e.y = Math.max(ARENA.top + e.r, Math.min(ARENA.bottom - e.r, e.y + Math.sin(ka) * p.knockbackPower));
            }
            if (p.ricochetLeft && p.ricochetLeft > 0) {
              let nextTarget: Enemy | null = null;
              let bestD = 260;
              for (const other of this.enemies) {
                if (p.hitIds.has(other.id)) continue;
                const d = Math.hypot(other.x - e.x, other.y - e.y);
                if (d < bestD) {
                  bestD = d;
                  nextTarget = other;
                }
              }
              if (nextTarget) {
                p.ricochetLeft -= 1;
                const spd = Math.hypot(p.vx, p.vy);
                const na = Math.atan2(nextTarget.y - p.y, nextTarget.x - p.x);
                p.vx = Math.cos(na) * spd;
                p.vy = Math.sin(na) * spd;
                this.spawnParticles(e.x, e.y, '#F472B6', 8, 'star');
                break; // 소멸하지 않고 도탄 지속!
              }
            }
            if (p.lightning) {
              this.triggerChainLightning(e, Math.round(p.damage * this.lightningDmgMult));
            }
            // 시너지: 폭발 별탄
            if (this.explosiveRatio > 0) {
              this.spawnParticles(e.x, e.y, '#F97316', 10, 'star');
              this.damageEnemiesInRadius(e.x, e.y, 95, Math.round(p.damage * this.explosiveRatio), '#F97316');
            }
            // 시너지: 분산 파편탄 (원본 탄환만 분열)
            if (this.splitCount > 0 && p.r >= 6) {
              for (let s = 0; s < this.splitCount; s++) {
                const sa = (s * Math.PI * 2) / this.splitCount + Math.random() * 0.4;
                this.projectiles.push({
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(sa) * 380,
                  vy: Math.sin(sa) * 380,
                  r: 4.5,
                  damage: Math.round(p.damage * 0.55),
                  fromPlayer: true,
                  color: '#FACC15',
                  bouncesLeft: 0,
                  pierce: false,
                  homing: false,
                  freeze: false,
                  lightning: false,
                  isCrit: false,
                  hitIds: new Set([e.id]),
                  life: 0.7,
                  trail: [{ x: e.x, y: e.y }],
                });
              }
            }
            // 시너지: 넉백 충격파
            if (this.knockbackForce > 0 && !e.isBoss) {
              const ka = Math.atan2(e.y - this.py, e.x - this.px);
              e.x = Math.max(ARENA.left + e.r, Math.min(ARENA.right - e.r, e.x + Math.cos(ka) * this.knockbackForce));
              e.y = Math.max(ARENA.top + e.r, Math.min(ARENA.bottom - e.r, e.y + Math.sin(ka) * this.knockbackForce));
            }
            // 세트 패시브: 별빛 운석 소환 (15% 확률)
            if (this.activeSetPassive === 'star_meteor' && Math.random() < 0.15) {
              this.spawnParticles(e.x, e.y, '#FFCE31', 18, 'star');
              this.addShake(0.12, 4);
              this.damageEnemiesInRadius(e.x, e.y, 120, Math.round(this.baseAttack * 2.2), '#FFCE31');
            }
            // 세트 패시브: 흡혈 별빛 송곳니 (12% 확률 +4 HP)
            if (this.activeSetPassive === 'vampire_fang' && Math.random() < 0.12) {
              this.hp = Math.min(this.maxHp, this.hp + 4);
            }
            if (!p.pierce) {
              consumed = true;
              break;
            }
          }
        }
        if (!consumed) alive.push(p);
      } else {
        if (Math.hypot(this.px - p.x, this.py - p.y) < this.pr + p.r - 2) {
          this.damagePlayer(p.damage);
          this.spawnParticles(p.x, p.y, p.color, 6);
        } else {
          alive.push(p);
        }
      }
    }

    this.projectiles = alive;
  }

  private triggerChainLightning(origin: Enemy, damage: number) {
    let bounced = 0;
    for (const other of [...this.enemies]) {
      if (other.id === origin.id || bounced >= this.lightningChains) continue;
      if (Math.hypot(other.x - origin.x, other.y - origin.y) <= 210) {
        this.lightningArcs.push({
          x1: origin.x,
          y1: origin.y,
          x2: other.x,
          y2: other.y,
          life: 0.22,
        });
        this.applyEnemyDamage(other, damage, false, false);
        bounced += 1;
      }
    }
  }

  private applyEnemyDamage(e: Enemy, damage: number, isCrit: boolean, freeze: boolean) {
    // 횟수 쉴드형(shielded) 쉴드 차감 로직
    if (e.shieldHits > 0) {
      e.shieldHits -= 1;
      e.shieldFlash = 0.2;
      playHitSound();
      if (e.shieldHits > 0) {
        this.spawnFloatingText(e.x, e.y - e.r - 8, 'BLOCK', '#22D3EE', '#0E7490', 13);
        this.spawnParticles(e.x, e.y, '#22D3EE', 6, 'shard');
      } else {
        // 쉴드 산산조각 파괴!
        this.addShake(0.18, 5);
        this.spawnFloatingText(e.x, e.y - e.r - 12, 'BREAK!', '#38BDF8', '#1E3A8A', 16);
        this.spawnParticles(e.x, e.y, '#38BDF8', 20, 'shard');
      }
      return;
    }

    const bossMult =
      e.isBoss && this.activeSetPassive === 'boss_slayer' ? 1.25 : 1.0;
    const wetMult = e.wetTimer > 0 ? 1.22 : 1.0;
    const shieldMult = e.bossShieldTimer && e.bossShieldTimer > 0 ? 0.45 : 1.0;
    const finalDamage = Math.max(1, Math.round(damage * bossMult * wetMult * shieldMult));

    e.hp -= finalDamage;
    e.hitFlash = 0.07;
    if (freeze) e.slowTimer = Math.max(e.slowTimer, this.freezeDuration);
    playHitSound();

    // 플로팅 데미지 숫자
    if (isCrit) {
      this.spawnFloatingText(
        e.x + (Math.random() - 0.5) * 14,
        e.y - e.r - 8,
        `★${finalDamage}!`,
        '#FACC15',
        '#3D2314',
        19,
      );
      this.addShake(0.12, 3.2);
    } else {
      this.spawnFloatingText(
        e.x + (Math.random() - 0.5) * 12,
        e.y - e.r - 4,
        `${finalDamage}`,
        '#FFFFFF',
        INK,
        13,
      );
    }

    const hitBurstColor =
      this.equippedSetStatus.tier === 3 && this.equippedSetStatus.visual
        ? isCrit
          ? this.equippedSetStatus.visual.secondary
          : this.equippedSetStatus.visual.primary
        : isCrit
          ? '#FACC15'
          : '#FFFFFF';
    this.spawnParticles(e.x, e.y, hitBurstColor, isCrit ? 9 : 4, 'star');

    // 스킬 게이지 충전
    this.skillCharge = Math.min(100, this.skillCharge + 4.5 * this.skillChargeRate);

    if (e.hp <= 0) {
      this.onEnemyKilled(e);
    }
  }

  private onEnemyKilled(e: Enemy) {
    this.enemies = this.enemies.filter((item) => item.id !== e.id);
    if (this.mode === 'tower') {
      this.towerMonstersKilled += 1;
    }
    this.spawnParticles(e.x, e.y, e.color, e.isBoss ? 36 : 16, 'star');
    this.spawnParticles(e.x, e.y, '#FFCE31', e.isBoss ? 18 : 6, 'shard');

    if (this.healOnKill > 0) {
      this.hp = Math.min(this.maxHp, this.hp + this.healOnKill);
      this.spawnFloatingText(this.px, this.py - 24, `+${this.healOnKill}`, '#4ADE80', '#14532D', 12);
    }
    // 세트 패시브: 적 처치 시 최대 체력 3% 회복
    if (this.activeSetPassive === 'kill_heal_pct') {
      const h = Math.max(2, Math.round(this.maxHp * 0.03));
      this.hp = Math.min(this.maxHp, this.hp + h);
      this.spawnFloatingText(this.px, this.py - 28, `+${h}`, '#4ADE80', '#14532D', 12);
      this.emitSetPulseRing(82);
    }
    // 시너지: 아군 독구름 장판 생성
    if (this.allyToxicDuration > 0) {
      this.toxicClouds.push({
        x: e.x,
        y: e.y,
        r: 76,
        life: this.allyToxicDuration,
        maxLife: this.allyToxicDuration,
        damage: Math.max(8, Math.round(this.baseAttack * 0.55)),
        tickTimer: 0.2,
        bubblePhase: 0,
        fromPlayer: true,
      });
    }

    // 사망 독구름형(toxic): 4.5초간 보글보글 독구름 장판 생성!
    if (e.pattern === 'toxic') {
      this.toxicClouds.push({
        x: e.x,
        y: e.y,
        r: 72,
        life: 4.6,
        maxLife: 4.6,
        damage: Math.max(6, Math.round(e.damage * 0.55)),
        tickTimer: 0.15,
        bubblePhase: 0,
      });
      this.spawnParticles(e.x, e.y, '#A855F7', 16, 'circle');
    }

    // 새끼 소환형(spawner): 사망 시 미니 몹 2~3마리 추가 소환
    if (e.pattern === 'spawner' && this.enemies.length < 44) {
      const count = 2 + (Math.random() < 0.45 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const ang = (i * Math.PI * 2) / count + Math.random() * 0.5;
        const sx = Math.max(ARENA.left + 28, Math.min(ARENA.right - 28, e.x + Math.cos(ang) * 28));
        const sy = Math.max(ARENA.top + 28, Math.min(ARENA.bottom - 28, e.y + Math.sin(ang) * 28));
        this.enemies.push(this.createEnemy('charger', sx, sy, true));
      }
    }

    // 일반 몹 처치 시 가끔 하트 드랍
    if (!e.isBoss && Math.random() < 0.09) {
      this.pickups.push({
        x: e.x,
        y: e.y,
        kind: 'heart',
        isRoomReward: false,
        bobTime: 0,
      });
    }

    if (e.isBoss) {
      this.addShake(0.42, 8.5);
      this.enemies = [];
      this.pendingWaveSpawns = 0;
      this.aoeHazards = [];
      this.laserBeams = [];
      playBossClearFanfare();

      if (this.mode === 'tower') {
        if (e.towerBossMeta && !this.towerDefeatedBossIds.includes(e.towerBossMeta.id)) {
          this.towerDefeatedBossIds.push(e.towerBossMeta.id);
        }
        this.towerBossesDefeatedInRun += 1;
        this.towerHighestBossFloor = Math.max(this.towerHighestBossFloor, this.towerFloor);
        this.towerHighestClearedFloor = Math.max(this.towerHighestClearedFloor, this.towerFloor);

        // 100층 완주!
        if (this.towerFloor >= TOWER_MAX_FLOOR) {
          this.ended = true;
          this.emitHud();
          window.setTimeout(() => {
            this.config.onBattleEnd({
              mode: 'tower',
              victory: true,
              stageLevel: this.stageConfig.level,
              droppedGears: [],
              roomsCleared: Math.max(1, this.towerHighestClearedFloor - this.towerStartFloor + 1),
              towerStartFloor: this.towerStartFloor,
              towerHighestClearedFloor: this.towerHighestClearedFloor,
              towerHighestBossFloor: this.towerHighestBossFloor,
              towerDefeatedBossIds: [...this.towerDefeatedBossIds],
              towerMonstersKilled: this.towerMonstersKilled,
            });
          }, 650);
          return;
        }

        // 5의 배수 보스 층 돌파 (5~95층) → A안 정책에 따라 중간 장비 드롭 없이 다음 층 포털 + 카드 선택 여부 판정
        this.roomCleared = true;
        this.openTowerNextFloorPortal();
        const offerCard = shouldOfferTowerCardOnFloorClear({
          startFloor: this.towerStartFloor,
          clearedFloor: this.towerFloor,
          bossesDefeatedInRun: this.towerBossesDefeatedInRun,
          cardsOfferedSoFar: this.towerCardsOffered,
        });
        if (offerCard) {
          this.towerCardsOffered += 1;
          this.waitingForSynergy = true;
          this.paused = true;
          this.emitHud();
          this.config.onRequestSynergy(rollSynergyChoices(3));
        } else {
          this.doorOpen = true;
          if (this.portal) this.portal.active = true;
          this.showBanner(`🏆 ${this.towerFloor}층 보스 돌파! ${this.towerFloor + 1}층 포털이 열렸어요!`, 2.6);
          this.emitHud();
        }
        return;
      }

      // 일반 모험: 보스 처치 시 장비 1~2개 확정 드랍 (기존 로직 보존)
      const bossDropCount = Math.random() < 0.45 ? 2 : 1;
      for (let i = 0; i < bossDropCount; i++) {
        this.droppedGears.push(rollRandomGear(this.stageConfig.level, true));
      }
      this.ended = true;
      this.emitHud();
      window.setTimeout(() => {
        this.config.onBattleEnd({
          mode: 'adventure',
          victory: true,
          stageLevel: this.stageConfig.level,
          droppedGears: this.droppedGears,
          roomsCleared: 4,
        });
      }, 650);
    }
  }

  private damagePlayer(rawDmg: number, isToxic = false) {
    if (this.invulnTimer > 0 || this.ended) return;
    if (isToxic && this.activeSetPassive === 'toxic_immune') return;

    // 세트 패시브: 피격 시 3초 무적 보호막 (쿨타임 15초)
    if (this.activeSetPassive === 'invuln_shield' && this.invulnShieldCd <= 0) {
      this.invulnShieldCd = 15;
      this.invulnTimer = 3.0;
      this.spawnFloatingText(this.px, this.py - 30, '절대 방벽 3초!', '#38BDF8', '#1E3A8A', 15);
      this.spawnParticles(this.px, this.py, '#38BDF8', 18, 'star');
      this.emitSetPulseRing(115);
      playHitSound();
      this.emitHud();
      return;
    }

    if (!isToxic && this.shieldCharges > 0) {
      this.shieldCharges -= 1;
      this.invulnTimer = 0.65;
      this.spawnFloatingText(this.px, this.py - 26, 'SHIELD', '#38BDF8', '#1E3A8A', 14);
      this.spawnParticles(this.px, this.py, '#38BDF8', 14, 'shard');
      playHitSound();
      this.emitHud();
      return;
    }

    this.hp = Math.max(0, this.hp - rawDmg);
    this.invulnTimer = isToxic ? 0.35 : 0.72;
    this.addShake(0.16, isToxic ? 3 : 6);
    this.spawnFloatingText(
      this.px,
      this.py - 24,
      `-${rawDmg}`,
      isToxic ? '#C084FC' : '#EF4444',
      '#2B2338',
      15,
    );
    this.spawnParticles(this.px, this.py, isToxic ? '#A855F7' : '#EF4444', 10);
    playHitSound();
    this.emitHud();

    if (this.hp <= 0) {
      this.ended = true;
      window.setTimeout(() => {
        if (this.mode === 'tower') {
          this.config.onBattleEnd({
            mode: 'tower',
            victory: false,
            stageLevel: this.stageConfig.level,
            droppedGears: [],
            roomsCleared: Math.max(0, this.towerHighestClearedFloor - this.towerStartFloor + 1),
            towerStartFloor: this.towerStartFloor,
            towerHighestClearedFloor: this.towerHighestClearedFloor,
            towerHighestBossFloor: this.towerHighestBossFloor,
            towerDefeatedBossIds: [...this.towerDefeatedBossIds],
            towerMonstersKilled: this.towerMonstersKilled,
          });
        } else {
          this.config.onBattleEnd({
            mode: 'adventure',
            victory: false,
            stageLevel: this.stageConfig.level,
            droppedGears: this.droppedGears,
            roomsCleared: this.roomIndex - 1,
          });
        }
      }, 450);
    }
  }

  private updateAoeHazards(dt: number) {
    const remaining: AoeHazard[] = [];
    for (const h of this.aoeHazards) {
      h.timer -= dt;
      if (h.timer <= 0 && !h.triggered) {
        h.triggered = true;
        this.spawnParticles(h.x, h.y, '#EF4444', 18, 'star');
        this.addShake(0.14, 5);
        if (Math.hypot(this.px - h.x, this.py - h.y) <= h.r + this.pr * 0.7) {
          this.damagePlayer(h.damage);
        }
      } else if (h.timer > 0) {
        remaining.push(h);
      }
    }
    this.aoeHazards = remaining;
  }

  private updateToxicClouds(dt: number) {
    const alive: ToxicCloud[] = [];
    this.inToxicBoost = false;
    for (const c of this.toxicClouds) {
      c.life -= dt;
      c.bubblePhase += dt * 5;
      if (c.life <= 0) continue;

      if (c.fromPlayer) {
        c.tickTimer -= dt;
        if (c.tickTimer <= 0) {
          c.tickTimer = c.isWhirlpool ? 0.35 : 0.45;
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x - c.x, e.y - c.y) <= c.r + e.r) {
              if (c.isWhirlpool) {
                e.slowTimer = Math.max(e.slowTimer, 0.8);
                e.wetTimer = Math.max(e.wetTimer, 1.5);
              }
              this.applyEnemyDamage(e, c.damage, false, false);
            }
          }
        }
      } else if (Math.hypot(this.px - c.x, this.py - c.y) <= c.r + this.pr * 0.6) {
        if (this.activeSetPassive === 'toxic_immune') {
          this.inToxicBoost = true;
        } else {
          c.tickTimer -= dt;
          if (c.tickTimer <= 0) {
            c.tickTimer = 0.42;
            this.damagePlayer(c.damage, true);
          }
        }
      }
      alive.push(c);
    }
    this.toxicClouds = alive;
  }

  private updatePickups(dt: number) {
    const remaining: RoomPickup[] = [];
    for (const pk of this.pickups) {
      pk.bobTime += dt * 5;
      if (Math.hypot(this.px - pk.x, this.py - pk.y) < this.pr + 26) {
        playLootSound();
        if (pk.kind === 'heart') {
          const heal = Math.round(this.maxHp * 0.16);
          this.hp = Math.min(this.maxHp, this.hp + heal);
          this.spawnFloatingText(this.px, this.py - 24, `+${heal}`, '#4ADE80', '#14532D', 15);
          this.spawnParticles(pk.x, pk.y, '#FB7185', 10, 'star');
        } else {
          const gear = pk.previewGear ?? rollRandomGear(this.stageConfig.level, false);
          this.droppedGears.push(gear);
          const beamCol = LOOT_RARITY_BEAM[gear.rarity]?.ring ?? '#FFCE31';
          this.spawnParticles(pk.x, pk.y, beamCol, 18, 'star');
          this.showBanner(`🎁 장비 획득: ${gear.name}!`, 1.8);
        }
        this.emitHud();
      } else {
        remaining.push(pk);
      }
    }
    this.pickups = remaining;
  }

  private updateParticles(dt: number) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const pt of this.setTrailParticles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
    }
    this.setTrailParticles = this.setTrailParticles.filter((p) => p.life > 0);

    for (const arc of this.lightningArcs) arc.life -= dt;
    this.lightningArcs = this.lightningArcs.filter((a) => a.life > 0);
  }

  private updateFloatingTexts(dt: number) {
    for (const ft of this.floatingTexts) {
      ft.y += ft.vy * dt;
      ft.life -= dt;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
  }

  private updateSkillRings(dt: number) {
    for (const sr of this.skillRings) {
      sr.life -= dt;
      const p = 1 - Math.max(0, sr.life / sr.maxLife);
      sr.r = sr.maxR * p;
    }
    this.skillRings = this.skillRings.filter((sr) => sr.life > 0);
  }

  private spawnParticles(
    x: number,
    y: number,
    color: string,
    count: number,
    shape: 'circle' | 'shard' | 'star' | 'heart' = 'circle',
  ) {
    const remaining = Math.max(0, MAX_COMBAT_PARTICLES - this.particles.length);
    const actualCount = Math.min(count, remaining);
    for (let i = 0; i < actualCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 165;
      const maxLife = 0.26 + Math.random() * 0.28;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 3 + Math.random() * 4.5,
        color,
        life: maxLife,
        maxLife,
        shape,
      });
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    stroke: string,
    size: number,
  ) {
    this.floatingTexts.push({
      x,
      y,
      vy: -48,
      text,
      color,
      stroke,
      size,
      life: 0.72,
      maxLife: 0.72,
    });
  }

  private openTowerNextFloorPortal() {
    const preferUp = this.py - 155 >= ARENA.top + 80;
    const baseY = preferUp
      ? this.py - 155
      : Math.min(ARENA.bottom - 90, this.py + 155);
    const centerX = Math.max(
      ARENA.left + 120,
      Math.min(ARENA.right - 120, this.px),
    );
    this.portal = {
      x: centerX,
      y: baseY,
      r: 36,
      active: false,
      pulse: 0,
    };
  }

  private checkRoomClear() {
    if (this.mode === 'tower') {
      if (
        this.roomCleared ||
        this.towerFloorCfg?.rhythm === 'boss' ||
        this.enemies.length > 0 ||
        this.pendingWaveSpawns > 0
      ) {
        return;
      }
      this.roomCleared = true;
      this.towerHighestClearedFloor = Math.max(this.towerHighestClearedFloor, this.towerFloor);
      this.openTowerNextFloorPortal();

      const offerCard = shouldOfferTowerCardOnFloorClear({
        startFloor: this.towerStartFloor,
        clearedFloor: this.towerFloor,
        bossesDefeatedInRun: this.towerBossesDefeatedInRun,
        cardsOfferedSoFar: this.towerCardsOffered,
      });
      if (offerCard) {
        this.towerCardsOffered += 1;
        this.waitingForSynergy = true;
        this.paused = true;
        this.emitHud();
        this.config.onRequestSynergy(rollSynergyChoices(3));
      } else {
        this.doorOpen = true;
        if (this.portal) this.portal.active = true;
        this.showBanner(`✨ ${this.towerFloor}층 클리어! ${this.towerFloor + 1}층 포털이 열렸어요!`, 2.2);
        this.emitHud();
      }
      return;
    }

    if (
      this.roomCleared ||
      this.roomIndex === 4 ||
      this.enemies.length > 0 ||
      this.pendingWaveSpawns > 0
    ) {
      return;
    }
    this.roomCleared = true;

    // 방 클리어 시 현재 플레이어 위치 바로 근처(위쪽 155px, 벽 클램핑)에 보상 상자 + 다음 방 이동 포털 소환
    const preferUp = this.py - 155 >= ARENA.top + 80;
    const baseY = preferUp
      ? this.py - 155
      : Math.min(ARENA.bottom - 90, this.py + 155);
    const centerX = Math.max(
      ARENA.left + 120,
      Math.min(ARENA.right - 120, this.px),
    );

    // 보상 상자(왼쪽)와 빛나는 차원문 포털(오른쪽)을 바로 옆에 배치해 1~2초 만에 이동 가능
    // (장비 획득 확률은 rollRandomGear 동일 유지, 상자 드롭 시점 등급별 빛기둥 표시)
    const previewGear = rollRandomGear(this.stageConfig.level, false);
    this.pickups.push({
      x: centerX - 48,
      y: baseY,
      kind: 'gear',
      isRoomReward: true,
      bobTime: 0,
      previewGear,
    });
    this.portal = {
      x: centerX + 48,
      y: baseY,
      r: 34,
      active: false,
      pulse: 0,
    };

    // 등급 포함 시너지 카드 3택 팝업 요청
    const choices: SynergyCardOffer[] = rollSynergyChoices(3);
    this.waitingForSynergy = true;
    this.paused = true;
    this.emitHud();
    this.config.onRequestSynergy(choices);
  }

  private emitHud() {
    const boss = this.enemies.find((e) => e.isBoss);
    const setVisual = this.equippedSetStatus.visual;
    this.config.onHudUpdate({
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      shieldCharges: this.shieldCharges,
      roomIndex: this.mode === 'tower' ? this.towerFloor : this.roomIndex,
      totalRooms: this.mode === 'tower' ? TOWER_MAX_FLOOR : 4,
      skillCharge: Math.floor(this.skillCharge),
      dashCooldownRatio: this.dashCooldown / this.dashMaxCooldown,
      bossName: boss
        ? boss.towerBossMeta
          ? `${boss.towerBossMeta.floor}F · ${boss.towerBossMeta.name}`
          : this.stageConfig.boss.name
        : null,
      bossHp: boss ? Math.max(0, Math.ceil(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      bossPhase2: boss ? boss.bossPhase >= 2 : false,
      bossPhase: boss ? boss.bossPhase : 1,
      doorOpen: this.doorOpen,
      enemiesLeft: this.enemies.length + this.pendingWaveSpawns,
      activeSynergies: [...this.synergies],
      lootCount: this.droppedGears.length,
      bannerText: this.bannerText,
      activeSetTier: this.equippedSetStatus.tier,
      activeSetName: this.equippedSetStatus.setMeta?.name ?? null,
      activeSetIcon: setVisual ? setVisual.icon : null,
      activeSetColor: setVisual ? setVisual.primary : null,
      mode: this.mode,
      towerFloor: this.towerFloor,
      towerStartFloor: this.towerStartFloor,
      towerCardsRemaining:
        this.mode === 'tower'
          ? Math.max(0, TOWER_MAX_CARD_PICKS - this.towerCardsOffered)
          : 0,
      towerHighestClearedFloor: this.towerHighestClearedFloor,
      towerHighestBossFloor: this.towerHighestBossFloor,
      towerMonstersKilled: this.towerMonstersKilled,
    });
  }

  /** 몬스터 본체가 현재 카메라 줌 아웃 뷰포트 안쪽(여백 inset px)에 완전히 들어와 있는지 검사 */
  private isEnemyInsideCamera(e: Enemy, inset = 20): boolean {
    const worldInset = inset / CAMERA_ZOOM;
    return (
      e.x - e.r >= this.camX + worldInset &&
      e.x + e.r <= this.camX + VISIBLE_W - worldInset &&
      e.y - e.r >= this.camY + worldInset &&
      e.y + e.r <= this.camY + VISIBLE_H - worldInset
    );
  }

  private isVisible(x: number, y: number, margin = 90): boolean {
    return (
      x + margin >= this.camX &&
      x - margin <= this.camX + VISIBLE_W &&
      y + margin >= this.camY &&
      y - margin <= this.camY + VISIBLE_H
    );
  }

  // ===================== 60fps 2D 카툰 렌더링 =====================
  private render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    // 부드러운 감속 보간 화면 흔들림 오프셋 (micro-shake)
    const shakeDecay =
      this.shakeTime > 0 && this.shakeDuration > 0
        ? Math.min(1, this.shakeTime / this.shakeDuration)
        : 0;
    const shakeAmp = this.shakeIntensity * shakeDecay;
    const shakeX = shakeAmp > 0.05 ? (Math.random() - 0.5) * 2 * shakeAmp : 0;
    const shakeY = shakeAmp > 0.05 ? (Math.random() - 0.5) * 2 * shakeAmp : 0;

    ctx.save();
    // 줌 아웃 변환 적용 (월드 요소만 축소, HUD/미니맵은 1.0 유지)
    ctx.scale(CAMERA_ZOOM, CAMERA_ZOOM);
    ctx.translate(-Math.round(this.camX + shakeX), -Math.round(this.camY + shakeY));

    this.drawArenaWorld(ctx);
    this.propsLayer.drawFloorCalmingWash(ctx, ARENA);
    this.propsLayer.drawProps(ctx, this.worldTime, (x, y, m) =>
      this.isVisible(x, y, m),
    );
    this.drawToxicClouds(ctx);
    this.drawAoeHazards(ctx);
    this.drawLaserBeams(ctx);
    this.drawSkillRings(ctx);
    this.drawObstacles(ctx);
    this.drawPortal(ctx);
    this.drawPickups(ctx);
    this.drawEnemies(ctx);
    this.drawSetTrailParticles(ctx);
    this.drawPlayer(ctx);
    this.drawOrbitals(ctx);
    this.drawProjectiles(ctx);
    this.drawLightningArcs(ctx);
    this.drawParticles(ctx);
    // 현재 테마 부유 환경 파티클 (상한 24개, 저성능 시 자동 절반 축소)
    const perfScale = this.smoothDt > 0.036 ? 0.5 : 1.0;
    this.themeRenderer.drawAmbience(
      ctx,
      {
        arena: ARENA,
        door: DOOR,
        camX: this.camX,
        camY: this.camY,
        visibleW: VISIBLE_W,
        visibleH: VISIBLE_H,
        doorOpen: this.doorOpen,
        ink: INK,
        time: this.worldTime,
        isVisible: (x, y, m) => this.isVisible(x, y, m),
      },
      this.paused || this.ended ? 0 : this.lastStepDt,
      perfScale,
    );
    this.drawFloatingTexts(ctx);

    ctx.restore();

    // 스킬 화면 플래시 (과도한 눈부심 방지: 최대 알파 0.22)
    if (this.skillFlashTimer > 0) {
      ctx.fillStyle = `rgba(255, 232, 130, ${Math.min(0.22, this.skillFlashTimer * 0.4)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // 스크린 공간 HUD: 화면 외곽 방향 화살표 + 우상단 반투명 레이더 미니맵
    this.drawOffscreenIndicators(ctx);
    this.drawMinimap(ctx);
  }

  private drawArenaWorld(ctx: CanvasRenderingContext2D) {
    this.themeRenderer.drawWorld(ctx, {
      arena: ARENA,
      door: DOOR,
      camX: this.camX,
      camY: this.camY,
      visibleW: VISIBLE_W,
      visibleH: VISIBLE_H,
      doorOpen: this.doorOpen,
      ink: INK,
      time: this.worldTime,
      isVisible: (x, y, m) => this.isVisible(x, y, m),
    });
  }

  private drawToxicClouds(ctx: CanvasRenderingContext2D) {
    for (const c of this.toxicClouds) {
      if (!this.isVisible(c.x, c.y, c.r + 30)) continue;
      const alpha = Math.min(1, c.life / 1.0);
      ctx.save();
      ctx.globalAlpha = 0.55 * alpha;
      const grad = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, c.r);
      if (c.isWhirlpool) {
        grad.addColorStop(0, '#06B6D4');
        grad.addColorStop(0.65, '#38BDF8');
        grad.addColorStop(1, 'rgba(6, 182, 212, 0)');
      } else {
        grad.addColorStop(0, '#A855F7');
        grad.addColorStop(0.65, '#84CC16');
        grad.addColorStop(1, 'rgba(132, 204, 22, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();

      // 소용돌이 물결 회전 링
      if (c.isWhirlpool) {
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 10]);
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.bubblePhase * 0.7);
        ctx.beginPath();
        ctx.arc(0, 0, c.r * 0.65, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        ctx.setLineDash([]);
      }

      // 보글보글 독 기포
      ctx.globalAlpha = 0.85 * alpha;
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI * 2) / 6 + c.bubblePhase * 0.25;
        const dist = (c.r * 0.58) * ((Math.sin(c.bubblePhase + i * 1.4) + 1) / 2);
        const bx = c.x + Math.cos(ang) * dist;
        const by = c.y + Math.sin(ang) * dist;
        const br = 4 + ((i + Math.floor(c.bubblePhase)) % 4);
        ctx.fillStyle = i % 2 === 0 ? '#D8B4FE' : '#BEF264';
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawAoeHazards(ctx: CanvasRenderingContext2D) {
    for (const h of this.aoeHazards) {
      if (!this.isVisible(h.x, h.y, h.r + 20)) continue;
      const progress = 1 - h.timer / h.maxTimer;
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r * progress, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawLaserBeams(ctx: CanvasRenderingContext2D) {
    for (const b of this.laserBeams) {
      const ex = b.x + Math.cos(b.angle) * b.length;
      const ey = b.y + Math.sin(b.angle) * b.length;
      ctx.save();
      if (b.telegraphTimer > 0) {
        const progress = 1 - b.telegraphTimer / Math.max(0.05, b.maxTelegraph);
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.35 + progress * 0.5})`;
        ctx.lineWidth = Math.max(4, b.width * 0.35);
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.lineCap = 'round';
        ctx.strokeStyle = b.color;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = b.width * 1.45;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = b.width * 0.45;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawSetTrailParticles(ctx: CanvasRenderingContext2D) {
    if (this.setTrailParticles.length === 0) return;
    for (const pt of this.setTrailParticles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.82;
      ctx.translate(pt.x, pt.y);
      ctx.fillStyle = pt.color;
      if (pt.kind === 'star' || pt.kind === 'frost') {
        ctx.rotate(this.worldTime * 4);
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          ctx.lineTo(Math.cos(a) * pt.r * 1.35, Math.sin(a) * pt.r * 1.35);
          ctx.lineTo(Math.cos(a + Math.PI / 4) * pt.r * 0.48, Math.sin(a + Math.PI / 4) * pt.r * 0.48);
        }
        ctx.closePath();
        ctx.fill();
      } else if (pt.kind === 'pixel' || pt.kind === 'leaf') {
        ctx.fillRect(-pt.r * 0.75, -pt.r * 0.75, pt.r * 1.5, pt.r * 1.5);
      } else if (pt.kind === 'spark') {
        ctx.strokeStyle = pt.secondary;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-pt.r, -pt.r * 0.5);
        ctx.lineTo(0, 0);
        ctx.lineTo(pt.r, pt.r * 0.6);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.r * alpha + 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawSkillRings(ctx: CanvasRenderingContext2D) {
    for (const sr of this.skillRings) {
      const alpha = Math.max(0, sr.life / sr.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;

      if (sr.kind === 'tsunami') {
        // 스피노 해일 쓰나미: 실제 부채꼴 공격 범위(±75도)와 100% 일치하는 거대 청록 파도
        const dir = sr.angle ?? -Math.PI / 2;
        const spread = (75 * Math.PI) / 180;
        ctx.fillStyle = 'rgba(6, 182, 212, 0.24)';
        ctx.beginPath();
        ctx.moveTo(sr.x, sr.y);
        ctx.arc(sr.x, sr.y, sr.r, dir - spread, dir + spread);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#06B6D4';
        ctx.lineWidth = 14 * alpha + 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(sr.x, sr.y, sr.r, dir - spread, dir + spread);
        ctx.stroke();

        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 5 * alpha + 2;
        ctx.beginPath();
        ctx.arc(sr.x, sr.y, sr.r * 0.92, dir - spread * 0.9, dir + spread * 0.9);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      // 기본 외곽 파동 링 + 부드러운 내부 채움
      ctx.strokeStyle = sr.color;
      ctx.lineWidth = 10 * alpha + 3;
      ctx.beginPath();
      ctx.arc(sr.x, sr.y, sr.r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = sr.accent;
      ctx.globalAlpha = alpha * 0.18;
      ctx.beginPath();
      ctx.arc(sr.x, sr.y, sr.r, 0, Math.PI * 2);
      ctx.fill();

      if (sr.kind === 'pillars') {
        // 트리케라톱스: 6각 방패 보호막 링 + 수호 빛기둥
        ctx.globalAlpha = alpha * 0.78;
        ctx.strokeStyle = '#7DD3FC';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 + this.worldTime * 2;
          const hx = sr.x + Math.cos(a) * sr.r * 0.75;
          const hy = sr.y + Math.sin(a) * sr.r * 0.75;
          if (i === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();

        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI * 2) / 6;
          const px = sr.x + Math.cos(a) * sr.r * 0.75;
          const py = sr.y + Math.sin(a) * sr.r * 0.75;
          ctx.fillStyle = '#BAE6FD';
          ctx.fillRect(px - 8, py - 90, 16, 95);
        }
      } else if (sr.kind === 'starDash') {
        // 웰시코기: 회전 황금 별빛 바람 궤적
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = '#FFE066';
        ctx.lineWidth = 4;
        ctx.setLineDash([16, 12]);
        ctx.beginPath();
        ctx.arc(sr.x, sr.y, sr.r * 0.76, this.worldTime * 4, this.worldTime * 4 + Math.PI * 1.6);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (sr.kind === 'flame') {
        // 티라노: 내부 이중 불꽃 파동
        ctx.globalAlpha = alpha * 0.72;
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 6 * alpha + 2;
        ctx.beginPath();
        ctx.arc(sr.x, sr.y, sr.r * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      } else if (sr.kind === 'heartWave') {
        // 모찌: 핑크 하트 힐링 이중 링
        ctx.globalAlpha = alpha * 0.8;
        ctx.strokeStyle = '#FBCFE8';
        ctx.lineWidth = 5;
        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        ctx.arc(sr.x, sr.y, sr.r * 0.68, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (sr.kind === 'wind') {
        // 구름이: 뭉게구름·별빛 회전 폭풍
        ctx.globalAlpha = alpha * 0.78;
        ctx.fillStyle = '#FFFFFF';
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI * 2) / 6 + this.worldTime * 3.5;
          const cx = sr.x + Math.cos(a) * sr.r * 0.82;
          const cy = sr.y + Math.sin(a) * sr.r * 0.82;
          ctx.beginPath();
          ctx.arc(cx, cy, 12 * alpha + 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  private drawObstacles(ctx: CanvasRenderingContext2D) {
    for (const o of this.obstacles) {
      if (!this.isVisible(o.x + o.w / 2, o.y + o.h / 2, 90)) continue;
      // 장애물 통일 이중 타원 접지 그림자
      this.drawContactShadow(
        ctx,
        o.x + o.w / 2,
        o.y + o.h - 2,
        o.w * 0.52,
        Math.max(6, o.h * 0.22),
      );
      this.themeRenderer.drawObstacle(ctx, o, INK, this.worldTime);
    }
  }

  /** 방 클리어 시 플레이어 근처에 소환되는 테마별 고유 다음 방 이동 포털 */
  private drawPortal(ctx: CanvasRenderingContext2D) {
    if (!this.portal) return;
    if (!this.isVisible(this.portal.x, this.portal.y, this.portal.r + 48)) return;
    this.themeRenderer.drawPortal(ctx, this.portal, INK, this.worldTime);
  }

  private drawPickups(ctx: CanvasRenderingContext2D) {
    for (const pk of this.pickups) {
      if (!this.isVisible(pk.x, pk.y, 48)) continue;
      const bob = Math.sin(pk.bobTime) * 4;
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);

      // 보상 상자·하트 통일 이중 타원 접지 그림자
      this.drawContactShadow(
        ctx,
        0,
        (pk.kind === 'heart' ? 12 : 16) - bob,
        pk.kind === 'heart' ? 11 : 19,
        pk.kind === 'heart' ? 4.5 : 7,
      );

      if (pk.kind === 'heart') {
        ctx.fillStyle = '#FB7185';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('♥', 0, 4);
      } else if (this.lootChestImg && this.lootChestLoaded) {
        // 장비 등급별 보물상자 빛기둥 & 바닥 반짝이 링 (반복 gradient 생성 대신 경량 다중 레이어)
        const rarity = pk.previewGear?.rarity ?? 'rare';
        const palette = LOOT_RARITY_BEAM[rarity] ?? LOOT_RARITY_BEAM.rare;
        const pulse = 0.74 + Math.sin(pk.bobTime * 1.4) * 0.24;
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.fillStyle = palette.glow;
        ctx.fillRect(-20, -82, 40, 96);
        ctx.fillStyle = palette.beam;
        ctx.fillRect(-10, -76, 20, 90);

        ctx.strokeStyle = palette.ring;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(0, 14 - bob, 23, 8.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.drawImage(this.lootChestImg, -20, -20, 40, 40);
      } else {
        ctx.fillStyle = '#FFCE31';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-14, -12, 28, 24, 6);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawEnemies(ctx: CanvasRenderingContext2D) {
    for (const e of this.enemies) {
      // 빨간 돌진 예고선은 적이 화면 가장자리 근처여도 보이도록 여유 margin
      if (e.telegraphTimer > 0 && this.isVisible(e.x, e.y, 260)) {
        ctx.save();
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
        ctx.lineWidth = e.isBoss ? 6 : 3.5;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(
          e.x + Math.cos(e.telegraphAngle) * 260,
          e.y + Math.sin(e.telegraphAngle) * 260,
        );
        ctx.stroke();
        ctx.restore();
      }

      if (!this.isVisible(e.x, e.y, e.r + 48)) continue;

      const bob = Math.sin(e.walkBob) * 3;
      ctx.save();
      ctx.translate(e.x, e.y + bob);

      // 전경 몬스터·정예·보스 통일 이중 타원 접지 그림자
      this.drawContactShadow(ctx, 0, e.r * 0.85, e.r * 0.84, e.r * 0.34);

      // 도전의 탑 보스 오라: 신규 일러스트 활성화 시 색감을 가리지 않는 발밑 오라만 깔끔히 표시
      if (e.isBoss && e.towerBossMeta) {
        ctx.save();
        if (e.towerBossMeta.customAssetReady) {
          // 발밑 원근 오라 링 (일러스트 본체 색감 보존)
          ctx.translate(0, e.r * 0.82);
          ctx.scale(1, 0.42);
          ctx.strokeStyle = e.towerBossMeta.fallbackTint;
          ctx.globalAlpha = 0.56;
          ctx.lineWidth = 4.5;
          ctx.setLineDash([14, 8]);
          ctx.beginPath();
          ctx.arc(0, 0, e.r * 1.18, this.worldTime * 1.4, this.worldTime * 1.4 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeStyle = e.towerBossMeta.accentColor;
          ctx.globalAlpha = 0.45;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, e.r * 1.32, -this.worldTime * 1.1, -this.worldTime * 1.1 + Math.PI * 1.5);
          ctx.stroke();
        } else {
          // 폴백 WebP 전용 구분 오라 + 미니 왕관
          ctx.strokeStyle = e.towerBossMeta.fallbackTint;
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = 5;
          ctx.setLineDash([12, 6]);
          ctx.beginPath();
          ctx.arc(0, 0, e.r + 10, this.worldTime * 1.6, this.worldTime * 1.6 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = e.towerBossMeta.accentColor;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-14, -e.r - 10);
          ctx.lineTo(-9, -e.r - 22);
          ctx.lineTo(0, -e.r - 14);
          ctx.lineTo(9, -e.r - 22);
          ctx.lineTo(14, -e.r - 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // 도전의 탑 정예 몬스터 보라-황금 오라
      if (e.isElite && !e.isBoss) {
        ctx.save();
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, e.r + 7, -this.worldTime * 2, -this.worldTime * 2 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // P12 보스 일시 보호막(3초 피해 감소) 시각화
      if (e.bossShieldTimer && e.bossShieldTimer > 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, e.r + 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 보스 2페이즈 붉은 분노 오라 & 3페이즈 광폭화 번개/불꽃 이중 오라
      if (e.isBoss && e.bossPhase >= 2) {
        ctx.strokeStyle =
          e.bossPhase === 3
            ? 'rgba(124, 58, 237, 0.92)'
            : 'rgba(239, 68, 68, 0.8)';
        ctx.lineWidth = e.bossPhase === 3 ? 8 : 6;
        ctx.beginPath();
        ctx.arc(0, 0, e.r + 12 + Math.sin(e.walkBob * 2.4) * 5, 0, Math.PI * 2);
        ctx.stroke();

        if (e.bossPhase === 3) {
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
          ctx.lineWidth = 4;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.arc(0, 0, e.r + 22 + Math.cos(e.walkBob * 3) * 4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // 빙결 이펙트
      if (e.slowTimer > 0) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.beginPath();
        ctx.arc(0, 0, e.r + 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // 스프라이트 렌더링 (오프스크린 외곽 컨투어 + 0.07s 실루엣 화이트 플래시 + 피격 스쿼시)
      const drawSize = e.r * 2.35;
      let drewSprite = false;
      const hitSquash = e.hitFlash > 0;
      const squashX = hitSquash ? 1.13 : 1;
      const squashY = hitSquash ? 0.87 : 1;

      if (e.isBoss && this.bossImg && this.bossImgLoaded) {
        ctx.save();
        ctx.scale(e.facingLeft ? -squashX : squashX, squashY);
        const boxSize = e.towerBossMeta?.customAssetReady ? e.r * 2.65 : drawSize;
        const stamps = this.getSpriteStamps(this.bossImg, 144);
        if (stamps) {
          const padScale = 144 / (144 - 8);
          const stampDraw = boxSize * padScale;
          ctx.globalAlpha = 0.72;
          ctx.drawImage(stamps.outline, -stampDraw / 2, -stampDraw / 2, stampDraw, stampDraw);
          ctx.globalAlpha = 1;
        }
        const nw = this.bossImg.naturalWidth || 1;
        const nh = this.bossImg.naturalHeight || 1;
        const ratio = nw / nh;
        const drawW = ratio >= 1 ? boxSize : boxSize * ratio;
        const drawH = ratio >= 1 ? boxSize / ratio : boxSize;
        ctx.drawImage(this.bossImg, -drawW / 2, -drawH / 2, drawW, drawH);
        if (hitSquash && stamps) {
          const padScale = 144 / (144 - 8);
          const stampDraw = boxSize * padScale;
          ctx.globalAlpha = 0.86;
          ctx.drawImage(stamps.flash, -stampDraw / 2, -stampDraw / 2, stampDraw, stampDraw);
          ctx.globalAlpha = 1;
        }
        ctx.restore();
        drewSprite = true;
      } else if (!e.isBoss && e.spriteKey !== 'boss') {
        const mob = this.mobImgs[e.spriteKey];
        if (mob?.loaded) {
          ctx.save();
          ctx.scale(e.facingLeft ? -squashX : squashX, squashY);
          const stamps = this.getSpriteStamps(mob.img, 96);
          if (stamps) {
            const padScale = 96 / (96 - 8);
            const stampDraw = drawSize * padScale;
            ctx.globalAlpha = 0.72;
            ctx.drawImage(stamps.outline, -stampDraw / 2, -stampDraw / 2, stampDraw, stampDraw);
            ctx.globalAlpha = 1;
          }
          ctx.drawImage(mob.img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
          if (hitSquash && stamps) {
            const padScale = 96 / (96 - 8);
            const stampDraw = drawSize * padScale;
            ctx.globalAlpha = 0.86;
            ctx.drawImage(stamps.flash, -stampDraw / 2, -stampDraw / 2, stampDraw, stampDraw);
            ctx.globalAlpha = 1;
          }
          ctx.restore();
          drewSprite = true;
        }
      }

      if (!drewSprite) {
        ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : e.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, e.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 특수 적 시각 배지 (독구름/미사일/소환수/돌진 구분)
      if (!e.isBoss && !e.isMini) {
        let tag = '';
        let tagBg = '';
        if (e.pattern === 'speedster') {
          tag = '⚡';
          tagBg = '#EF4444';
        } else if (e.pattern === 'missile') {
          tag = '🚀';
          tagBg = '#F97316';
        } else if (e.pattern === 'toxic') {
          tag = '☠️';
          tagBg = '#9333EA';
        } else if (e.pattern === 'spawner') {
          tag = '🥚';
          tagBg = '#EC4899';
        }
        if (tag) {
          ctx.fillStyle = tagBg;
          ctx.beginPath();
          ctx.arc(e.r * 0.72, -e.r * 0.72, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(tag, e.r * 0.72, -e.r * 0.72 + 3.5);
        }
      }

      // 횟수 쉴드형(shielded): 파란 에너지 쉴드 + 남은 횟수 숫자
      if (e.shieldHits > 0) {
        ctx.save();
        ctx.strokeStyle = e.shieldFlash > 0 ? '#FFFFFF' : '#22D3EE';
        ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 - Math.PI / 6;
          const sx = Math.cos(a) * (e.r + 9);
          const sy = Math.sin(a) * (e.r + 9);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 남은 횟수 숫자 배지
        ctx.fillStyle = '#0E7490';
        ctx.beginPath();
        ctx.arc(0, -e.r - 12, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(e.shieldHits), 0, -e.r - 8);
        ctx.restore();
      }

      // 일반 몹 체력 바
      if (!e.isBoss && e.hp < e.maxHp) {
        const bw = e.r * 2;
        const ratio = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = '#2B2338';
        ctx.fillRect(-bw / 2, e.r + 6, bw, 5);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(-bw / 2 + 1, e.r + 7, (bw - 2) * ratio, 3);
      }

      ctx.restore();
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    // 대시 잔상 실루엣
    for (const t of this.dashTrails) {
      ctx.save();
      ctx.globalAlpha = (t.life / 0.24) * 0.45;
      ctx.translate(t.x, t.y);
      if (this.petImg && this.petImgLoaded) {
        if (t.facingLeft) ctx.scale(-1, 1);
        ctx.drawImage(this.petImg, -24, -24, 48, 48);
      } else {
        ctx.fillStyle = '#4CC9F0';
        ctx.beginPath();
        ctx.arc(0, 0, this.pr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    const bob = Math.sin(this.walkBobTime) * 3;
    ctx.save();
    ctx.translate(this.px, this.py + bob);

    // 플레이어 펫 통일 이중 타원 접지 그림자
    this.drawContactShadow(ctx, 0, this.pr * 0.92, this.pr * 0.92, this.pr * 0.36);

    // 2세트·3세트 발밑 테마 회전 링 오라 (경량 Canvas 2D 렌더링)
    if (this.equippedSetStatus.tier >= 2 && this.equippedSetStatus.visual) {
      const sv = this.equippedSetStatus.visual;
      const isFull = this.equippedSetStatus.tier === 3;
      const rot = this.worldTime * (isFull ? 2.4 : 1.5);
      ctx.save();
      ctx.translate(0, this.pr * 0.62);
      ctx.scale(1, 0.45);
      ctx.rotate(rot);
      ctx.strokeStyle = sv.primary;
      ctx.globalAlpha = isFull ? 0.82 : 0.62;
      ctx.lineWidth = isFull ? 4.5 : 3.2;
      if (sv.auraStyle === 'hex_ring' || sv.auraStyle === 'leaf_shield') {
        ctx.setLineDash([10, 6]);
      } else if (sv.auraStyle === 'volt_ring' || sv.auraStyle === 'crystal_ring') {
        ctx.setLineDash([6, 6]);
      } else {
        ctx.setLineDash([16, 8]);
      }
      ctx.beginPath();
      ctx.arc(0, 0, this.pr + (isFull ? 14 : 11), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (isFull) {
        ctx.strokeStyle = sv.secondary;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, this.pr + 18, -rot * 1.4, -rot * 1.4 + Math.PI * 1.35);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 성체 황금 오라
    if (this.config.isAdult) {
      const meta = getPetSpeciesById(this.config.speciesId);
      ctx.strokeStyle = meta.adultAuraColor;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(0, 0, this.pr + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 보호막 링
    if (this.shieldCharges > 0) {
      ctx.strokeStyle = '#38BDF8';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, this.pr + 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 무적 깜빡임
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    if (this.petImg && this.petImgLoaded) {
      ctx.save();
      if (this.facingLeft) ctx.scale(-1, 1);
      const stamps = this.getSpriteStamps(this.petImg, 96);
      if (stamps) {
        const padScale = 96 / (96 - 8);
        const stampDraw = 52 * padScale;
        ctx.globalAlpha = 0.72;
        ctx.drawImage(stamps.outline, -stampDraw / 2, -stampDraw / 2, stampDraw, stampDraw);
        ctx.globalAlpha = 1;
      }
      ctx.drawImage(this.petImg, -26, -26, 52, 52);
      ctx.restore();
    } else {
      ctx.fillStyle = '#FFCE31';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, this.pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    // 총구 섬광
    if (this.muzzleFlashTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 248, 214, 0.9)';
      ctx.beginPath();
      ctx.arc(this.muzzleX, this.muzzleY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawOrbitals(ctx: CanvasRenderingContext2D) {
    if (this.orbitCount <= 0) return;
    const orbitR = 54;
    for (let i = 0; i < this.orbitCount; i++) {
      const a = this.orbitAngle + (i * Math.PI * 2) / this.orbitCount;
      const ox = this.px + Math.cos(a) * orbitR;
      const oy = this.py + Math.sin(a) * orbitR;
      ctx.fillStyle = '#F472B6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ox, oy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D) {
    for (const p of this.projectiles) {
      if (!this.isVisible(p.x, p.y, 40)) continue;

      const setVisual =
        p.fromPlayer && this.equippedSetStatus.tier === 3
          ? this.equippedSetStatus.visual
          : null;

      // 발광 꼬리 트레일 (3세트 착용 시 외곽 글로우 틴트 추가)
      if (p.trail.length >= 2) {
        ctx.save();
        for (let i = 1; i < p.trail.length; i++) {
          const ratio = i / p.trail.length;
          if (setVisual) {
            ctx.strokeStyle = setVisual.projectileTint;
            ctx.globalAlpha = ratio * 0.42;
            ctx.lineWidth = p.r * 2.1 * ratio;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y);
            ctx.lineTo(p.trail[i].x, p.trail[i].y);
            ctx.stroke();
          }
          ctx.strokeStyle = p.isMissile ? '#FB923C' : p.color;
          ctx.globalAlpha = ratio * 0.65;
          ctx.lineWidth = p.r * 1.4 * ratio;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y);
          ctx.lineTo(p.trail[i].x, p.trail[i].y);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (setVisual) {
        ctx.save();
        ctx.fillStyle = setVisual.glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 1.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      const ang = Math.atan2(p.vy, p.vx);

      if (p.attackStyle === 'boomerang') {
        // 코기 황금 뼈다귀 부메랑 + 바람 회오리 궤적 링
        ctx.translate(p.x, p.y);
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.56)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 1.32, (p.spinAngle ?? 0), (p.spinAngle ?? 0) + Math.PI * 1.3);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 1.08, (p.spinAngle ?? 0) + Math.PI, (p.spinAngle ?? 0) + Math.PI * 1.9);
        ctx.stroke();

        ctx.rotate(p.spinAngle ?? 0);
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(-p.r * 1.1, -p.r * 0.36, p.r * 2.2, p.r * 0.72, 4);
        ctx.fill();
        ctx.stroke();
        for (const sx of [-p.r * 0.95, p.r * 0.95]) {
          for (const sy of [-p.r * 0.35, p.r * 0.35]) {
            ctx.beginPath();
            ctx.arc(sx, sy, p.r * 0.34, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      } else if (p.attackStyle === 'mochi') {
        // 모찌 파스텔 쫀득 떡탄 + 반짝 하이라이트
        ctx.translate(p.x, p.y);
        ctx.fillStyle = '#FBCFE8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.15, p.r * 0.88, ang * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(-p.r * 0.32, -p.r * 0.25, p.r * 0.35, p.r * 0.22, -0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.attackStyle === 'fireball') {
        // 티라노 화염구 (이중 불꽃 코어 + 외곽 열기)
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.fillStyle = 'rgba(251, 146, 60, 0.45)';
        ctx.beginPath();
        ctx.ellipse(-p.r * 0.45, 0, p.r * 1.4, p.r * 0.95, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#EF4444';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(p.r * 0.15, -p.r * 0.1, p.r * 0.52, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.attackStyle === 'claw') {
        // 치즈냥 핑크 발톱 베기 아크
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.strokeStyle = '#FF6B9D';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        for (const oy of [-5, 0, 5]) {
          ctx.beginPath();
          ctx.moveTo(-p.r, oy);
          ctx.quadraticCurveTo(0, oy - 3, p.r * 1.2, oy);
          ctx.stroke();
        }
      } else if (p.attackStyle === 'wave') {
        // 트리케라 청록 초승달 충격파
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-6, 0, p.r * 1.35, -Math.PI * 0.38, Math.PI * 0.38);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(-6, 0, p.r * 1.2, -Math.PI * 0.32, Math.PI * 0.32);
        ctx.stroke();
      } else if (p.attackStyle === 'aquaSpear') {
        // 스피노사우루스 청록빛 아쿠아 제트 창
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.fillStyle = '#06B6D4';
        ctx.strokeStyle = '#CFFAFE';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(p.r * 1.9, 0);
        ctx.lineTo(-p.r * 1.4, -p.r * 0.55);
        ctx.lineTo(-p.r * 0.85, 0);
        ctx.lineTo(-p.r * 1.4, p.r * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.attackStyle === 'feather') {
        // 구름이 하늘색 뭉게 깃털탄
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.fillStyle = '#E0F2FE';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.35, p.r * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // 티라노 화염구 / 모찌 떡탄 / 일반 탄환
        ctx.fillStyle = p.color;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = p.attackStyle === 'fireball' ? '#FEF08A' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(p.x - p.r * 0.25, p.y - p.r * 0.25, p.r * 0.38, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawLightningArcs(ctx: CanvasRenderingContext2D) {
    for (const arc of this.lightningArcs) {
      ctx.save();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(arc.x1, arc.y1);
      const midX = (arc.x1 + arc.x2) / 2 + (Math.random() - 0.5) * 26;
      const midY = (arc.y1 + arc.y2) / 2 + (Math.random() - 0.5) * 26;
      ctx.lineTo(midX, midY);
      ctx.lineTo(arc.x2, arc.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    for (const pt of this.particles) {
      if (!this.isVisible(pt.x, pt.y, 20)) continue;
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      if (pt.shape === 'shard') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.life * 10);
        ctx.fillRect(-pt.r, -pt.r * 0.5, pt.r * 2, pt.r);
      } else if (pt.shape === 'star') {
        // 4각 반짝 스파클 별 모양 (크리티컬·스킬·처치 타격감)
        const s = pt.r * (0.65 + alpha * 0.65);
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.life * 4);
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.35);
        ctx.quadraticCurveTo(s * 0.25, -s * 0.25, s * 1.35, 0);
        ctx.quadraticCurveTo(s * 0.25, s * 0.25, 0, s * 1.35);
        ctx.quadraticCurveTo(-s * 0.25, s * 0.25, -s * 1.35, 0);
        ctx.quadraticCurveTo(-s * 0.25, -s * 0.25, 0, -s * 1.35);
        ctx.closePath();
        ctx.fill();
      } else if (pt.shape === 'heart') {
        // 모찌 회복 하트 파티클
        const s = pt.r * (0.7 + alpha * 0.6);
        ctx.translate(pt.x, pt.y);
        ctx.beginPath();
        ctx.moveTo(0, s * 0.85);
        ctx.bezierCurveTo(-s * 1.4, 0, -s * 1.1, -s * 1.1, 0, -s * 0.35);
        ctx.bezierCurveTo(s * 1.1, -s * 1.1, s * 1.4, 0, 0, s * 0.85);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * alpha + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawFloatingTexts(ctx: CanvasRenderingContext2D) {
    for (const ft of this.floatingTexts) {
      if (!this.isVisible(ft.x, ft.y, 40)) continue;
      const ratio = ft.life / ft.maxLife;
      const alpha = Math.min(1, ratio * 1.45);
      const isCritText = ft.text.includes('!');
      const popScale =
        ratio > 0.74
          ? 1 + (ratio - 0.74) * (isCritText ? 1.85 : 1.15)
          : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ft.x, ft.y);
      if (popScale !== 1) ctx.scale(popScale, popScale);
      ctx.font = `900 ${ft.size}px "Fredoka", "Jua", "Noto Sans KR", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;
      // 진한 하단 드롭 외곽선 + 둥근 본체 외곽선
      ctx.strokeStyle = ft.stroke;
      ctx.lineWidth = isCritText ? 5 : 4;
      ctx.strokeText(ft.text, 0, 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }
  }

  /** 화면 밖 가장 가까운 적 또는 활성화된 다음 방 포털 방향 화살표 (줌 아웃 좌표 반영) */
  private drawOffscreenIndicators(ctx: CanvasRenderingContext2D) {
    let targetX: number | null = null;
    let targetY: number | null = null;
    let arrowColor = '#EF4444';

    if (this.portal?.active) {
      targetX = this.portal.x;
      targetY = this.portal.y;
      arrowColor = '#4ADE80';
    } else if (this.doorOpen) {
      targetX = DOOR.x + DOOR.w / 2;
      targetY = DOOR.y + DOOR.h / 2;
      arrowColor = '#4ADE80';
    } else if (this.enemies.length > 0) {
      let bestDist = Infinity;
      for (const e of this.enemies) {
        const d = Math.hypot(e.x - this.px, e.y - this.py);
        if (d < bestDist) {
          bestDist = d;
          targetX = e.x;
          targetY = e.y;
          arrowColor = e.isBoss ? '#A855F7' : '#EF4444';
        }
      }
    }

    if (targetX === null || targetY === null) return;

    const sx = (targetX - this.camX) * CAMERA_ZOOM;
    const sy = (targetY - this.camY) * CAMERA_ZOOM;
    // 이미 화면 안에 있으면 화살표 생략
    if (sx > 24 && sx < VIEW_W - 24 && sy > 24 && sy < VIEW_H - 24) return;

    const angle = Math.atan2(sy - VIEW_H / 2, sx - VIEW_W / 2);
    const edgeX = Math.max(24, Math.min(VIEW_W - 24, VIEW_W / 2 + Math.cos(angle) * 165));
    const edgeY = Math.max(58, Math.min(VIEW_H - 34, VIEW_H / 2 + Math.sin(angle) * 215));

    ctx.save();
    ctx.translate(edgeX, edgeY);
    ctx.rotate(angle);
    ctx.fillStyle = arrowColor;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /** 우상단 반투명 레이더 미니맵 */
  private drawMinimap(ctx: CanvasRenderingContext2D) {
    const mapW = 78;
    const mapH = 102;
    const mx = VIEW_W - mapW - 10;
    const my = 10;

    ctx.save();
    ctx.fillStyle = 'rgba(20, 16, 36, 0.62)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(mx, my, mapW, mapH, 10);
    ctx.fill();
    ctx.stroke();

    const scaleX = (mapW - 8) / WORLD_W;
    const scaleY = (mapH - 8) / WORLD_H;
    const ox = mx + 4;
    const oy = my + 4;

    // 활성화된 다음 방 이동 포털 (초록 원형 표시)
    if (this.portal?.active) {
      ctx.fillStyle = '#4ADE80';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ox + this.portal.x * scaleX, oy + this.portal.y * scaleY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (this.doorOpen) {
      ctx.fillStyle = '#4ADE80';
      ctx.fillRect(ox + (WORLD_W / 2) * scaleX - 7, oy, 14, 5);
    }

    // 드랍 상자/하트 (금색 점)
    for (const pk of this.pickups) {
      ctx.fillStyle = pk.kind === 'gear' ? '#FACC15' : '#FB7185';
      ctx.beginPath();
      ctx.arc(ox + pk.x * scaleX, oy + pk.y * scaleY, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 적 (빨간 점) 및 보스 (큰 보라/빨간 점)
    for (const e of this.enemies) {
      ctx.fillStyle = e.isBoss ? '#C084FC' : '#EF4444';
      ctx.beginPath();
      ctx.arc(
        ox + e.x * scaleX,
        oy + e.y * scaleY,
        e.isBoss ? 4.5 : 2,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    // 플레이어 (노란 점 + 흰 테두리)
    ctx.fillStyle = '#FFCE31';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ox + this.px * scaleX, oy + this.py * scaleY, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
