import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Medal, X } from 'lucide-react';
import {
  ALL_BADGES,
  BADGE_CATEGORY_LABELS,
  BADGE_TIER_STYLE,
  type BadgeCategory,
  type BadgeMeta,
} from '../../data/badges';
import { countUniqueSolvedInStage } from '../../data/quizzes';
import { useGameStore } from '../../store/useGameStore';
import { playClickSound } from '../../utils/sound';

interface BadgeCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const FILTER_TABS: { id: 'all' | BadgeCategory; label: string }[] = [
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

/**
 * 전용 확장 뱃지 도감 모달 (Portal 최상위 z-[9999] + 모바일 85dvh 맞춤)
 */
export function BadgeCollectionModal({
  isOpen,
  onClose,
}: BadgeCollectionModalProps) {
  const [filter, setFilter] = useState<'all' | BadgeCategory>('all');

  const unlockedBadgeIds = useGameStore((s) => s.unlockedBadgeIds);
  const unlockedBadgeDates = useGameStore((s) => s.unlockedBadgeDates);

  const maxAttendanceStreak = useGameStore((s) => s.maxAttendanceStreak);
  const totalAttendanceDays = useGameStore((s) => s.totalAttendanceDays);
  const subjectSolvedCounts = useGameStore((s) => s.subjectSolvedCounts);
  const subjectPerfectCounts = useGameStore((s) => s.subjectPerfectCounts);
  const solvedQuestionIds = useGameStore((s) => s.solvedQuestionIds);
  const highScoreStreakByKey = useGameStore((s) => s.highScoreStreakByKey);
  const masteredStageKeys = useGameStore((s) => s.masteredStageKeys);
  const allRounderDates = useGameStore((s) => s.allRounderDates);
  const reviewCorrectCount = useGameStore((s) => s.reviewCorrectCount);
  const maxCorrectCombo = useGameStore((s) => s.maxCorrectCombo);
  const earlyBirdCount = useGameStore((s) => s.earlyBirdCount);
  const weekendStudyDates = useGameStore((s) => s.weekendStudyDates);
  const pets = useGameStore((s) => s.pets);
  const adultPetFigures = useGameStore((s) => s.adultPetFigures);
  const ownedDecorIds = useGameStore((s) => s.ownedDecorIds);
  const roomPlacement = useGameStore((s) => s.roomPlacement);
  const highestStageCleared = useGameStore((s) => s.highestStageCleared);
  const totalBossClears = useGameStore((s) => s.totalBossClears);
  const equippedGear = useGameStore((s) => s.equippedGear);
  const equipmentInventory = useGameStore((s) => s.equipmentInventory);

  if (!isOpen) return null;

  const hatchedCount = pets.filter((p) => p.stage !== 'egg').length;
  const maxPetLevel = pets.reduce(
    (m, p) => (p.stage === 'adult' ? Math.max(m, p.level ?? 1) : m),
    0,
  );

  const getProgress = (b: BadgeMeta): number => {
    if (unlockedBadgeIds.includes(b.id)) return b.target;
    if (b.id.startsWith('att_streak_')) return Math.min(b.target, maxAttendanceStreak);
    if (b.id.startsWith('att_total_')) return Math.min(b.target, totalAttendanceDays);
    if (b.id.startsWith('master_') && b.subject && b.grade) {
      const key = `${b.subject}_${b.grade}`;
      return masteredStageKeys.includes(key)
        ? 3
        : Math.min(3, highScoreStreakByKey[key] ?? 0);
    }
    if (b.id.startsWith('clear_') && b.subject && b.grade) {
      return Math.min(
        b.target,
        countUniqueSolvedInStage(b.subject, b.grade, solvedQuestionIds),
      );
    }
    if (b.id.startsWith('subj_solve_') && b.subject) {
      return Math.min(b.target, subjectSolvedCounts[b.subject] ?? 0);
    }
    if (b.id.startsWith('subj_perfect_') && b.subject) {
      return Math.min(b.target, subjectPerfectCounts[b.subject] ?? 0);
    }
    if (b.id.startsWith('habit_allround_')) return Math.min(b.target, allRounderDates.length);
    if (b.id.startsWith('habit_review_')) return Math.min(b.target, reviewCorrectCount);
    if (b.id.startsWith('habit_combo_')) return Math.min(b.target, maxCorrectCombo);
    if (b.id === 'habit_early_bird') return Math.min(1, earlyBirdCount);
    if (b.id.startsWith('habit_weekend_')) return Math.min(b.target, weekendStudyDates.length);
    if (b.id === 'pet_dino_trio') {
      const dinoSpecies = new Set(
        pets
          .filter((p) => ['tyranno', 'triceratops', 'spino'].includes(p.speciesId))
          .map((p) => p.speciesId),
      );
      return Math.min(3, dinoSpecies.size);
    }
    if (b.id.startsWith('pet_hatch_')) return Math.min(b.target, hatchedCount);
    if (b.id.startsWith('pet_adult_')) return Math.min(b.target, adultPetFigures.length);
    if (b.id.startsWith('pet_lv_')) return Math.min(b.target, maxPetLevel);
    if (b.id.startsWith('decor_own_')) return Math.min(b.target, ownedDecorIds.length);
    if (b.id.startsWith('decor_toys_')) return Math.min(b.target, roomPlacement.toys.length);
    if (b.id.startsWith('adv_stage_')) return Math.min(b.target, highestStageCleared);
    if (b.id.startsWith('adv_boss_')) return Math.min(b.target, totalBossClears);
    if (b.id === 'adv_set_gear') {
      return equippedGear.hat && equippedGear.cape && equippedGear.charm ? 1 : 0;
    }
    if (b.id === 'adv_legend_gear') {
      return equipmentInventory.some((g) => g.rarity === 'legendary') ? 1 : 0;
    }
    return 0;
  };

  const filtered =
    filter === 'all' ? ALL_BADGES : ALL_BADGES.filter((b) => b.category === filter);

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="badge-collection-title"
      onClick={() => {
        playClickSound();
        onClose();
      }}
    >
      <div
        className="cartoon-card w-full max-w-[420px] max-h-[85dvh] flex flex-col bg-[#FFFDF7] overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 헤더 (고정) */}
        <div className="flex items-center justify-between bg-[#FF6B9D] border-b-[3px] border-[#3D2314] px-4 py-3 text-[#FFFDF7] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Medal className="w-5 h-5 stroke-[2.5] shrink-0" />
            <h2 id="badge-collection-title" className="text-base font-extrabold truncate">
              뱃지 도감 ({unlockedBadgeIds.length}/{ALL_BADGES.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              onClose();
            }}
            aria-label="뱃지 도감 닫기"
            className="cartoon-btn w-8 h-8 flex items-center justify-center bg-[#FFFDF7] text-[#3D2314] shrink-0"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* 카테고리 필터 탭 (고정) */}
        <div className="flex gap-1.5 px-3 py-2 overflow-x-auto border-b-2 border-[#EFE3CC] bg-[#FFF6DF] shrink-0">
          {FILTER_TABS.map((t) => {
            const active = filter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  playClickSound();
                  setFilter(t.id);
                }}
                className={`shrink-0 px-2.5 py-1 rounded-full border-2 border-[#3D2314] text-[11px] font-extrabold cursor-pointer ${
                  active ? 'bg-[#FFCF33] text-[#3D2314]' : 'bg-[#FFFDF7] text-[#6B4630]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* 뱃지 리스트 (내부 스크롤 전용) */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
          {filtered.map((badge) => {
            const unlocked = unlockedBadgeIds.includes(badge.id);
            const ts = BADGE_TIER_STYLE[badge.tier];
            const cur = getProgress(badge);
            const pct = Math.min(100, Math.round((cur / badge.target) * 100));
            const earnedDate = unlockedBadgeDates[badge.id];

            return (
              <div
                key={badge.id}
                className="rounded-2xl p-2.5 flex items-center gap-2.5 border-[2.5px] border-b-[4px]"
                style={{
                  borderColor: unlocked ? ts.border : '#D6CBB8',
                  backgroundColor: unlocked ? ts.bg : '#FFFFFF',
                }}
              >
                <div
                  className={`w-11 h-11 rounded-2xl border-2 border-[#3D2314] flex items-center justify-center text-2xl shrink-0 ${
                    unlocked ? 'bg-[#FFFDF7]' : 'bg-[#EFECE4] grayscale opacity-55'
                  }`}
                >
                  {badge.icon}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <span
                        className="text-[9px] font-extrabold px-1.5 py-0.2 rounded-full border border-[#3D2314] shrink-0"
                        style={{ backgroundColor: ts.badgeBg, color: ts.text }}
                      >
                        {ts.label}
                      </span>
                      <span className="text-xs font-extrabold text-[#3D2314] truncate">
                        {badge.title}
                      </span>
                    </div>

                    {unlocked ? (
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#DCFCE7] border border-[#3D2314] text-[#15803D] shrink-0">
                        달성
                      </span>
                    ) : (
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#FFF8E7] border border-[#3D2314] text-[#B45309] shrink-0">
                        +{badge.rewardStars}★
                      </span>
                    )}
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
                      {unlocked && earnedDate ? `${earnedDate} 획득` : `${cur}/${badge.target}`}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>,
    document.body,
  );
}
