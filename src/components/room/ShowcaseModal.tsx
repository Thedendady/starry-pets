import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Award, Check, Crown, Medal, Trophy, X } from 'lucide-react';
import {
  ALL_BADGES,
  BADGE_CATEGORY_LABELS,
  type BadgeCategory,
  type BadgeMeta,
} from '../../data/badges';
import { PET_SPECIES_LIST, getPetSpeciesById } from '../../data/pets';
import { countUniqueSolvedInStage } from '../../data/quizzes';
import { STAGE_CONFIGS } from '../../data/stages';
import { getPetStageLabel, useGameStore } from '../../store/useGameStore';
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
    imgUrl: '/assets/items/trophy_bronze.png',
  },
  silver: {
    label: '은 트로피',
    shortLabel: '은',
    color: '#475569',
    bg: '#E2E8F0',
    imgUrl: '/assets/items/trophy_silver.png',
  },
  gold: {
    label: '금 트로피',
    shortLabel: '금',
    color: '#D97706',
    bg: '#FEF08A',
    imgUrl: '/assets/items/trophy_gold.png',
  },
};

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
];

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
  const adultPetFigures = useGameStore((s) => s.adultPetFigures);
  const stageProgress = useGameStore((s) => s.stageProgress);
  const unlockedBadgeIds = useGameStore((s) => s.unlockedBadgeIds);
  const totalProblemsSolved = useGameStore((s) => s.totalProblemsSolved);
  const perfectSetCount = useGameStore((s) => s.perfectSetCount);
  const solvedQuestionIds = useGameStore((s) => s.solvedQuestionIds);
  const highScoreStreakByKey = useGameStore((s) => s.highScoreStreakByKey);
  const masteredStageKeys = useGameStore((s) => s.masteredStageKeys);
  const setCurrentPet = useGameStore((s) => s.setCurrentPet);

  if (!isOpen) return null;

  const earnedTrophies = Object.values(stageProgress).filter(
    (st) => st.trophyTier !== 'none',
  );
  const maxAdultPetLevel = pets.reduce(
    (max, p) => (p.stage === 'adult' ? Math.max(max, p.level ?? 1) : max),
    0,
  );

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
        className="cartoon-card w-full max-w-[420px] max-h-[85dvh] flex flex-col bg-[#FFFDF7] overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="flex items-center justify-between bg-[#FFCF33] border-b-[3px] border-[#3D2314] px-4 py-3 shrink-0">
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
            className="cartoon-btn w-8 h-8 flex items-center justify-center bg-[#FFFDF7] text-[#3D2314]"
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
            className={`cartoon-btn py-1.5 text-xs font-extrabold flex items-center justify-center gap-1 ${
              modalTab === 'figures'
                ? 'bg-[#4CC9F0] text-[#3D2314]'
                : 'bg-[#FFFDF7] text-[#6B4630]'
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
            className={`cartoon-btn py-1.5 text-xs font-extrabold flex items-center justify-center gap-1 ${
              modalTab === 'badges'
                ? 'bg-[#FF6B9D] text-[#FFFDF7]'
                : 'bg-[#FFFDF7] text-[#6B4630]'
            }`}
          >
            <Medal className="w-3.5 h-3.5 stroke-[2.5]" />
            뱃지 도감 ({unlockedBadgeIds.length}/{ALL_BADGES.length})
          </button>
        </div>

        {/* 스크롤 본문 */}
        {modalTab === 'figures' ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
            {/* 1. 보유한 펫 목록 (대표 펫 교체) */}
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[#6B4630]">
                보유 펫 ({pets.length}마리) · 터치해서 대표 펫 교체
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {pets.map((pet) => {
                  const meta = getPetSpeciesById(pet.speciesId);
                  const isSelected = pet.id === currentPetId;
                  return (
                    <button
                      key={pet.id}
                      type="button"
                      onClick={() => {
                        playClickSound();
                        setCurrentPet(pet.id);
                      }}
                      className={`cartoon-btn p-2.5 flex flex-col items-center text-center relative ${
                        isSelected ? 'bg-[#FFF3B0]' : 'bg-white'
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
                          equippedAccessoryId={pet.equippedAccessoryId}
                        />
                      </div>
                      <div className="text-xs font-extrabold text-[#3D2314] mt-1">
                        {pet.nickname}
                      </div>
                      <div className="text-[10px] font-bold text-[#6B4630]">
                        {meta.name} ·{' '}
                        {pet.stage === 'adult'
                          ? `성체 Lv.${pet.level ?? 1}`
                          : getPetStageLabel(pet.stage)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. 성체 펫 피규어 진열대 */}
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[#6B4630] flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-[#FF944D] stroke-[2.5]" />
                <span>
                  성체 펫 영구 피규어 ({adultPetFigures.length}/{PET_SPECIES_LIST.length})
                </span>
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {PET_SPECIES_LIST.map((species) => {
                  const unlocked = adultPetFigures.includes(species.id);
                  return (
                    <div
                      key={species.id}
                      className={`cartoon-card-sm p-1.5 flex flex-col items-center justify-center text-center ${
                        unlocked ? 'bg-[#FFF8E7]' : 'bg-[#EFECE4] opacity-75'
                      }`}
                    >
                      <div
                        className={`w-12 h-12 ${
                          unlocked ? '' : 'grayscale brightness-50 opacity-40'
                        }`}
                      >
                        <PetIllustration speciesId={species.id} stage="adult" />
                      </div>
                      <span className="text-[10px] font-extrabold text-[#3D2314] truncate w-full mt-0.5">
                        {unlocked ? species.defaultNickname : '???'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3. 모험 보스 피규어 및 동/은/금 트로피 */}
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[#6B4630] flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-[#D97706] stroke-[2.5]" />
                <span>모험 보스 피규어 & 트로피 ({earnedTrophies.length}/10)</span>
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {STAGE_CONFIGS.map((cfg) => {
                  const prog = stageProgress[cfg.level];
                  const unlocked = prog.bossFigureUnlocked;
                  const ts = TROPHY_STYLE[prog.trophyTier];

                  return (
                    <div
                      key={cfg.level}
                      className="cartoon-card-sm p-2 flex items-center gap-2"
                      style={{ backgroundColor: unlocked ? ts.bg : '#EFECE4' }}
                    >
                      <div
                        className="w-11 h-11 rounded-xl border-2 border-[#3D2314] flex items-center justify-center shrink-0 overflow-hidden p-1 relative"
                        style={{
                          backgroundColor: unlocked ? '#FFFDF7' : '#CBD5E1',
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
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1 flex-wrap">
                          <span className="font-num text-[10px] font-extrabold bg-[#FFFDF7] border border-[#3D2314] rounded-full px-1.5 py-0.2 text-[#3D2314] leading-tight whitespace-nowrap">
                            Lv.{cfg.level}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#5C3A21] whitespace-nowrap">
                            {ts.imgUrl && (
                              <img
                                src={ts.imgUrl}
                                alt={ts.label}
                                className="w-3.5 h-3.5 object-contain shrink-0"
                              />
                            )}
                            {ts.shortLabel}·{prog.clearCount}회
                          </span>
                        </div>
                        <div className="text-[11px] font-extrabold text-[#3D2314] leading-tight break-keep">
                          {unlocked ? cfg.boss.name : '??? 보스'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* 뱃지 도감 탭 */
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
