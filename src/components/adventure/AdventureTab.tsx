import { useFloatingToast } from '../layout/FloatingToast';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpCircle,
  Check,
  Crown,
  Lock,
  Shield,
  Sparkles,
  Star,
  Swords,
  Trash2,
  Trophy,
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
import { getUnlockedTowerCheckpoints } from '../../data/tower';
import { getPetLevelCombatBonus, getPetSpeciesById } from '../../data/pets';
import {
  ADVENTURE_TICKET_PRICE,
  MAX_SKILL_LEVEL,
  TUTORIAL_WELCOME_GEAR_TEMPLATE,
  getAdventureEntryPriceByCount,
  getMaxStatLevel,
  getPetStageLabel,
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

type AdventureSubTab = 'lobby' | 'upgrade' | 'gear';

const STAT_META: {
  key: keyof StatUpgrades;
  label: string;
  desc: string;
  color: string;
}[] = [
  { key: 'attackPower', label: '공격력', desc: '탄환·스킬 데미지 영구 증가', color: 'bg-[#FF6B9D]' },
  { key: 'maxHp', label: '체력', desc: '최대 체력 +22 영구 증가', color: 'bg-[#4ADE80]' },
  { key: 'attackSpeed', label: '공격 속도', desc: '연사 가속 (최대 도달 후 치명타 확률·피해 점감 상승)', color: 'bg-[#FFCE31]' },
  { key: 'moveSpeed', label: '이동 속도', desc: '기동력 증가 (고레벨 시 대시 쿨감·대시 후 화력 상승)', color: 'bg-[#4CC9F0]' },
];

interface BulkDeleteConfirm {
  slotFilter: EquipmentSlot | 'all';
  maxRarityOrder: number;
  label: string;
  count: number;
}

/** 모험 탭: 출전 로비 / 무한 영구 강화 / 5등급 세트 장비 관리 / 실시간 60fps 전투 */
export function AdventureTab() {
  const [subTab, setSubTab] = useState<AdventureSubTab>('lobby');
  const [lobbyMode, setLobbyMode] = useState<'adventure' | 'tower'>('adventure');
  const [selectedTowerCheckpoint, setSelectedTowerCheckpoint] = useState<number>(1);
  const [activeBattle, setActiveBattle] = useState<
    { mode: 'adventure' } | { mode: 'tower'; startFloor: number } | null
  >(null);
  const { toast: toast, show: showToast } = useFloatingToast();

  // 장비 필터 & 일괄 삭제 확인 상태
  const [slotFilter, setSlotFilter] = useState<EquipmentSlot | 'all'>('all');
  const [rarityFilter, setRarityFilter] = useState<EquipmentRarity | 'all'>('all');
  const [bulkConfirm, setBulkConfirm] = useState<BulkDeleteConfirm | null>(null);

  const stars = useGameStore((s) => s.stars);
  const pets = useGameStore((s) => s.pets);
  const adventurePet = useGameStore((s) => s.getAdventurePet());
  const currentStage = useGameStore((s) => s.currentStage);
  const highestStageCleared = useGameStore((s) => s.highestStageCleared);
  const towerHighestFloor = useGameStore((s) => s.towerHighestFloor);
  const statUpgrades = useGameStore((s) => s.statUpgrades);
  const petSkillLevel = useGameStore((s) => s.getPetSkillLevel(adventurePet.id));
  const equipmentInventory = useGameStore((s) => s.equipmentInventory);
  const equippedGear = useGameStore((s) => s.equippedGear);
  const dailyAdventureLimit = useGameStore((s) => s.parentSettings.dailyAdventureLimit);
  const todayRecord = useGameStore((s) => s.getTodayRecord());

  const setSelectedAdventurePet = useGameStore((s) => s.setSelectedAdventurePet);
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

  // Step 5 튜토리얼 대상 기본 장비 ID (이미 보유한 동일 기본 장비 포함)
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
    if (tutorialActive && tutorialStep === 5 && subTab === 'gear') {
      setSlotFilter('all');
      setRarityFilter('all');
    }
  }, [tutorialActive, tutorialStep, subTab]);

  const isAdult = adventurePet.stage === 'adult';
  const isEggLocked = adventurePet.stage === 'egg';
  const speciesMeta = getPetSpeciesById(adventurePet.speciesId);


  // 해금된 최고 체크포인트가 바뀌면 기본 선택값도 최신으로 보정
  useEffect(() => {
    const cps = getUnlockedTowerCheckpoints(towerHighestFloor);
    if (!cps.includes(selectedTowerCheckpoint)) {
      setSelectedTowerCheckpoint(cps[cps.length - 1] ?? 1);
    }
  }, [towerHighestFloor, selectedTowerCheckpoint]);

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

  const remainingRuns =
    dailyAdventureLimit === null
      ? null
      : Math.max(0, dailyAdventureLimit - todayRecord.adventuresPlayed);
  const limitReached = remainingRuns !== null && remainingRuns <= 0;
  const entryPrice = getAdventureEntryPriceByCount(todayRecord.adventuresPlayed);
  const isFreeFirstRun = entryPrice === 0;
  const canStart = !isEggLocked && !limitReached && stars >= entryPrice;

  const handleStartBattle = () => {
    if (isEggLocked) {
      playClickSound();
      showToast('알 상태에서는 모험에 나갈 수 없어요! 내 방에서 먹이를 줘서 부화시켜 주세요.');
      return;
    }
    if (limitReached) {
      playClickSound();
      showToast('오늘 설정된 모험 횟수를 모두 사용했어요!');
      return;
    }
    if (stars < entryPrice) {
      playClickSound();
      showToast(`입장권 ${entryPrice}별이 필요해요! 학습에서 별을 모아오세요.`);
      return;
    }
    if (startAdventureRun()) {
      playClickSound();
      setActiveBattle({ mode: 'adventure' });
    }
  };

  const handleStartTower = (startFloor: number) => {
    const res = startTowerRun(startFloor);
    if (!res.ok) {
      showToast(res.reason ?? '도전의 탑에 입장할 수 없어요.');
      return;
    }
    setActiveBattle({ mode: 'tower', startFloor });
  };

  // 현재 장착 중인 3부위 & 2세트·3세트 활성화 계산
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

  // 필터링된 인벤토리 (높은 등급 우선 정렬, Step 5 튜토리얼 중엔 환영 선물 장비를 최상단 배치)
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
      showToast('삭제할 대상 장비가 없어요! (장착 중 장비는 보호됩니다)');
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

  return (
    <section className="p-3 space-y-3">
      {/* 3개 서브 탭 */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => {
            playClickSound();
            setSubTab('lobby');
          }}
          className={`cartoon-btn py-2 text-xs font-extrabold flex items-center justify-center gap-1 ${
            subTab === 'lobby' ? 'bg-[#FF6B9D] text-[#FFFDF5]' : 'bg-[#FFFDF5] text-[#5C4F73]'
          }`}
        >
          <Swords className="w-3.5 h-3.5 stroke-[2.5]" />
          출전 준비
        </button>
        <button
          type="button"
          data-tutorial="adv-tab-upgrade"
          onClick={() => {
            playClickSound();
            setSubTab('upgrade');
          }}
          className={`cartoon-btn py-2 text-xs font-extrabold flex items-center justify-center gap-1 ${
            subTab === 'upgrade' ? 'bg-[#FFCE31] text-[#2B2338]' : 'bg-[#FFFDF5] text-[#5C4F73]'
          }`}
        >
          <ArrowUpCircle className="w-3.5 h-3.5 stroke-[2.5]" />
          영구 강화
        </button>
        <button
          type="button"
          data-tutorial="adv-tab-gear"
          onClick={() => {
            playClickSound();
            setSubTab('gear');
          }}
          className={`cartoon-btn py-2 text-xs font-extrabold flex items-center justify-center gap-1 ${
            subTab === 'gear' ? 'bg-[#4CC9F0] text-[#2B2338]' : 'bg-[#FFFDF5] text-[#5C4F73]'
          }`}
        >
          <Shield className="w-3.5 h-3.5 stroke-[2.5]" />
          장비 ({equipmentInventory.length})
        </button>
      </div>

      {toast}

      {/* ==================== 1. 출전 준비 로비 ==================== */}
      {subTab === 'lobby' && (
        <div className="space-y-3">
          {/* 상단 모드 전환 탭: 일반 모험 vs 별빛 도전의 탑 */}
          <div className="grid grid-cols-2 gap-1.5 bg-[#F4EBD6] p-1 rounded-2xl border-2 border-[#3D2314]">
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setLobbyMode('adventure');
              }}
              className={`py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                lobbyMode === 'adventure'
                  ? 'bg-[#FF6B9D] text-white border-2 border-[#3D2314] shadow-[0_2px_0_#3D2314]'
                  : 'text-[#6B4630] hover:bg-white/50'
              }`}
            >
              <Swords className="w-3.5 h-3.5 stroke-[2.5]" />
              일반 모험
            </button>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setLobbyMode('tower');
              }}
              className={`py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                lobbyMode === 'tower'
                  ? 'bg-[#7C3AED] text-white border-2 border-[#3D2314] shadow-[0_2px_0_#3D2314]'
                  : 'text-[#5B21B6] hover:bg-white/50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 stroke-[2.5]" />
              별빛 도전의 탑
            </button>
          </div>

          {/* 출전 펫 선택 (내 방 대표 펫과 독립) */}
          <div className="cartoon-card bg-[#FFFDF7] p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-[#3D2314] flex items-center gap-1">
                <Crown className="w-3.5 h-3.5 text-[#FF944D] stroke-[2.6]" />
                출전 펫 선택
              </h3>
              <span className="text-[11px] font-bold text-[#7D5A44]">
                오늘 모험: {remainingRuns === null ? '무제한' : `${remainingRuns}회 남음`}
              </span>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {pets.map((pet) => {
                const locked = pet.stage === 'egg';
                const selected = !locked && adventurePet.id === pet.id;
                const petAdult = pet.stage === 'adult';
                return (
                  <button
                    key={pet.id}
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      playClickSound();
                      setSelectedAdventurePet(pet.id);
                    }}
                    className={`cartoon-btn px-2.5 py-2 min-w-[82px] flex flex-col items-center gap-1 shrink-0 relative ${
                      locked
                        ? 'bg-[#E5DFD0] text-[#9E95B0] opacity-75 cursor-not-allowed'
                        : selected
                          ? 'bg-[#FFCE31] text-[#3D2314]'
                          : 'bg-[#FFF8E7] text-[#5C4F73]'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-xl bg-white/80 border-2 border-[#3D2314] p-0.5 relative">
                      <PetIllustration
                        speciesId={pet.speciesId}
                        stage={pet.stage}
                        showShadow={false}
                      />
                      {locked && (
                        <span className="absolute inset-0 bg-[#2B2338]/45 rounded-lg flex items-center justify-center">
                          <Lock className="w-4 h-4 text-white stroke-[2.6]" />
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-extrabold leading-tight truncate max-w-[74px]">
                      {pet.nickname}
                    </span>
                    <span className="text-[9px] font-bold leading-none">
                      {locked
                        ? '부화 필요'
                        : petAdult
                          ? `성체 Lv.${pet.level ?? 1}`
                          : getPetStageLabel(pet.stage)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 선택된 출전 펫 요약 */}
            <div className="cartoon-card-sm bg-[#FFF8E7] px-2.5 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-display text-xs text-[#3D2314]">
                    {adventurePet.nickname} ({getPetStageLabel(adventurePet.stage)})
                  </span>
                  {isAdult && (
                    <span className="cartoon-badge bg-[#FFCF33] px-1.5 py-0.5 text-[9px] font-extrabold text-[#3D2314]">
                      성체 Lv.{adventurePet.level ?? 1} (+
                      {Math.round(
                        (0.35 + getPetLevelCombatBonus(adventurePet.level ?? 1)) * 100,
                      )}
                      %)
                    </span>
                  )}
                </div>
                <p className="text-[10px] font-bold text-[#6B4630] mt-0.5 truncate">
                  고유 스킬 Lv.{petSkillLevel} [
                  {isAdult ? speciesMeta.awakenedSkillName : speciesMeta.skillName}]
                </p>
              </div>
              {highestStageCleared > 0 && (
                <div className="shrink-0 text-right">
                  <div className="text-[9px] font-bold text-[#7D5A44]">최고 기록</div>
                  <div className="font-num text-xs font-extrabold text-[#D97706] flex items-center justify-end gap-0.5">
                    <Trophy className="w-3 h-3" />
                    STAGE {highestStageCleared}
                  </div>
                </div>
              )}
            </div>

            {/* 활성화된 2세트/3세트 효과 요약 */}
            {setStatus.tier >= 2 && setStatus.visual && setStatus.setMeta && (
              <div
                className="rounded-xl border-2 px-2.5 py-1.5 flex items-center gap-2"
                style={{
                  borderColor: setStatus.visual.primary,
                  backgroundColor: `${setStatus.visual.primary}18`,
                }}
              >
                <span className="text-base">{setStatus.visual.icon}</span>
                <div className="min-w-0">
                  <div className="text-[10px] font-extrabold text-[#3D2314]">
                    {setStatus.setMeta.name} ({setStatus.tier}/3 활성) ·{' '}
                    {setStatus.visual.twoSetBonus.label}
                  </div>
                  <div className="text-[9.5px] font-bold text-[#6B4630] truncate">
                    {setStatus.tier === 3 && activeSet.passiveMeta
                      ? `3세트 패시브: ${activeSet.passiveMeta.name} · ${setStatus.visual.threeSetVisualDesc}`
                      : `2세트 발밑 오라 활성! 1부위 더 장착하면 3세트 풀 이펙트 해금`}
                  </div>
                </div>
              </div>
            )}
          </div>

          {lobbyMode === 'tower' ? (
            <TowerLobby
              selectedCheckpoint={selectedTowerCheckpoint}
              onSelectCheckpoint={setSelectedTowerCheckpoint}
              onStartTower={handleStartTower}
              isEggLocked={isEggLocked}
            />
          ) : (
            <>
              {/* 현재 도전 스테이지 테마 일러스트 미리보기 카드 */}
              <AdventureThemePreview
                currentStage={currentStage}
                highestStageCleared={highestStageCleared}
                adventurePet={adventurePet}
              />

              {/* 모험 출발 버튼 (하루 첫 모험 무료 · 두 번째부터 50★) */}
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={handleStartBattle}
                  className={`cartoon-btn w-full py-3.5 text-base font-extrabold flex items-center justify-center gap-2 ${
                    canStart
                      ? isFreeFirstRun
                        ? 'bg-[#4ADE80] text-[#2B2338]'
                        : 'bg-[#FF6B9D] text-[#FFFDF5]'
                      : 'bg-[#E5DFD0] text-[#8E83A3]'
                  }`}
                >
                  <Swords className="w-5 h-5 stroke-[2.6]" />
                  <span>
                    {isEggLocked
                      ? '부화한 펫을 선택해 주세요'
                      : limitReached
                        ? '오늘 모험 횟수 완료'
                        : isFreeFirstRun
                          ? `오늘 첫 모험 무료! STAGE ${currentStage} 출발!`
                          : `${entryPrice}★ STAGE ${currentStage} 출발하기!`}
                  </span>
                </button>
                <p className="text-center text-[11px] font-bold text-[#7D5A44]">
                  {isFreeFirstRun
                    ? `부화 펫 하루 첫 모험 무료 · 두 번째부터 ${ADVENTURE_TICKET_PRICE}별`
                    : `오늘 무료 모험 완료 · 추가 모험 ${ADVENTURE_TICKET_PRICE}별`}
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {/* ==================== 2. 영구 강화 (4대 스탯 Lv.999 + 펫별 개별 스킬 Lv.100) ==================== */}
      {subTab === 'upgrade' && (
        <div className="space-y-2.5">
          {STAT_META.map((s) => {
            const lv = statUpgrades[s.key];
            const maxLv = getMaxStatLevel(s.key);
            const isMax = lv >= maxLv;
            const cost = getStatUpgradeCost(lv);
            const canBuy = !isMax && stars >= cost;
            return (
              <div
                key={s.key}
                className="cartoon-card-sm bg-[#FFFDF5] p-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-11 h-10 rounded-xl border-2 border-[#2B2338] flex items-center justify-center font-extrabold text-[11px] text-[#2B2338] shrink-0 ${s.color}`}
                  >
                    Lv.{lv}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-[#2B2338]">
                      {s.label} ({lv}/{maxLv})
                    </div>
                    <div className="text-[11px] font-bold text-[#6B5E80] truncate">
                      {s.desc}
                    </div>
                  </div>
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
                      showToast(`학습 별 ${cost.toLocaleString()}개가 필요해요!`);
                    }
                  }}
                  className={`cartoon-btn px-3 py-2 text-xs font-extrabold flex items-center gap-1 shrink-0 ${
                    isMax
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : canBuy
                        ? 'bg-[#FFCE31] text-[#2B2338]'
                        : 'bg-[#E5DFD0] text-[#8E83A3]'
                  }`}
                >
                  {isMax ? (
                    'MAX'
                  ) : (
                    <>
                      <Star className="w-3.5 h-3.5 fill-[#FFFDF5] text-[#2B2338]" />
                      {cost.toLocaleString()}
                    </>
                  )}
                </button>
              </div>
            );
          })}

          {/* 펫별 개별 스킬 강화 (Lv.1 ~ Lv.100) */}
          <div className="cartoon-card bg-[#EDE9FE] p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#5B21B6]">
                펫별 고유 스킬 개별 강화 (강화할 펫 선택)
              </span>
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {pets
                .filter((p) => p.stage !== 'egg')
                .map((pet) => {
                  const selected = pet.id === adventurePet.id;
                  return (
                    <button
                      key={pet.id}
                      type="button"
                      onClick={() => {
                        playClickSound();
                        setSelectedAdventurePet(pet.id);
                      }}
                      className={`shrink-0 px-2.5 py-1 rounded-full border-2 border-[#2B2338] text-[10px] font-extrabold cursor-pointer ${
                        selected
                          ? 'bg-[#FFCE31] text-[#2B2338]'
                          : 'bg-white text-[#5B21B6]'
                      }`}
                    >
                      {pet.nickname}
                    </button>
                  );
                })}
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#A78BFA] border-2 border-[#2B2338] flex items-center justify-center shrink-0">
                  <Zap className="w-5 h-5 text-[#FFFDF5] stroke-[2.5]" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[#2B2338] truncate">
                    {adventurePet.nickname} 스킬 (Lv.{petSkillLevel}/{MAX_SKILL_LEVEL})
                  </div>
                  <div className="text-[11px] font-bold text-[#5B21B6] truncate">
                    [{isAdult ? speciesMeta.awakenedSkillName : speciesMeta.skillName}] 위력·범위·충전 강화
                  </div>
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
                        showToast(
                          `${adventurePet.nickname} 스킬 Lv.${petSkillLevel + 1} 강화 완료!`,
                        );
                      } else {
                        playClickSound();
                        showToast(`학습 별 ${cost.toLocaleString()}개가 필요해요!`);
                      }
                    }}
                    className={`cartoon-btn px-3 py-2 text-xs font-extrabold flex items-center gap-1 shrink-0 ${
                      isMax
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : canBuy
                          ? 'bg-[#FFCE31] text-[#2B2338]'
                          : 'bg-[#E5DFD0] text-[#8E83A3]'
                    }`}
                  >
                    {isMax ? (
                      'MAX'
                    ) : (
                      <>
                        <Star className="w-3.5 h-3.5 fill-[#FFFDF5] text-[#2B2338]" />
                        {cost.toLocaleString()}
                      </>
                    )}
                  </button>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ==================== 3. 5등급 세트 장비 관리 & 일괄 삭제 ==================== */}
      {subTab === 'gear' && (
        <div className="space-y-2.5">
          {/* 현재 장착 중인 3개 슬롯 (실제 장비 PNG + 5등급 오라) */}
          <div className="grid grid-cols-3 gap-2">
            {(['hat', 'cape', 'charm'] as EquipmentSlot[]).map((slot) => {
              const gear = equipmentInventory.find((g) => g.id === equippedGear[slot]);
              const rm = gear ? RARITY_META[gear.rarity] : null;
              const vis = gear ? getRarityVisualClasses(gear.rarity) : null;
              return (
                <div
                  key={slot}
                  className={`rounded-2xl border-[2.5px] border-b-[4px] p-2 text-center flex flex-col items-center ${
                    vis ? vis.cardClass : 'bg-[#FFFDF5]'
                  }`}
                  style={{
                    borderColor: rm ? rm.border : '#2B2338',
                  }}
                >
                  <div className="text-[10px] font-extrabold text-[#6B5E80]">
                    {GEAR_SLOT_LABELS[slot]}
                  </div>
                  <div
                    className={`w-11 h-11 my-1 rounded-xl border-2 p-1 flex items-center justify-center ${
                      vis ? vis.iconFrameClass : 'bg-[#EFE6D2]/60 border-dashed border-[#B0A18E]'
                    }`}
                  >
                    {gear ? (
                      <img
                        src={getGearIconUrl(gear)}
                        alt={gear.name}
                        className="w-full h-full object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,0.2)]"
                      />
                    ) : (
                      <span className="text-[10px] font-bold text-[#9A8B7A]">빈 슬롯</span>
                    )}
                  </div>
                  <div className="text-[11px] font-extrabold text-[#2B2338] truncate w-full">
                    {gear ? gear.name : '비어 있음'}
                  </div>
                  {gear && (
                    <div className="text-[9.5px] font-bold text-[#4A3F5C]">
                      공+{gear.attackBonus} 체+{gear.hpBonus}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* 활성 2세트·3세트 시각 이펙트 미리보기 & 패시브 배너 */}
          {setStatus.tier >= 2 && setStatus.visual && setStatus.setMeta ? (
            <div
              className="cartoon-card-sm p-2.5 space-y-1.5"
              style={{
                background: `linear-gradient(135deg, ${setStatus.visual.primary}20, ${setStatus.visual.secondary}26)`,
                borderColor: setStatus.visual.primary,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-lg">{setStatus.visual.icon}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#3D2314] truncate">
                      {setStatus.setMeta.name} · {setStatus.tier}/3 세트 활성!
                    </div>
                    <div className="text-[10px] font-bold text-[#5B21B6]">
                      2세트: {setStatus.visual.twoSetBonus.label} + 전투 발밑 회전 오라
                    </div>
                  </div>
                </div>
                <span
                  className="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold text-white shrink-0"
                  style={{ backgroundColor: setStatus.visual.primary }}
                >
                  {setStatus.tier === 3 ? '풀세트 VFX' : '2세트 오라'}
                </span>
              </div>

              {setStatus.tier === 3 ? (
                <div className="rounded-lg bg-white/75 px-2 py-1.5 text-[10px] font-bold text-[#3D2314] space-y-0.5">
                  <div>✨ 3세트 시각 이펙트: {setStatus.visual.threeSetVisualDesc}</div>
                  {activeSet.passiveMeta && (
                    <div className="text-[#5B21B6]">
                      {activeSet.passiveMeta.icon} 고정 패시브 [{activeSet.passiveMeta.name}]:{' '}
                      {activeSet.passiveMeta.description}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-[10px] font-bold text-[#6B4630]">
                  💡 같은 세트 장비를 1부위 더 장착하면 발뒤꿈치 잔상·투사체 글로우·5타 파동·내 방 오라가 해금돼요!
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-[#FFF8E7] border border-[#E7D8BE] px-2.5 py-2 text-[10px] font-bold text-[#7D5A44]">
              ✨ 같은 세트 장비 2부위 장착 시 <span className="text-[#3D2314]">발밑 테마 오라+보너스</span>, 3부위 풀장착 시{' '}
              <span className="text-[#5B21B6]">이동 잔상·투사체 글로우·특수 파동·내 방 별빛 오라</span>가 발동돼요!
            </div>
          )}

          {/* 부위 & 등급 필터 + 원클릭 일괄 정리 도구 */}
          <div className="cartoon-card-sm bg-[#FFFDF7] p-2.5 space-y-2">
            <div className="flex gap-1 overflow-x-auto">
              {(['all', 'hat', 'cape', 'charm'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setSlotFilter(s);
                  }}
                  className={`px-2.5 py-1 rounded-full border-2 border-[#3D2314] text-[10px] font-extrabold shrink-0 cursor-pointer ${
                    slotFilter === s ? 'bg-[#FFCF33] text-[#3D2314]' : 'bg-white text-[#6B4630]'
                  }`}
                >
                  {s === 'all' ? '전체 부위' : GEAR_SLOT_LABELS[s]}
                </button>
              ))}
            </div>

            <div className="flex gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setRarityFilter('all');
                }}
                className={`px-2 py-0.5 rounded-full border border-[#3D2314] text-[10px] font-extrabold shrink-0 cursor-pointer ${
                  rarityFilter === 'all' ? 'bg-[#3D2314] text-white' : 'bg-white text-[#6B4630]'
                }`}
              >
                전체 등급
              </button>
              {RARITY_ORDER_LIST.map((r) => {
                const rm = RARITY_META[r];
                const active = rarityFilter === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setRarityFilter(r);
                    }}
                    className="px-2 py-0.5 rounded-full border border-[#3D2314] text-[10px] font-extrabold shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: active ? rm.border : rm.bg,
                      color: active ? '#FFFFFF' : rm.text,
                    }}
                  >
                    {rm.label}
                  </button>
                );
              })}
            </div>

            {/* 원클릭 일괄 삭제 버튼 3종 */}
            <div className="flex items-center gap-1.5 pt-1 border-t border-[#EFE3CC] flex-wrap">
              <span className="text-[10px] font-extrabold text-[#6B4630] flex items-center gap-0.5">
                <Trash2 className="w-3 h-3" />
                일괄 정리:
              </span>
              <button
                type="button"
                onClick={() => openBulkConfirm(1, '일반')}
                className="px-2 py-0.5 rounded-lg bg-[#F3F4F6] border border-[#3D2314] text-[10px] font-extrabold text-[#374151] cursor-pointer"
              >
                일반 삭제
              </button>
              <button
                type="button"
                onClick={() => openBulkConfirm(2, '고급 이하')}
                className="px-2 py-0.5 rounded-lg bg-[#DCFCE7] border border-[#3D2314] text-[10px] font-extrabold text-[#15803D] cursor-pointer"
              >
                고급 이하 삭제
              </button>
              <button
                type="button"
                onClick={() => openBulkConfirm(3, '희귀 이하')}
                className="px-2 py-0.5 rounded-lg bg-[#DBEAFE] border border-[#3D2314] text-[10px] font-extrabold text-[#1D4ED8] cursor-pointer"
              >
                희귀 이하 삭제
              </button>
            </div>
          </div>

          {/* 보유 장비 인벤토리 */}
          {filteredGears.length === 0 ? (
            <div className="cartoon-card bg-[#FFFDF5] p-5 text-center space-y-1.5">
              <Sparkles className="w-7 h-7 mx-auto text-[#4CC9F0]" />
              <p className="text-xs font-extrabold text-[#2B2338]">
                {equipmentInventory.length === 0
                  ? '아직 획득한 전투 장비가 없어요!'
                  : '해당 필터 조건에 맞는 장비가 없어요.'}
              </p>
              <p className="text-[11px] font-bold text-[#6B5E80]">
                모험에서 일반 방 상자와 보스를 물리쳐 5등급·세트 장비를 파밍해 보세요.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredGears.map((gear) => {
                const rm = RARITY_META[gear.rarity] ?? RARITY_META.common;
                const vis = getRarityVisualClasses(gear.rarity);
                const isEquipped = equippedGear[gear.slot] === gear.id;
                const setMeta = gear.setId ? GEAR_SETS[gear.setId] : null;
                const setCount = gear.setId ? equippedSetCounts[gear.setId] ?? 0 : 0;
                const passiveMeta = gear.lockedSetPassiveId
                  ? SET_PASSIVE_MAP[gear.lockedSetPassiveId]
                  : null;
                const synergyActive =
                  gear.synergyPetId && gear.synergyPetId === adventurePet.speciesId;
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
                    className={`rounded-2xl p-2.5 flex items-center justify-between gap-2.5 border-[2.5px] border-b-[4px] ${vis.cardClass}`}
                    style={{ borderColor: rm.border }}
                  >
                    {/* 장비 실제 PNG 아이콘 + 5등급 오라 프레임 */}
                    <div
                      className={`w-13 h-13 rounded-2xl border-2 p-1.5 flex items-center justify-center shrink-0 relative ${vis.iconFrameClass}`}
                    >
                      <img
                        src={getGearIconUrl(gear)}
                        alt={gear.name}
                        className="w-full h-full object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,0.22)]"
                      />
                      {gear.rarity === 'legendary' && (
                        <span className="absolute -top-1.5 -right-1.5 text-xs animate-star-twinkle">
                          ✨
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span
                          className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-full bg-white border border-[#2B2338]"
                          style={{ color: rm.text }}
                        >
                          {rm.label} · {GEAR_SLOT_LABELS[gear.slot]}
                        </span>
                        {gear.dropStage && (
                          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#FFF8E7] border border-[#3D2314]/40 text-[#7D5A44]">
                            S{gear.dropStage}
                          </span>
                        )}
                        <span className="text-xs font-extrabold text-[#2B2338] truncate">
                          {gear.name}
                        </span>
                        {enhanceLv > 0 && (
                          <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#FEF08A] border border-[#3D2314] text-[#B45309]">
                            +{enhanceLv}
                          </span>
                        )}
                      </div>

                      <div className="text-[10.5px] font-bold text-[#4A3F5C]">
                        공 +{gear.attackBonus} · 체 +{gear.hpBonus}
                        {gear.moveSpeedBonus > 0 ? ` · 이속 +${gear.moveSpeedBonus}` : ''}
                        {gear.attackSpeedBonus > 0
                          ? ` · 공속 +${Math.round(gear.attackSpeedBonus * 100)}%`
                          : ''}
                        {gear.critChanceBonus
                          ? ` · 치명 +${Math.round(gear.critChanceBonus * 100)}%`
                          : ''}
                      </div>

                      {gear.specialEffect && (
                        <div className="text-[10px] font-extrabold text-[#6D28D9]">
                          ★ {gear.specialEffect}
                        </div>
                      )}

                      {/* 펫 전용 시너지 표시 */}
                      {gear.synergyDesc && (
                        <div
                          className={`text-[10px] font-extrabold ${
                            synergyActive ? 'text-[#15803D]' : 'text-[#6B7280]'
                          }`}
                        >
                          🐾 {gear.synergyDesc} ({synergyActive ? '발동 중' : '미발동'})
                        </div>
                      )}

                      {/* 3부위 세트 진행도 & 최초 1회 고정 랜덤 패시브 표시 */}
                      {setMeta && (
                        <div className="text-[10px] font-extrabold text-[#7C3AED]">
                          {setMeta.icon} {setMeta.name} ({setCount}/3) ·{' '}
                          {passiveMeta
                            ? `고정 패시브: ${passiveMeta.icon} ${passiveMeta.name}`
                            : '고정 패시브: ??? (3부위 장착 시 각인)'}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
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
                              `🎉 ${res.engravedSetName} 패시브 각인 완료: ${res.engravedPassiveName}!`,
                            );
                          }
                        }}
                        className={`cartoon-btn px-2.5 py-1.5 text-[11px] font-extrabold flex items-center gap-1 ${
                          isEquipped
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FFFDF5] text-[#2B2338]'
                        }`}
                      >
                        {isEquipped && <Check className="w-3 h-3 stroke-[3]" />}
                        {isEquipped ? '장착 중' : '장착'}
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
                              `✨ ${gear.name} +${res.nextLevel} 강화! 공 +${res.atkGain} · 체 +${res.hpGain}`,
                            );
                          } else if (isMaxEnhanced) {
                            playClickSound();
                            showToast('이미 최대 강화(+20)에 도달한 장비예요!');
                          } else {
                            playClickSound();
                            showToast(`강화 비용 ${enhanceCost}별이 부족해요! (+${enhanceGain.atkGain} 공 / +${enhanceGain.hpGain} 체)`);
                          }
                        }}
                        className={`cartoon-btn px-2 py-1 text-[10px] font-extrabold flex items-center gap-0.5 ${
                          canAffordEnhance
                            ? 'bg-[#FFCE31] text-[#3D2314]'
                            : 'bg-[#E5DFD0] text-[#8E83A3]'
                        }`}
                      >
                        <ArrowUpCircle className="w-3 h-3 stroke-[2.6]" />
                        {isMaxEnhanced
                          ? 'MAX'
                          : tutorialReplayMode && isStep5EnhanceTarget
                            ? '강화 체험'
                            : `강화 ${enhanceCost}★`}
                      </button>

                      <button
                        type="button"
                        disabled={isEquipped}
                        onClick={() => {
                          playClickSound();
                          if (deleteCombatGear(gear.id)) {
                            showToast(`${gear.name}을(를) 정리했어요.`);
                          }
                        }}
                        aria-label="장비 삭제"
                        className={`px-2 py-0.5 rounded-lg border border-[#3D2314] text-[10px] font-extrabold flex items-center gap-0.5 ${
                          isEquipped
                            ? 'bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed'
                            : 'bg-[#FFE4E6] text-[#BE123C] cursor-pointer'
                        }`}
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                        {isEquipped ? '보호' : '삭제'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 일괄 삭제 확인 모달 (Portal 최상위 z-[9999]) */}
      {bulkConfirm &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 bg-black/60"
            role="dialog"
            aria-modal="true"
            onClick={() => setBulkConfirm(null)}
          >
            <div
              className="cartoon-card w-full max-w-[340px] bg-[#FFFDF7] p-4 text-center space-y-3 animate-pop-in"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-base font-extrabold text-[#3D2314]">장비 일괄 정리</h3>
              <p className="text-xs font-bold text-[#6B4630] leading-relaxed">
                장착 중인 장비는 제외하고
                <br />
                <span className="font-extrabold text-[#BE123C]">
                  {bulkConfirm.label} 장비 {bulkConfirm.count}개
                </span>
                를 삭제할까요?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setBulkConfirm(null);
                  }}
                  className="cartoon-btn py-2 text-xs font-extrabold bg-white text-[#3D2314]"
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
                    showToast(`장비 ${removed}개를 깔끔하게 정리했어요!`);
                  }}
                  className="cartoon-btn py-2 text-xs font-extrabold bg-[#FF6B9D] text-white"
                >
                  삭제하기
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
