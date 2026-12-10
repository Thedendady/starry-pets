import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, Check, Crown, Medal, Sparkles, Trophy, X } from 'lucide-react';
import {
  ALL_BADGES,
  BADGE_CATEGORY_LABELS,
  type BadgeCategory,
  type BadgeMeta,
} from '../../data/badges';
import {
  ADULT_COMBAT_STAT_BONUS,
  ADULT_MOVE_SPEED_BONUS_PCT,
  ADULT_SKILL_POWER_MULT,
  PET_GROWTH_THRESHOLDS,
  PET_SPECIES_LIST,
  getPetBasicAttackLabel,
  getPetCombatAbilityTag,
  getPetLevelCombatBonus,
  getPetNextLevelDeltaPct,
  getPetSpeciesById,
  getPetTotalAdultBonusPct,
} from '../../data/pets';
import { countUniqueSolvedInStage } from '../../data/quizzes';
import { STAGE_CONFIGS } from '../../data/stages';
import {
  PET_LEVELUP_BONUS_STARS,
  getPetGrowthProgress,
  getPetStageLabel,
  useGameStore,
} from '../../store/useGameStore';
import type { TrophyTier } from '../../types/game';
import { playClickSound } from '../../utils/sound';
import { PetIllustration } from './PetIllustration';

interface ShowcaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenBadgeCollection?: () => void;
}

const TROPHY_STYLE: Record<
  TrophyTier,
  { label: string; shortLabel: string; color: string; bg: string; imgUrl?: string }
> = {
  none: { label: '미획득', shortLabel: '미획득', color: '#9CA3AF', bg: '#EFECE4' },
  bronze: {
    label: '동 트로피',
    shortLabel: '동',
    color: '#B45309',
    bg: '#FDE68A',
    imgUrl: '/assets/items/trophy_bronze.webp',
  },
  silver: {
    label: '은 트로피',
    shortLabel: '은',
    color: '#475569',
    bg: '#E2E8F0',
    imgUrl: '/assets/items/trophy_silver.webp',
  },
  gold: {
    label: '금 트로피',
    shortLabel: '금',
    color: '#D97706',
    bg: '#FEF08A',
    imgUrl: '/assets/items/trophy_gold.webp',
  },
};

const EMPTY_IDS: string[] = [];

const BADGE_FILTER_TABS: { id: 'all' | BadgeCategory; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'attendance', label: BADGE_CATEGORY_LABELS.attendance },
  { id: 'english', label: BADGE_CATEGORY_LABELS.english },
  { id: 'math', label: BADGE_CATEGORY_LABELS.math },
  { id: 'korean', label: BADGE_CATEGORY_LABELS.korean },
  { id: 'habit', label: BADGE_CATEGORY_LABELS.habit },
  { id: 'pet', label: BADGE_CATEGORY_LABELS.pet },
  { id: 'decor', label: BADGE_CATEGORY_LABELS.decor },
  { id: 'adventure', label: BADGE_CATEGORY_LABELS.adventure },
  { id: 'tower', label: BADGE_CATEGORY_LABELS.tower },
];

/** 배열을 선반 한 줄 단위로 분할 */
function chunkRows<T>(items: readonly T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

/** 명예 진열장 모달: [피규어 & 펫] 탭 + [뱃지 도감] 탭 */
export function ShowcaseModal({
  isOpen,
  onClose,
  onOpenBadgeCollection,
}: ShowcaseModalProps) {
  const [modalTab, setModalTab] = useState<'figures' | 'badges'>('figures');
  const [badgeFilter, setBadgeFilter] = useState<'all' | BadgeCategory>('all');

  const pets = useGameStore((s) => s.pets);
  const currentPetId = useGameStore((s) => s.currentPetId);
  const currentPet = useGameStore((s) => s.getCurrentPet());
  const adultPetFigures = useGameStore((s) => s.adultPetFigures);
  const stageProgress = useGameStore((s) => s.stageProgress);
  const unlockedBadgeIds = useGameStore((s) => s.unlockedBadgeIds);
  const seenUnlockedBadgeIds = useGameStore((s) => s.seenUnlockedBadgeIds) ?? EMPTY_IDS;
  const totalProblemsSolved = useGameStore((s) => s.totalProblemsSolved);
  const perfectSetCount = useGameStore((s) => s.perfectSetCount);
  const solvedQuestionIds = useGameStore((s) => s.solvedQuestionIds);
  const highScoreStreakByKey = useGameStore((s) => s.highScoreStreakByKey);
  const masteredStageKeys = useGameStore((s) => s.masteredStageKeys);
  const towerHighestFloor = useGameStore((s) => s.towerHighestFloor);
  const towerTotalRuns = useGameStore((s) => s.towerTotalRuns);
  const towerTotalMonstersKilled = useGameStore((s) => s.towerTotalMonstersKilled);
  const towerDefeatedBossIds = useGameStore((s) => s.towerDefeatedBossIds);
  const towerPetHighestFloors = useGameStore((s) => s.towerPetHighestFloors);
  const towerPetDefeatedBossIds = useGameStore((s) => s.towerPetDefeatedBossIds);
  const setCurrentPet = useGameStore((s) => s.setCurrentPet);

  if (!isOpen) return null;

  const earnedTrophies = Object.values(stageProgress).filter(
    (st) => st.trophyTier !== 'none',
  );
  const unseenBadgeCount = unlockedBadgeIds.filter(
    (id) => !seenUnlockedBadgeIds.includes(id),
  ).length;
  const maxAdultPetLevel = pets.reduce(
    (max, p) => (p.stage === 'adult' ? Math.max(max, p.level ?? 1) : max),
    0,
  );

  const petFigureRows = chunkRows(PET_SPECIES_LIST, 3);
  const bossShelfRows = chunkRows(STAGE_CONFIGS, 2);

  // 선택된 대표 펫 기준 성장 단계 & 능력 변화 가이드 수치 계산
  const currentSpeciesMeta = getPetSpeciesById(currentPet.speciesId);
  const currentBasicAttack = getPetBasicAttackLabel(currentPet.speciesId);
  const currentGrowth = getPetGrowthProgress(
    currentPet.exp,
    currentPet.level ?? 1,
    currentPet.levelExp ?? 0,
  );
  const adultBaseBonusPct = Math.round(ADULT_COMBAT_STAT_BONUS * 100);
  const adultLevelBonusPct = Math.round(getPetLevelCombatBonus(currentGrowth.level) * 100);
  const totalAdultBonusPct = getPetTotalAdultBonusPct(currentGrowth.level);
  const nextLevelDeltaPct = getPetNextLevelDeltaPct(currentGrowth.level);

  const getBadgeProgress = (badge: BadgeMeta): number => {
    if (unlockedBadgeIds.includes(badge.id)) return badge.target;
    if (badge.id.startsWith('clear_') && badge.subject && badge.grade) {
      return Math.min(
        badge.target,
        countUniqueSolvedInStage(badge.subject, badge.grade, solvedQuestionIds),
      );
    }
    if (badge.id.startsWith('master_') && badge.subject && badge.grade) {
      const key = `${badge.subject}_${badge.grade}`;
      if (masteredStageKeys.includes(key)) return 3;
      return Math.min(3, highScoreStreakByKey[key] ?? 0);
    }
    if (badge.id.startsWith('pet_lv_')) {
      return Math.min(badge.target, maxAdultPetLevel);
    }
    if (badge.id.startsWith('tower_floor_')) {
      return Math.min(badge.target, towerHighestFloor);
    }
    if (badge.id.startsWith('tower_boss_dex_')) {
      return Math.min(badge.target, towerDefeatedBossIds.length);
    }
    if (badge.id.startsWith('tower_boss_B')) {
      const bossId = badge.id.replace('tower_boss_', '');
      return towerDefeatedBossIds.includes(bossId) ? 1 : 0;
    }
    if (badge.id.startsWith('tower_run_')) {
      return Math.min(badge.target, towerTotalRuns);
    }
    if (badge.id.startsWith('tower_kill_')) {
      return Math.min(badge.target, towerTotalMonstersKilled);
    }
    if (badge.id.startsWith('tower_pet_')) {
      const floorMatch = badge.id.match(/^tower_pet_([a-z]+)_f(\d+)$/);
      if (floorMatch) {
        const sp = floorMatch[1] as keyof typeof towerPetHighestFloors;
        return Math.min(badge.target, towerPetHighestFloors[sp] ?? 0);
      }
      const bossMatch = badge.id.match(/^tower_pet_([a-z]+)_b(\d+)$/);
      if (bossMatch) {
        const sp = bossMatch[1] as keyof typeof towerPetDefeatedBossIds;
        return Math.min(badge.target, (towerPetDefeatedBossIds[sp] ?? []).length);
      }
    }
    if (badge.category === 'english' || badge.category === 'math' || badge.category === 'korean') {
      return Math.min(badge.target, totalProblemsSolved);
    }
    return Math.min(badge.target, perfectSetCount);
  };

  const filteredBadges =
    badgeFilter === 'all'
      ? ALL_BADGES
      : ALL_BADGES.filter((b) => b.category === badgeFilter);

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="showcase-title"
      onClick={() => {
        playClickSound();
        onClose();
      }}
    >
      <div
        className="game-modal-frame w-full max-w-[420px] max-h-[85dvh] flex flex-col overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="game-modal-header flex items-center justify-between bg-gradient-to-r from-[#FFE375] to-[#FFCA3A] px-4 py-3 shrink-0">
          <div className="flex items-center gap-2 text-[#3D2314]">
            <Award className="w-5 h-5 stroke-[2.5]" />
            <h2 id="showcase-title" className="text-base font-extrabold">
              명예 진열장 & 뱃지 도감
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              onClose();
            }}
            aria-label="진열장 닫기"
            className="game-btn game-btn-secondary w-10 h-10 rounded-xl p-0 shrink-0"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* 2개 서브 탭 */}
        <div className="grid grid-cols-2 gap-2 p-2.5 bg-[#FFF6DF] border-b-2 border-[#EFE3CC] shrink-0">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setModalTab('figures');
            }}
            className={`game-btn py-2 text-xs gap-1 ${
              modalTab === 'figures' ? 'game-btn-sky' : 'game-btn-secondary text-[#6B4630]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 stroke-[2.5]" />
            피규어 & 내 펫
          </button>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              if (onOpenBadgeCollection) {
                onOpenBadgeCollection();
              } else {
                setModalTab('badges');
              }
            }}
            className={`game-btn py-2 text-xs gap-1 relative ${
              modalTab === 'badges' ? 'game-btn-primary' : 'game-btn-secondary text-[#6B4630]'
            }`}
          >
            <Medal className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>
              뱃지 도감 ({unlockedBadgeIds.length}/{ALL_BADGES.length})
            </span>
            {unseenBadgeCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-[#FF6B9D] text-[#FFFDF7] border border-[#3D2314] text-[9px] font-extrabold leading-tight">
                NEW
              </span>
            )}
          </button>
        </div>

        {/* 스크롤 본문 */}
        {modalTab === 'figures' ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
            {/* 1. 보유한 펫 목록 (대표 펫 교체) */}
            <div className="space-y-2">
              <div className="game-section-ribbon game-ribbon-gold">
                <Crown className="w-3.5 h-3.5 text-[#B45309]" />
                <span>보유 펫 ({pets.length}마리) · 터치해서 대표 펫 교체</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {pets.map((pet) => {
                  const meta = getPetSpeciesById(pet.speciesId);
                  const isSelected = pet.id === currentPetId;
                  const abilityTag = getPetCombatAbilityTag(pet.stage, pet.level ?? 1);
                  return (
                    <button
                      key={pet.id}
                      type="button"
                      onClick={() => {
                        playClickSound();
                        setCurrentPet(pet.id);
                      }}
                      className={`cartoon-btn p-2.5 flex flex-col items-center text-center relative ${
                        isSelected
                          ? 'bg-gradient-to-b from-[#FFF4B8] to-[#FFE066] slot-selected-glow'
                          : 'bg-gradient-to-b from-[#FFFDF9] to-[#FFF6E3]'
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#52E082] border-2 border-[#3D2314] flex items-center justify-center">
                          <Check className="w-3 h-3 text-[#3D2314] stroke-[3]" />
                        </span>
                      )}
                      <div className="w-16 h-16">
                        <PetIllustration
                          speciesId={pet.speciesId}
                          stage={pet.stage}
                        />
                      </div>
                      <div className="text-xs font-extrabold text-[#3D2314] mt-1">
                        {pet.nickname}
                      </div>
                      <div className="text-[10px] font-bold text-[#6B4630]">
                        {meta.name}
                      </div>
                      <span
                        className={`mt-1 px-2 py-0.5 rounded-full border text-[9px] font-extrabold leading-none ${
                          pet.stage === 'adult'
                            ? 'bg-[#FFE066] text-[#2B180E] border-[#3D2314]'
                            : pet.stage === 'egg'
                              ? 'bg-[#EFECE4] text-[#7D5A44] border-[#3D2314]/30'
                              : 'bg-[#E0F2FE] text-[#0369A1] border-[#0284C7]/50'
                        }`}
                      >
                        {abilityTag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 1-2. 펫 성장 단계 & 능력 변화 가이드 (내 방에서 진열장으로 이동) */}
            <div className="rounded-2xl bg-gradient-to-b from-[#FFF9EA] to-[#FFF2D4] border-2 border-[#3D2314] border-b-4 p-3 space-y-2 shadow-[inset_0_2px_0_rgba(255,255,255,0.92)]">
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <span className="game-section-ribbon game-ribbon-mint text-[10.5px] px-2.5 py-0.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#15803D]" />
                  성장 단계 & 능력 변화 가이드
                </span>
                <span className="text-[10px] font-extrabold text-[#6B4630]">
                  현재 선택: {currentPet.nickname}
                </span>
              </div>

              {/* 4단계 성장 타임라인 스텝 칩 */}
              <div className="grid grid-cols-4 gap-1 text-center text-[9.5px] font-extrabold">
                {(['egg', 'baby', 'child', 'adult'] as const).map((st) => {
                  const order = { egg: 0, baby: 1, child: 2, adult: 3 };
                  const curOrder = order[currentPet.stage];
                  const isCur = currentPet.stage === st;
                  const isDone = order[st] < curOrder;
                  return (
                    <div
                      key={st}
                      className={`px-1.5 py-1 rounded-xl border leading-tight ${
                        isCur
                          ? 'bg-[#FFCF33] text-[#2B180E] border-[#3D2314] shadow-[0_2px_0_#3D2314]'
                          : isDone
                            ? 'bg-[#DCFCE7] text-[#15803D] border-[#16A34A]/50'
                            : 'bg-[#FFFDF7] text-[#9A8574] border-[#3D2314]/25'
                      }`}
                    >
                      <div>{st === 'adult' ? '어른(성체)' : getPetStageLabel(st)}</div>
                      <div className="text-[8px] font-num opacity-85">
                        {st === 'egg'
                          ? '0 EXP'
                          : st === 'baby'
                            ? `${PET_GROWTH_THRESHOLDS.baby} EXP`
                            : st === 'child'
                              ? `${PET_GROWTH_THRESHOLDS.child} EXP`
                              : '1,800+ Lv'}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 선택된 펫의 현재 단계 해금 & 다음 상승 안내 */}
              {currentPet.stage === 'egg' ? (
                <div className="rounded-xl bg-[#FFFDF7] border border-[#3D2314]/30 p-2.5 text-[10.5px] font-bold text-[#4A3321] leading-snug space-y-1">
                  <p className="font-extrabold text-[#B45309]">
                    🥚 알 상태 · 부화까지 {Math.max(0, PET_GROWTH_THRESHOLDS.baby - currentPet.exp)} EXP 남음
                  </p>
                  <p>
                    · 부화 시 <strong className="text-[#2B180E]">모험·도전의 탑 출전 해금</strong> + 기본 공격{' '}
                    <strong className="text-[#0369A1]">[{currentBasicAttack}]</strong> & 고유 스킬{' '}
                    <strong className="text-[#BE123C]">[{currentSpeciesMeta.skillName}]</strong> 활성화!
                  </p>
                </div>
              ) : currentPet.stage === 'baby' || currentPet.stage === 'child' ? (
                <div className="rounded-xl bg-[#FFFDF7] border border-[#3D2314]/30 p-2.5 text-[10.5px] font-bold text-[#4A3321] leading-snug space-y-1">
                  <p className="font-extrabold text-[#15803D]">
                    ✓ 현재 해금 ({getPetStageLabel(currentPet.stage)}): 기본 공격 [{currentBasicAttack}] · 고유 스킬 [{currentSpeciesMeta.skillName}]
                  </p>
                  <p>
                    · 어른(성체, {PET_GROWTH_THRESHOLDS.adult.toLocaleString()} EXP) 진화 시{' '}
                    <strong className="text-[#BE123C]">전 전투 능력치 +{adultBaseBonusPct}%</strong> · 이속 +{ADULT_MOVE_SPEED_BONUS_PCT}% 각성 & 각성 스킬{' '}
                    <strong className="text-[#7C3AED]">[{currentSpeciesMeta.awakenedSkillName}] (위력 ×{ADULT_SKILL_POWER_MULT})</strong> 해금!
                  </p>
                </div>
              ) : (
                <div className="rounded-xl bg-[#FFFDF7] border border-[#3D2314]/30 p-2.5 text-[10.5px] font-bold text-[#4A3321] leading-snug space-y-1">
                  <p className="font-extrabold text-[#2B180E]">
                    👑 성체 각성 +{adultBaseBonusPct}% + 성체 Lv.{currentGrowth.level} 추가 +{adultLevelBonusPct}% ={' '}
                    <span className="text-[#BE123C]">총 +{totalAdultBonusPct}% 적용 중</span>
                  </p>
                  <p className="text-[10px] text-[#6B4630]">
                    · 각성 스킬 [{currentSpeciesMeta.awakenedSkillName}] (위력 ×{ADULT_SKILL_POWER_MULT}) · 이속 +{ADULT_MOVE_SPEED_BONUS_PCT}% 적용
                  </p>
                  <p className="text-[10px]">
                    · 먹이로 성체 레벨업(Lv.1~9,999) 시{' '}
                    <strong className="text-[#0369A1]">전 능력치 추가 상승(최대 +300%)</strong> · 레벨당 +{PET_LEVELUP_BONUS_STARS}★ & 육성 뱃지 해금!
                  </p>
                  {!currentGrowth.isMax && (
                    <p className="text-[10px] font-extrabold text-[#B45309]">
                      ▶ 다음 Lv.{currentGrowth.level + 1} 달성 시 전 능력치 +{nextLevelDeltaPct}% 상승 (필요 {currentGrowth.nextThreshold - currentGrowth.currentInStage} EXP)
                    </p>
                  )}
                </div>
              )}

              {/* 전체 성장 단계별 능력 요약표 */}
              <div className="grid grid-cols-2 gap-1 text-[9.5px] font-bold text-[#6B4630]">
                <div className="rounded-lg bg-white/75 border border-[#3D2314]/20 px-2 py-1">
                  <span className="font-extrabold text-[#2B180E]">🥚 알→아기:</span> 모험 출전·기본 공격/스킬 해금
                </div>
                <div className="rounded-lg bg-white/75 border border-[#3D2314]/20 px-2 py-1">
                  <span className="font-extrabold text-[#2B180E]">🌱 어린이→성체:</span> 능력치 +35% · 스킬 ×1.4
                </div>
                <div className="col-span-2 rounded-lg bg-white/75 border border-[#3D2314]/20 px-2 py-1">
                  <span className="font-extrabold text-[#2B180E]">👑 성체 Lv.1~9,999:</span> 먹이로 무한 레벨업 · 전 능력치 +35% → 최대 +300% 상승
                </div>
              </div>
            </div>

            {/* 2. 성체 펫 피규어 나무 선반 진열대 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="game-section-ribbon game-ribbon-pink">
                  <Crown className="w-3.5 h-3.5 text-[#BE123C] stroke-[2.5]" />
                  <span>
                    성체 펫 피규어 ({adultPetFigures.length}/{PET_SPECIES_LIST.length})
                  </span>
                </span>
                <span className="text-[10px] font-extrabold text-[#8B5A2B]">
                  따뜻한 원목 선반
                </span>
              </div>

              <div className="rounded-2xl border-[3px] border-[#3D2314] bg-gradient-to-b from-[#F9E8C9] to-[#EBD2A7] overflow-hidden shadow-[0_3px_0_#3D2314]">
                {petFigureRows.map((row, rowIdx) => (
                  <div key={rowIdx} className="relative">
                    <div className="grid grid-cols-3 gap-2 px-2.5 pt-3 pb-2">
                      {row.map((species) => {
                        const unlocked = adultPetFigures.includes(species.id);
                        return (
                          <div
                            key={species.id}
                            className={`rounded-xl px-1.5 pt-2 pb-1.5 flex flex-col items-center justify-end text-center relative transition-colors ${
                              unlocked
                                ? 'bg-[#FFFDF7]/90 border-2 border-[#3D2314] shadow-[0_2px_0_rgba(61,35,20,0.2)]'
                                : 'bg-[#E5D3B3]/70 border-2 border-dashed border-[#A68152]'
                            }`}
                          >
                            {unlocked ? (
                              <span className="absolute top-1 right-1 px-1 py-0.2 rounded-full bg-[#52E082] border border-[#3D2314] text-[8px] font-extrabold text-[#3D2314] leading-none">
                                보유
                              </span>
                            ) : (
                              <span className="absolute top-1 right-1 px-1 py-0.2 rounded-full bg-[#EFECE4] border border-[#8B7355] text-[8px] font-extrabold text-[#7A644B] leading-none">
                                목표
                              </span>
                            )}
                            <div
                              className={`w-12 h-12 mt-1 ${
                                unlocked ? '' : 'grayscale brightness-50 opacity-40'
                              }`}
                            >
                              <PetIllustration speciesId={species.id} stage="adult" />
                            </div>
                            {/* 피규어 받침대 그림자 */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none w-10 h-1.5 rounded-full bg-[#3D2314]/15 -mt-0.5 mb-1"
                            />
                            <span className="text-[10px] font-extrabold text-[#3D2314] truncate w-full">
                              {unlocked ? species.defaultNickname : '???'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    {/* 나무 선반 판자 */}
                    <div
                      aria-hidden="true"
                      className="h-3 bg-gradient-to-b from-[#C78349] via-[#A96834] to-[#874D21] border-t-2 border-b-[2.5px] border-[#3D2314] shadow-inner"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* 3. 모험 보스 피규어 & 동/은/금 트로피 나무 선반 진열대 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="game-section-ribbon game-ribbon-sky">
                  <Trophy className="w-3.5 h-3.5 text-[#0369A1] stroke-[2.5]" />
                  <span>보스 피규어 & 트로피 ({earnedTrophies.length}/10)</span>
                </span>
                <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#92400E]">
                  <Sparkles className="w-3 h-3" />
                  10개 스테이지
                </span>
              </div>

              <div className="rounded-2xl border-[3px] border-[#3D2314] bg-gradient-to-b from-[#F7E3BE] to-[#E6C796] overflow-hidden shadow-[0_3px_0_#3D2314]">
                {bossShelfRows.map((row, rowIdx) => (
                  <div key={rowIdx} className="relative">
                    <div className="grid grid-cols-2 gap-2 px-2.5 pt-2.5 pb-2">
                      {row.map((cfg) => {
                        const prog = stageProgress[cfg.level];
                        const unlocked = Boolean(prog?.bossFigureUnlocked);
                        const ts = TROPHY_STYLE[prog?.trophyTier ?? 'none'];

                        return (
                          <div
                            key={cfg.level}
                            className={`rounded-xl p-2 flex items-center gap-2 relative ${
                              unlocked
                                ? 'border-2 border-[#3D2314] shadow-[0_2px_0_#3D2314]'
                                : 'border-2 border-dashed border-[#A68152] bg-[#E8D7B9]/75'
                            }`}
                            style={unlocked ? { backgroundColor: ts.bg } : undefined}
                          >
                            <div className="flex flex-col items-center shrink-0">
                              <div
                                className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center overflow-hidden p-1 relative ${
                                  unlocked ? 'border-[#3D2314]' : 'border-[#8B7355]'
                                }`}
                                style={{
                                  backgroundColor: unlocked ? '#FFFDF7' : '#D9CCB5',
                                }}
                              >
                                {cfg.boss.imageUrl ? (
                                  <img
                                    src={cfg.boss.imageUrl}
                                    alt={cfg.boss.name}
                                    className={`w-full h-full object-contain ${
                                      unlocked ? '' : 'grayscale brightness-50 opacity-40'
                                    }`}
                                  />
                                ) : (
                                  <Trophy
                                    className="w-5 h-5 stroke-[2.5]"
                                    style={{ color: unlocked ? cfg.boss.color : '#94A3B8' }}
                                  />
                                )}
                              </div>
                              <div
                                aria-hidden="true"
                                className="pointer-events-none w-9 h-1 rounded-full bg-[#3D2314]/15 mt-0.5"
                              />
                            </div>

                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center gap-1 flex-wrap">
                                <span className="font-num text-[10px] font-extrabold bg-[#FFFDF7] border border-[#3D2314] rounded-full px-1.5 py-0.2 text-[#3D2314] leading-tight whitespace-nowrap">
                                  Lv.{cfg.level}
                                </span>
                                {unlocked ? (
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#5C3A21] whitespace-nowrap">
                                    {ts.imgUrl && (
                                      <img
                                        src={ts.imgUrl}
                                        alt={ts.label}
                                        className="w-3.5 h-3.5 object-contain shrink-0"
                                      />
                                    )}
                                    {ts.shortLabel}·{prog?.clearCount ?? 0}회
                                  </span>
                                ) : (
                                  <span className="text-[9px] font-extrabold text-[#7A644B] whitespace-nowrap">
                                    모을 목표
                                  </span>
                                )}
                              </div>
                              <div
                                className={`text-[11px] font-extrabold leading-tight break-keep ${
                                  unlocked ? 'text-[#3D2314]' : 'text-[#7A644B]'
                                }`}
                              >
                                {unlocked ? cfg.boss.name : '??? 보스'}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {/* 나무 선반 판자 */}
                    <div
                      aria-hidden="true"
                      className="h-3 bg-gradient-to-b from-[#C78349] via-[#A96834] to-[#874D21] border-t-2 border-b-[2.5px] border-[#3D2314] shadow-inner"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* 뱃지 도감 탭 (폴백) */
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
            {/* 카테고리 필터 */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {BADGE_FILTER_TABS.map((f) => {
                const active = badgeFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setBadgeFilter(f.id);
                    }}
                    className={`shrink-0 px-2.5 py-1 rounded-full border-2 border-[#3D2314] text-[11px] font-extrabold cursor-pointer ${
                      active
                        ? 'bg-[#FFCF33] text-[#3D2314]'
                        : 'bg-[#FFFDF7] text-[#6B4630]'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            {/* 뱃지 리스트 */}
            <div className="space-y-2">
              {filteredBadges.map((badge) => {
                const unlocked = unlockedBadgeIds.includes(badge.id);
                const cur = getBadgeProgress(badge);
                const pct = Math.min(100, Math.round((cur / badge.target) * 100));

                return (
                  <div
                    key={badge.id}
                    className={`cartoon-card-sm p-2.5 flex items-center gap-2.5 ${
                      unlocked ? 'bg-[#FFF3B0]' : 'bg-white opacity-85'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 rounded-2xl border-2 border-[#3D2314] flex items-center justify-center text-2xl shrink-0 ${
                        unlocked ? 'bg-[#FFFDF7]' : 'bg-[#EFECE4] grayscale opacity-60'
                      }`}
                    >
                      {badge.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-extrabold text-[#3D2314] truncate">
                          {badge.title}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border border-[#3D2314] shrink-0 ${
                            unlocked
                              ? 'bg-[#52E082] text-[#3D2314]'
                              : 'bg-[#FFF8E7] text-[#B45309]'
                          }`}
                        >
                          {unlocked ? '달성!' : `+${badge.rewardStars}★`}
                        </span>
                      </div>
                      <p className="text-[10px] font-bold text-[#6B4630] truncate mt-0.5">
                        {badge.description}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <div className="flex-1 h-2 bg-[#EFE3CC] border border-[#3D2314] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              unlocked ? 'bg-[#52E082]' : 'bg-[#4CC9F0]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-num text-[10px] font-extrabold text-[#6B4630] shrink-0">
                          {cur}/{badge.target}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
