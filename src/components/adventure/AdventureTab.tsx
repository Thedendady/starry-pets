import { useFloatingToast } from '../layout/FloatingToast';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowUpCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  Shield,
  Sparkles,
  Star,
  Swords,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  GEAR_SETS,
  GEAR_SLOT_LABELS,
  MAX_GEAR_ENHANCE_LEVEL,
  RARITY_META,
  RARITY_ORDER_LIST,
  SET_PASSIVE_MAP,
  WELCOME_GEAR_ID,
  getGearEnhanceCost,
  getGearEnhanceGain,
  getGearIconUrl,
  getRarityVisualClasses,
  resolveActiveSetBonus,
  resolveEquippedSetStatus,
} from '../../data/gears';
import {
  getPetCombatAbilityTag,
  getPetSpeciesById,
} from '../../data/pets';
import { STAGE_THEMES, getStageConfig } from '../../data/stages';
import {
  ADVENTURE_TICKET_PRICE,
  MAX_SKILL_LEVEL,
  TUTORIAL_WELCOME_GEAR_TEMPLATE,
  getAdventureEntryPriceByCount,
  getMaxStatLevel,
  getSkillUpgradeCost,
  getStatUpgradeCost,
  useGameStore,
} from '../../store/useGameStore';
import type {
  EquipmentRarity,
  EquipmentSlot,
  StatUpgrades,
} from '../../types/game';
import { playClickSound, playPurchaseSound } from '../../utils/sound';
import { PetIllustration } from '../room/PetIllustration';
import { AdventureThemePreview } from './AdventureThemePreview';
import { BattleCanvas } from './BattleCanvas';
import { TowerLobby } from './TowerLobby';

type AdventureView = 'home' | 'prep' | 'tower';
type PrepSubTab = 'gear' | 'upgrade';

const STAT_META: {
  key: keyof StatUpgrades;
  label: string;
  desc: string;
  color: string;
}[] = [
  { key: 'attackPower', label: '공격력', desc: '공격 데미지 증가', color: 'bg-[#FF6B9D]' },
  { key: 'maxHp', label: '체력', desc: '최대 체력 +22 증가', color: 'bg-[#4ADE80]' },
  { key: 'attackSpeed', label: '공격 속도', desc: '공격이 더 빨라져요', color: 'bg-[#FFCE31]' },
  { key: 'moveSpeed', label: '이동 속도', desc: '더 빠르게 달려요', color: 'bg-[#4CC9F0]' },
];

interface BulkDeleteConfirm {
  slotFilter: EquipmentSlot | 'all';
  maxRarityOrder: number;
  label: string;
  count: number;
}

/**
 * 모험 탭 (6~7세 단순화 개편)
 * - 첫 화면: 현재 단계 일러스트 · 읽기 쉬운 단계명(예: 3단계 장난감 성) · 해금 단계 선택 · 공부 파워 +10% 버프 배지 · 입장료 · 큰 [모험 출발] · [모험 준비] · [별빛 도전의 탑]
 * - 모험 준비: 출전 펫 · 장비 장착/강화 · 영구 강화 (돌아가면 선택 단계 유지)
 * - 별빛 도전의 탑: 기존 처음부터/이어서 2버튼 로비 연결
 */
export function AdventureTab() {
  const [view, setView] = useState<AdventureView>('home');
  const [prepTab, setPrepTab] = useState<PrepSubTab>('gear');
  const [activeBattle, setActiveBattle] = useState<
    { mode: 'adventure' } | { mode: 'tower'; startFloor: number } | null
  >(null);
  const [paidConfirmOpen, setPaidConfirmOpen] = useState(false);
  const { toast, show: showToast } = useFloatingToast();

  const [slotFilter, setSlotFilter] = useState<EquipmentSlot | 'all'>('all');
  const [rarityFilter, setRarityFilter] = useState<EquipmentRarity | 'all'>('all');
  const [bulkConfirm, setBulkConfirm] = useState<BulkDeleteConfirm | null>(null);

  const stars = useGameStore((s) => s.stars);
  const pets = useGameStore((s) => s.pets);
  const adventurePet = useGameStore((s) => s.getAdventurePet());
  const currentStage = useGameStore((s) => s.currentStage);
  const highestStageCleared = useGameStore((s) => s.highestStageCleared);
  const statUpgrades = useGameStore((s) => s.statUpgrades);
  const petSkillLevel = useGameStore((s) => s.getPetSkillLevel(adventurePet.id));
  const equipmentInventory = useGameStore((s) => s.equipmentInventory);
  const equippedGear = useGameStore((s) => s.equippedGear);
  const dailyAdventureLimit = useGameStore((s) => s.parentSettings.dailyAdventureLimit);
  const todayRecord = useGameStore((s) => s.getTodayRecord());
  const studyBuffActive = useGameStore((s) => s.getTodayStudyBuffActive());

  const setSelectedAdventurePet = useGameStore((s) => s.setSelectedAdventurePet);
  const selectAdventureStage = useGameStore((s) => s.selectAdventureStage);
  const startAdventureRun = useGameStore((s) => s.startAdventureRun);
  const startTowerRun = useGameStore((s) => s.startTowerRun);
  const upgradeStat = useGameStore((s) => s.upgradeStat);
  const upgradePetSkill = useGameStore((s) => s.upgradePetSkill);
  const toggleEquipCombatGear = useGameStore((s) => s.toggleEquipCombatGear);
  const enhanceCombatGear = useGameStore((s) => s.enhanceCombatGear);
  const deleteCombatGear = useGameStore((s) => s.deleteCombatGear);
  const bulkDeleteCombatGears = useGameStore((s) => s.bulkDeleteCombatGears);

  const tutorialActive = useGameStore((s) => s.tutorialActive);
  const tutorialStep = useGameStore((s) => s.tutorialStep);
  const tutorialGearEquipped = useGameStore((s) => s.tutorialGearEquipped);
  const tutorialGearEnhanced = useGameStore((s) => s.tutorialGearEnhanced);
  const tutorialReplayMode = useGameStore((s) => s.tutorialReplayMode);
  const tutorialWelcomeGearId = useGameStore((s) => s.tutorialWelcomeGearId);
  const completeTutorialGearEquip = useGameStore((s) => s.completeTutorialGearEquip);

  const welcomeGearTargetId =
    equipmentInventory.find((g) => g.id === tutorialWelcomeGearId)?.id ??
    equipmentInventory.find(
      (g) =>
        g.id === WELCOME_GEAR_ID ||
        (g.templateId === TUTORIAL_WELCOME_GEAR_TEMPLATE.templateId &&
          g.rarity === 'common'),
    )?.id ??
    equipmentInventory[0]?.id ??
    null;

  useEffect(() => {
    if (tutorialActive && tutorialStep === 5 && view === 'prep') {
      setPrepTab('gear');
      setSlotFilter('all');
      setRarityFilter('all');
    }
  }, [tutorialActive, tutorialStep, view]);

  const isAdult = adventurePet.stage === 'adult';
  const isEggLocked = adventurePet.stage === 'egg';
  const speciesMeta = getPetSpeciesById(adventurePet.speciesId);

  if (activeBattle) {
    return (
      <BattleCanvas
        stageLevel={currentStage}
        mode={activeBattle.mode}
        towerStartFloor={activeBattle.mode === 'tower' ? activeBattle.startFloor : 1}
        onExit={() => setActiveBattle(null)}
      />
    );
  }

  const maxUnlockedStage = Math.max(1, currentStage, highestStageCleared + 1);
  const stageCfg = getStageConfig(currentStage);
  const stageThemeName = STAGE_THEMES[stageCfg.theme]?.name ?? '푸른 초원';
  const readableStageTitle = `${currentStage}단계 ${stageThemeName}`;

  const remainingRuns =
    dailyAdventureLimit === null
      ? null
      : Math.max(0, dailyAdventureLimit - todayRecord.adventuresPlayed);
  const limitReached = remainingRuns !== null && remainingRuns <= 0;
  const entryPrice = getAdventureEntryPriceByCount(todayRecord.adventuresPlayed);
  const isFreeFirstRun = entryPrice === 0;
  const canStart = !isEggLocked && !limitReached && stars >= entryPrice;

  const launchAdventureNow = () => {
    if (startAdventureRun()) {
      playClickSound();
      setPaidConfirmOpen(false);
      setActiveBattle({ mode: 'adventure' });
    }
  };

  const handleStartClick = () => {
    if (isEggLocked) {
      playClickSound();
      showToast('알 상태에서는 모험에 나갈 수 없어요! 내 방에서 부화시켜 주세요.');
      return;
    }
    if (limitReached) {
      playClickSound();
      showToast('오늘 모험 횟수를 모두 사용했어요!');
      return;
    }
    if (stars < entryPrice) {
      playClickSound();
      showToast(`${(entryPrice - stars).toLocaleString()}별이 더 필요해요!`);
      return;
    }
    // 유료 모험일 때는 출발 전에 입장료를 한 번 더 확인
    if (!isFreeFirstRun) {
      playClickSound();
      setPaidConfirmOpen(true);
      return;
    }
    launchAdventureNow();
  };

  const handleStartTower = (startFloor: number) => {
    const res = startTowerRun(startFloor);
    if (!res.ok) {
      showToast(res.reason ?? '도전의 탑에 입장할 수 없어요.');
      return;
    }
    setActiveBattle({ mode: 'tower', startFloor });
  };

  const equippedHat = equipmentInventory.find((g) => g.id === equippedGear.hat) ?? null;
  const equippedCape = equipmentInventory.find((g) => g.id === equippedGear.cape) ?? null;
  const equippedCharm = equipmentInventory.find((g) => g.id === equippedGear.charm) ?? null;
  const activeSet = resolveActiveSetBonus(equippedHat, equippedCape, equippedCharm);
  const setStatus = resolveEquippedSetStatus(equippedHat, equippedCape, equippedCharm);

  const equippedSetCounts: Record<string, number> = {};
  for (const eq of [equippedHat, equippedCape, equippedCharm]) {
    if (eq?.setId) {
      equippedSetCounts[eq.setId] = (equippedSetCounts[eq.setId] ?? 0) + 1;
    }
  }

  const equippedIdSet = new Set(
    [equippedGear.hat, equippedGear.cape, equippedGear.charm].filter(Boolean),
  );

  const filteredGears = equipmentInventory
    .filter((g) => {
      if (slotFilter !== 'all' && g.slot !== slotFilter) return false;
      if (rarityFilter !== 'all' && g.rarity !== rarityFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (tutorialActive && tutorialStep === 5 && welcomeGearTargetId) {
        if (a.id === welcomeGearTargetId) return -1;
        if (b.id === welcomeGearTargetId) return 1;
      }
      const eqDiff = Number(equippedIdSet.has(b.id)) - Number(equippedIdSet.has(a.id));
      if (eqDiff !== 0) return eqDiff;
      return (RARITY_META[b.rarity]?.order ?? 1) - (RARITY_META[a.rarity]?.order ?? 1);
    });

  const openBulkConfirm = (maxRarityOrder: number, gradeLabel: string) => {
    playClickSound();
    const count = equipmentInventory.filter((g) => {
      if (equippedIdSet.has(g.id)) return false;
      const slotMatch = slotFilter === 'all' || g.slot === slotFilter;
      return slotMatch && (RARITY_META[g.rarity]?.order ?? 1) <= maxRarityOrder;
    }).length;

    if (count === 0) {
      showToast('정리할 장비가 없어요! (장착 중 장비는 보호돼요)');
      return;
    }
    const slotText = slotFilter === 'all' ? '전체' : GEAR_SLOT_LABELS[slotFilter];
    setBulkConfirm({
      slotFilter,
      maxRarityOrder,
      label: `${gradeLabel} ${slotText}`,
      count,
    });
  };

  // ==================== 1. 별빛 도전의 탑 화면 ====================
  if (view === 'tower') {
    return (
      <section className="h-full overflow-y-auto p-3 space-y-3">
        {toast}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setView('home');
            }}
            className="game-btn game-btn-secondary px-3.5 text-[18px] gap-1.5"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.8]" />
            <span>모험으로</span>
          </button>
          <h2 className="kid-title">별빛 도전의 탑</h2>
        </div>

        <TowerLobby onStartTower={handleStartTower} isEggLocked={isEggLocked} />
      </section>
    );
  }

  // ==================== 2. 모험 준비 화면 (출전 펫 · 장비 · 영구 강화) ====================
  if (view === 'prep') {
    return (
      <section className="h-full overflow-y-auto p-3 space-y-3">
        {toast}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setView('home');
            }}
            className="game-btn game-btn-secondary px-3.5 text-[18px] gap-1.5"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.8]" />
            <span>돌아가기</span>
          </button>
          <h2 className="kid-title">모험 준비</h2>
        </div>

        {/* 출전 펫 선택 */}
        <div className="kid-panel p-3 space-y-2">
          <div className="text-[18px] font-extrabold text-[#2B180E]">
            출전 펫: {adventurePet.nickname}{' '}
            <span className="text-[#0369A1]">
              ({getPetCombatAbilityTag(adventurePet.stage, adventurePet.level ?? 1)})
            </span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
            {pets.map((pet) => {
              const locked = pet.stage === 'egg';
              const selected = !locked && adventurePet.id === pet.id;
              return (
                <button
                  key={pet.id}
                  type="button"
                  disabled={locked}
                  onClick={() => {
                    playClickSound();
                    setSelectedAdventurePet(pet.id);
                  }}
                  className={`game-btn shrink-0 px-3 py-2 flex-col gap-1 min-w-[96px] ${
                    locked
                      ? 'bg-[#E5DFD0] text-[#7D6E60]'
                      : selected
                        ? 'game-btn-gold'
                        : 'game-btn-secondary'
                  }`}
                >
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#3D2314] p-0.5 relative">
                    <PetIllustration speciesId={pet.speciesId} stage={pet.stage} showShadow={false} />
                    {locked && (
                      <span className="absolute inset-0 bg-black/45 rounded-lg flex items-center justify-center">
                        <Lock className="w-4 h-4 text-white" />
                      </span>
                    )}
                  </div>
                  <span className="text-[16px] font-extrabold truncate max-w-[84px]">
                    {pet.nickname}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="text-[16px] font-bold text-[#5C3D28]">
            공격력 Lv.{statUpgrades.attackPower} · 체력 Lv.{statUpgrades.maxHp} · 스킬 Lv.{petSkillLevel}
            {studyBuffActive ? ' · ⚡ 공부 파워 +10%' : ''}
          </div>
        </div>

        {/* 장비 / 영구 강화 전환 */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setPrepTab('gear');
            }}
            className={`game-btn text-[18px] gap-1.5 ${
              prepTab === 'gear' ? 'game-btn-sky' : 'game-btn-secondary'
            }`}
          >
            <Shield className="w-5 h-5 stroke-[2.5]" />
            장비 ({equipmentInventory.length})
          </button>
          <button
            type="button"
            data-tutorial="adv-tab-upgrade"
            onClick={() => {
              playClickSound();
              setPrepTab('upgrade');
            }}
            className={`game-btn text-[18px] gap-1.5 ${
              prepTab === 'upgrade' ? 'game-btn-gold' : 'game-btn-secondary'
            }`}
          >
            <ArrowUpCircle className="w-5 h-5 stroke-[2.5]" />
            영구 강화
          </button>
        </div>

        {/* 장비 탭 */}
        {prepTab === 'gear' && (
          <div className="space-y-3">
            {/* 장착 중 3슬롯 */}
            <div className="grid grid-cols-3 gap-2">
              {(['hat', 'cape', 'charm'] as EquipmentSlot[]).map((slot) => {
                const gear = equipmentInventory.find((g) => g.id === equippedGear[slot]);
                const rm = gear ? RARITY_META[gear.rarity] : null;
                const vis = gear ? getRarityVisualClasses(gear.rarity) : null;
                return (
                  <div
                    key={slot}
                    className={`rounded-2xl border-2 p-2 text-center flex flex-col items-center ${
                      vis ? vis.cardClass : 'bg-[#FFFDF7]'
                    }`}
                    style={{ borderColor: rm ? rm.border : '#3D2314' }}
                  >
                    <div className="text-[16px] font-extrabold text-[#5C3D28]">
                      {GEAR_SLOT_LABELS[slot]}
                    </div>
                    <div className="w-12 h-12 my-1 rounded-xl bg-white border border-[#3D2314]/40 p-1 flex items-center justify-center">
                      {gear ? (
                        <img src={getGearIconUrl(gear)} alt={gear.name} className="w-full h-full object-contain" />
                      ) : (
                        <span className="text-[14px] text-[#8B6B53]">비움</span>
                      )}
                    </div>
                    <div className="text-[16px] font-extrabold text-[#2B180E] truncate w-full">
                      {gear ? gear.name : '비어 있음'}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 세트 상태 안내 */}
            {setStatus.tier >= 2 && setStatus.visual && setStatus.setMeta && (
              <div
                className="kid-panel p-3 space-y-1"
                style={{
                  borderColor: setStatus.visual.primary,
                  backgroundColor: `${setStatus.visual.primary}18`,
                }}
              >
                <div className="text-[18px] font-extrabold text-[#2B180E]">
                  {setStatus.visual.icon} {setStatus.setMeta.name} ({setStatus.tier}/3 세트 활성)
                </div>
                <div className="text-[16px] font-bold text-[#5B21B6]">
                  {setStatus.tier === 3 && activeSet.passiveMeta
                    ? `${activeSet.passiveMeta.name}: ${activeSet.passiveMeta.description}`
                    : setStatus.visual.twoSetBonus.label}
                </div>
              </div>
            )}

            {/* 필터 & 일괄 정리 */}
            <div className="kid-panel p-3 space-y-2">
              <div className="flex gap-1.5 overflow-x-auto hide-scrollbar">
                {(['all', 'hat', 'cape', 'charm'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setSlotFilter(s);
                    }}
                    className={`game-btn shrink-0 px-3 text-[16px] ${
                      slotFilter === s ? 'game-btn-gold' : 'game-btn-secondary'
                    }`}
                  >
                    {s === 'all' ? '전체' : GEAR_SLOT_LABELS[s]}
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5 overflow-x-auto hide-scrollbar">
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setRarityFilter('all');
                  }}
                  className={`game-btn shrink-0 px-3 text-[16px] ${
                    rarityFilter === 'all' ? 'game-btn-primary' : 'game-btn-secondary'
                  }`}
                >
                  전체 등급
                </button>
                {RARITY_ORDER_LIST.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setRarityFilter(r);
                    }}
                    className="game-btn shrink-0 px-3 text-[16px]"
                    style={{
                      backgroundColor: rarityFilter === r ? RARITY_META[r].border : RARITY_META[r].bg,
                      color: rarityFilter === r ? '#FFF' : RARITY_META[r].text,
                    }}
                  >
                    {RARITY_META[r].label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 flex-wrap pt-1 border-t border-[#EFE3CC]">
                <button
                  type="button"
                  onClick={() => openBulkConfirm(1, '일반')}
                  className="game-btn game-btn-secondary px-3 text-[16px] gap-1"
                >
                  <Trash2 className="w-4 h-4" />
                  일반 정리
                </button>
                <button
                  type="button"
                  onClick={() => openBulkConfirm(2, '고급 이하')}
                  className="game-btn game-btn-secondary px-3 text-[16px] gap-1"
                >
                  <Trash2 className="w-4 h-4" />
                  고급 이하 정리
                </button>
              </div>
            </div>

            {/* 보유 장비 목록 */}
            {filteredGears.length === 0 ? (
              <div className="kid-panel p-5 text-center space-y-1">
                <p className="text-[18px] font-extrabold text-[#2B180E]">
                  표시할 장비가 없어요
                </p>
                <p className="kid-sub">모험이나 도전의 탑에서 장비를 얻어 보세요!</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredGears.map((gear) => {
                  const rm = RARITY_META[gear.rarity] ?? RARITY_META.common;
                  const isEquipped = equippedGear[gear.slot] === gear.id;
                  const setMeta = gear.setId ? GEAR_SETS[gear.setId] : null;
                  const setCount = gear.setId ? equippedSetCounts[gear.setId] ?? 0 : 0;
                  const passiveMeta = gear.lockedSetPassiveId
                    ? SET_PASSIVE_MAP[gear.lockedSetPassiveId]
                    : null;
                  const enhanceLv = Math.max(0, Math.floor(gear.enhanceLevel ?? 0));
                  const isMaxEnhanced = enhanceLv >= MAX_GEAR_ENHANCE_LEVEL;
                  const enhanceCost = getGearEnhanceCost(gear);
                  const enhanceGain = getGearEnhanceGain(gear);
                  const isStep5EnhanceTarget =
                    tutorialActive &&
                    tutorialStep === 5 &&
                    tutorialGearEquipped &&
                    !tutorialGearEnhanced &&
                    gear.id === welcomeGearTargetId;
                  const canAffordEnhance =
                    !isMaxEnhanced &&
                    (stars >= enhanceCost || (tutorialReplayMode && isStep5EnhanceTarget));

                  return (
                    <div
                      key={gear.id}
                      className="kid-panel p-3 space-y-2.5"
                      style={{ borderColor: rm.border }}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-2xl bg-[#FFF8E7] border-2 border-[#3D2314] p-1.5 shrink-0">
                          <img
                            src={getGearIconUrl(gear)}
                            alt={gear.name}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[18px] font-extrabold text-[#2B180E] break-keep">
                            [{rm.label}] {gear.name} {enhanceLv > 0 ? `+${enhanceLv}` : ''}
                          </div>
                          <div className="text-[16px] font-bold text-[#5C3D28]">
                            공 +{gear.attackBonus} · 체 +{gear.hpBonus}
                          </div>
                          {setMeta && (
                            <div className="text-[16px] font-bold text-[#6D28D9]">
                              {setMeta.icon} {setMeta.name} ({setCount}/3)
                              {passiveMeta ? ` · ${passiveMeta.name}` : ''}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          data-tutorial={
                            tutorialActive &&
                            tutorialStep === 5 &&
                            gear.id === welcomeGearTargetId
                              ? 'adv-equip-welcome-gear'
                              : undefined
                          }
                          onClick={() => {
                            playClickSound();
                            if (
                              tutorialActive &&
                              tutorialStep === 5 &&
                              gear.id === welcomeGearTargetId
                            ) {
                              completeTutorialGearEquip(gear.id);
                              return;
                            }
                            const res = toggleEquipCombatGear(gear.id);
                            if (res?.engravedPassiveName) {
                              showToast(
                                `🎉 ${res.engravedSetName} 패시브 각인: ${res.engravedPassiveName}!`,
                              );
                            }
                          }}
                          className={`game-btn text-[18px] gap-1 ${
                            isEquipped ? 'game-btn-mint' : 'game-btn-secondary'
                          }`}
                        >
                          {isEquipped && <Check className="w-5 h-5 stroke-[3]" />}
                          {isEquipped ? '장착 중' : '장착하기'}
                        </button>

                        <button
                          type="button"
                          data-tutorial={
                            isStep5EnhanceTarget ? 'adv-enhance-welcome-gear' : undefined
                          }
                          disabled={isMaxEnhanced && !(tutorialReplayMode && isStep5EnhanceTarget)}
                          onClick={() => {
                            const res = enhanceCombatGear(gear.id);
                            if (res.success) {
                              playPurchaseSound();
                              showToast(
                                `${gear.name} +${res.nextLevel} 강화! 공 +${res.atkGain} · 체 +${res.hpGain}`,
                              );
                            } else if (isMaxEnhanced) {
                              playClickSound();
                              showToast('이미 최대 강화(+20)예요!');
                            } else {
                              playClickSound();
                              showToast(
                                `${(enhanceCost - stars).toLocaleString()}별 더 필요해요! (+${enhanceGain.atkGain} 공)`,
                              );
                            }
                          }}
                          className={`game-btn text-[18px] gap-1 ${
                            canAffordEnhance ? 'game-btn-gold' : 'bg-[#E5DFD0] text-[#5C4F73]'
                          }`}
                        >
                          {isMaxEnhanced
                            ? '최대'
                            : tutorialReplayMode && isStep5EnhanceTarget
                              ? '강화 체험'
                              : `강화 ${enhanceCost}★`}
                        </button>
                      </div>

                      {!isEquipped && (
                        <button
                          type="button"
                          onClick={() => {
                            playClickSound();
                            if (deleteCombatGear(gear.id)) {
                              showToast(`${gear.name}을(를) 정리했어요.`);
                            }
                          }}
                          className="w-full py-1.5 rounded-xl bg-[#FFE4E6] border border-[#BE123C]/40 text-[16px] font-extrabold text-[#9F1239] cursor-pointer"
                        >
                          장비 삭제
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 영구 강화 탭 */}
        {prepTab === 'upgrade' && (
          <div className="space-y-2.5">
            {STAT_META.map((s) => {
              const lv = statUpgrades[s.key];
              const maxLv = getMaxStatLevel(s.key);
              const isMax = lv >= maxLv;
              const cost = getStatUpgradeCost(lv);
              const canBuy = !isMax && stars >= cost;
              return (
                <div key={s.key} className="kid-panel p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[20px] font-extrabold text-[#2B180E]">
                      {s.label} Lv.{lv}
                    </div>
                    <div className="text-[16px] font-bold text-[#5C3D28]">{s.desc}</div>
                  </div>
                  <button
                    type="button"
                    disabled={isMax}
                    onClick={() => {
                      if (upgradeStat(s.key)) {
                        playPurchaseSound();
                        showToast(`${s.label} Lv.${lv + 1} 강화 완료!`);
                      } else {
                        playClickSound();
                        showToast(`${(cost - stars).toLocaleString()}별 더 필요해요!`);
                      }
                    }}
                    className={`game-btn px-4 text-[18px] shrink-0 gap-1 ${
                      isMax
                        ? 'game-btn-mint'
                        : canBuy
                          ? 'game-btn-gold'
                          : 'bg-[#E5DFD0] text-[#5C4F73]'
                    }`}
                  >
                    {isMax ? (
                      'MAX'
                    ) : (
                      <>
                        <Star className="w-4 h-4 fill-[#FFFDF5] text-[#2B180E]" />
                        {cost.toLocaleString()}
                      </>
                    )}
                  </button>
                </div>
              );
            })}

            {/* 펫 고유 스킬 강화 */}
            <div className="kid-panel bg-[#EDE9FE] p-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[20px] font-extrabold text-[#2B180E] flex items-center gap-1.5">
                  <Zap className="w-5 h-5 text-[#7C3AED] shrink-0" />
                  <span>
                    {adventurePet.nickname} 스킬 Lv.{petSkillLevel}
                  </span>
                </div>
                <div className="text-[16px] font-bold text-[#5B21B6]">
                  {isAdult ? speciesMeta.awakenedSkillName : speciesMeta.skillName}
                </div>
              </div>
              {(() => {
                const isMax = petSkillLevel >= MAX_SKILL_LEVEL;
                const cost = getSkillUpgradeCost(petSkillLevel);
                const canBuy = !isMax && stars >= cost;
                return (
                  <button
                    type="button"
                    disabled={isMax}
                    onClick={() => {
                      if (upgradePetSkill(adventurePet.id)) {
                        playPurchaseSound();
                        showToast(`${adventurePet.nickname} 스킬 Lv.${petSkillLevel + 1} 강화 완료!`);
                      } else {
                        playClickSound();
                        showToast(`${(cost - stars).toLocaleString()}별 더 필요해요!`);
                      }
                    }}
                    className={`game-btn px-4 text-[18px] shrink-0 gap-1 ${
                      isMax
                        ? 'game-btn-mint'
                        : canBuy
                          ? 'game-btn-gold'
                          : 'bg-[#E5DFD0] text-[#5C4F73]'
                    }`}
                  >
                    {isMax ? 'MAX' : `${cost.toLocaleString()}★`}
                  </button>
                );
              })()}
            </div>
          </div>
        )}

        {/* 일괄 삭제 확인 모달 */}
        {bulkConfirm &&
          createPortal(
            <div
              className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60"
              role="dialog"
              aria-modal="true"
              onClick={() => setBulkConfirm(null)}
            >
              <div
                className="game-modal-frame w-full max-w-[340px] p-4 text-center space-y-3 animate-pop-in"
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="text-[22px] font-extrabold text-[#2B180E]">장비 일괄 정리</h3>
                <p className="kid-body">
                  장착 중인 장비는 지키고 {bulkConfirm.label} {bulkConfirm.count}개를 정리할까요?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setBulkConfirm(null);
                    }}
                    className="game-btn game-btn-secondary text-[18px]"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      const removed = bulkDeleteCombatGears(
                        bulkConfirm.slotFilter,
                        bulkConfirm.maxRarityOrder,
                      );
                      setBulkConfirm(null);
                      showToast(`장비 ${removed}개를 정리했어요!`);
                    }}
                    className="game-btn game-btn-primary text-[18px]"
                  >
                    정리하기
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )}
      </section>
    );
  }

  // ==================== 3. 모험 첫 화면 (100dvh 한 화면 맞춤) ====================
  return (
    <section className="h-full flex flex-col justify-between gap-2 px-3 py-2 overflow-hidden">
      {toast}

      {/* 상단: 읽기 쉬운 단계명 + 해금된 단계 선택기 + 공부 파워 배지 */}
      <div className="shrink-0 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={currentStage <= 1}
            onClick={() => {
              playClickSound();
              selectAdventureStage(currentStage - 1);
            }}
            aria-label="이전 모험 단계"
            className="game-btn game-btn-secondary w-11 h-11 rounded-2xl p-0 shrink-0"
          >
            <ChevronLeft className="w-6 h-6 stroke-[3]" />
          </button>

          <div className="text-center min-w-0 flex-1">
            <h2 className="kid-title truncate">{readableStageTitle}</h2>
            <p className="text-[15px] font-bold text-[#5C3D28] truncate">
              출전 펫: {adventurePet.nickname}
              {maxUnlockedStage > 1 ? ` · 해금 ${maxUnlockedStage}단계` : ''}
            </p>
          </div>

          <button
            type="button"
            disabled={currentStage >= maxUnlockedStage}
            onClick={() => {
              playClickSound();
              selectAdventureStage(currentStage + 1);
            }}
            aria-label="다음 모험 단계"
            className="game-btn game-btn-secondary w-11 h-11 rounded-2xl p-0 shrink-0"
          >
            <ChevronRight className="w-6 h-6 stroke-[3]" />
          </button>
        </div>

        {/* 당일 학습 완료 시 [공부 파워 +10%] 버프 활성 배지 */}
        {studyBuffActive && (
          <div
            data-testid="study-power-buff-badge"
            className="rounded-xl bg-[#DCFCE7] border-2 border-[#16A34A] px-3 py-1 flex items-center justify-center gap-1.5 text-[15px] font-extrabold text-[#14532D]"
          >
            <Zap className="w-4 h-4 fill-[#FACC15] text-[#15803D] shrink-0" />
            <span>공부 파워 +10% 적용 중! (공격력·체력 UP)</span>
          </div>
        )}
      </div>

      {/* 중단: 현재 단계 일러스트 (남은 세로 공간 유연 채움) */}
      <div className="flex-1 min-h-0 w-full no-kid-scale">
        <AdventureThemePreview
          currentStage={currentStage}
          highestStageCleared={highestStageCleared}
          adventurePet={adventurePet}
        />
      </div>

      {/* 하단: 입장료 사전 표시 + 큰 [모험 출발] 버튼 + [모험 준비] / [도전의 탑] */}
      <div className="shrink-0 space-y-2">
        <div className="kid-panel px-3 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[17px] font-extrabold">
            <span className="text-[#5C3D28]">입장료</span>
            <span className={isFreeFirstRun ? 'text-[#15803D]' : 'text-[#B45309]'}>
              {isFreeFirstRun ? '오늘 첫 모험 무료 (0별)' : `${entryPrice}별 필요`}
            </span>
          </div>

          <button
            type="button"
            data-testid="adventure-start-btn"
            onClick={handleStartClick}
            className={`game-btn kid-cta w-full gap-2 ${
              canStart
                ? isFreeFirstRun
                  ? 'game-btn-mint'
                  : 'game-btn-primary'
                : 'bg-[#E5DFD0] text-[#5C4F73]'
            }`}
          >
            <Swords className="w-6 h-6 stroke-[2.8]" />
            <span>
              {isEggLocked
                ? '부화한 펫이 필요해요'
                : limitReached
                  ? '오늘 모험 횟수 완료'
                  : stars < entryPrice
                    ? `${(entryPrice - stars).toLocaleString()}별 더 필요`
                    : '모험 출발!'}
            </span>
          </button>

          {remainingRuns !== null && (
            <p className="text-center text-[15px] font-bold text-[#5C3D28]">
              오늘 남은 모험 횟수: {remainingRuns}회
            </p>
          )}
        </div>

        {/* 보조 진입 버튼 2개: [모험 준비] & [별빛 도전의 탑] */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            data-tutorial="adv-tab-gear"
            data-testid="adventure-prep-btn"
            onClick={() => {
              playClickSound();
              setView('prep');
            }}
            className="game-btn game-btn-gold py-2.5 px-3 text-[19px] font-display gap-1.5"
          >
            <Shield className="w-5 h-5 stroke-[2.6] shrink-0" />
            <span>모험 준비</span>
          </button>

          <button
            type="button"
            data-testid="adventure-tower-btn"
            onClick={() => {
              playClickSound();
              setView('tower');
            }}
            className="game-btn game-btn-violet py-2.5 px-3 text-[19px] font-display gap-1.5"
          >
            <Sparkles className="w-5 h-5 stroke-[2.6] shrink-0" />
            <span>도전의 탑</span>
          </button>
        </div>
      </div>

      {/* 유료 모험 출발 전 입장료 확인 모달 */}
      {paidConfirmOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#2B180E]/65"
            role="dialog"
            aria-modal="true"
            onClick={() => setPaidConfirmOpen(false)}
          >
            <div
              className="game-modal-frame w-full max-w-[340px] p-5 text-center space-y-4 animate-pop-in"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-[22px] font-extrabold font-display text-[#2B180E]">
                {readableStageTitle} 출발할까요?
              </h3>
              <p className="kid-body">
                오늘 무료 모험을 이미 사용했어요.
                <br />
                <strong className="text-[#B45309]">{ADVENTURE_TICKET_PRICE}별</strong>을 내고 출발할까요?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setPaidConfirmOpen(false);
                  }}
                  className="game-btn game-btn-secondary text-[18px]"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={launchAdventureNow}
                  className="game-btn game-btn-primary text-[18px]"
                >
                  {ADVENTURE_TICKET_PRICE}별 내고 출발
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
