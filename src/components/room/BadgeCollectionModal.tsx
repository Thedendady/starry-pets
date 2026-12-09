import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Medal, Sparkles, X } from 'lucide-react';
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

const EMPTY_IDS: string[] = [];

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
  { id: 'tower', label: BADGE_CATEGORY_LABELS.tower },
];

/**
 * 전용 확장 뱃지 도감 모달 (Portal 최상위 z-[9999] + 모바일 85dvh 맞춤)
 * 신규 달성 뱃지는 처음 도감을 열 때 1회만 스티커 팝 연출을 보여주고 확인 완료 처리한다.
 */
export function BadgeCollectionModal({
  isOpen,
  onClose,
}: BadgeCollectionModalProps) {
  const [filter, setFilter] = useState<'all' | BadgeCategory>('all');
  const [freshBadgeIds, setFreshBadgeIds] = useState<string[]>([]);
  const wasOpenRef = useRef(false);

  const unlockedBadgeIds = useGameStore((s) => s.unlockedBadgeIds);
  const unlockedBadgeDates = useGameStore((s) => s.unlockedBadgeDates);
  const seenUnlockedBadgeIds = useGameStore((s) => s.seenUnlockedBadgeIds) ?? EMPTY_IDS;
  const markBadgesSeen = useGameStore((s) => s.markBadgesSeen);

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
  const towerHighestFloor = useGameStore((s) => s.towerHighestFloor);
  const towerTotalRuns = useGameStore((s) => s.towerTotalRuns);
  const towerTotalMonstersKilled = useGameStore((s) => s.towerTotalMonstersKilled);
  const towerDefeatedBossIds = useGameStore((s) => s.towerDefeatedBossIds);
  const towerPetHighestFloors = useGameStore((s) => s.towerPetHighestFloors);
  const towerPetDefeatedBossIds = useGameStore((s) => s.towerPetDefeatedBossIds);

  // 모달이 새로 열릴 때만 미확인 신규 뱃지를 캡처하고 즉시 확인 처리 (재오픈 시 반복 방지)
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const newlyUnlocked = unlockedBadgeIds.filter(
        (id) => !seenUnlockedBadgeIds.includes(id),
      );
      setFreshBadgeIds(newlyUnlocked);
      if (newlyUnlocked.length > 0) {
        markBadgesSeen(newlyUnlocked);
      }
    } else if (!isOpen && wasOpenRef.current) {
      setFreshBadgeIds([]);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, unlockedBadgeIds, seenUnlockedBadgeIds, markBadgesSeen]);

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
    if (b.id.startsWith('tower_floor_')) return Math.min(b.target, towerHighestFloor);
    if (b.id.startsWith('tower_boss_dex_')) {
      return Math.min(b.target, towerDefeatedBossIds.length);
    }
    if (b.id.startsWith('tower_boss_B')) {
      const bossId = b.id.replace('tower_boss_', '');
      return towerDefeatedBossIds.includes(bossId) ? 1 : 0;
    }
    if (b.id.startsWith('tower_run_')) return Math.min(b.target, towerTotalRuns);
    if (b.id.startsWith('tower_kill_')) {
      return Math.min(b.target, towerTotalMonstersKilled);
    }
    if (b.id.startsWith('tower_pet_')) {
      const floorMatch = b.id.match(/^tower_pet_([a-z]+)_f(\d+)$/);
      if (floorMatch) {
        const sp = floorMatch[1] as keyof typeof towerPetHighestFloors;
        return Math.min(b.target, towerPetHighestFloors[sp] ?? 0);
      }
      const bossMatch = b.id.match(/^tower_pet_([a-z]+)_b(\d+)$/);
      if (bossMatch) {
        const sp = bossMatch[1] as keyof typeof towerPetDefeatedBossIds;
        return Math.min(b.target, (towerPetDefeatedBossIds[sp] ?? []).length);
      }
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
        className="game-modal-frame w-full max-w-[420px] max-h-[85dvh] flex flex-col overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 헤더 (고정) */}
        <div className="game-modal-header flex items-center justify-between bg-gradient-to-r from-[#FF78A9] to-[#FF5E99] px-4 py-3 text-[#FFFDF7] shrink-0">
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
            className="game-btn game-btn-secondary w-10 h-10 rounded-xl p-0 shrink-0"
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
                  active
                    ? 'bg-gradient-to-b from-[#FFE675] to-[#FFCF33] text-[#2B180E] slot-selected-glow'
                    : 'bg-[#FFFDF7] text-[#6B4630]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* 신규 달성 뱃지 스티커 알림 배너 (1회만 표시) */}
        {freshBadgeIds.length > 0 && (
          <div className="px-3 pt-2.5 shrink-0">
            <div className="rounded-xl bg-[#FFF3B0] border-2 border-[#3D2314] px-3 py-1.5 flex items-center justify-center gap-1.5 text-[11px] font-extrabold text-[#92400E] animate-pop-in">
              <Sparkles className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
              <span>새로 달성한 뱃지 {freshBadgeIds.length}개가 스티커로 붙었어요!</span>
            </div>
          </div>
        )}

        {/* 뱃지 리스트 (내부 스크롤 전용) */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
          {filtered.map((badge) => {
            const unlocked = unlockedBadgeIds.includes(badge.id);
            const isFresh = unlocked && freshBadgeIds.includes(badge.id);
            const ts = BADGE_TIER_STYLE[badge.tier];
            const cur = getProgress(badge);
            const pct = Math.min(100, Math.round((cur / badge.target) * 100));
            const earnedDate = unlockedBadgeDates[badge.id];

            return (
              <div
                key={badge.id}
                className={`relative rounded-2xl p-2.5 flex items-center gap-2.5 border-[2.5px] border-b-[4px] ${
                  unlocked
                    ? isFresh
                      ? 'ring-2 ring-[#FF6B9D] shadow-[0_3px_0_#3D2314]'
                      : 'shadow-[0_2px_0_rgba(61,35,20,0.18)]'
                    : 'border-dashed opacity-85'
                }`}
                style={{
                  borderColor: unlocked ? ts.border : '#CFC2AB',
                  backgroundColor: unlocked ? ts.bg : '#FAF7F0',
                }}
              >
                {/* 신규 뱃지 1회 스티커 팝 */}
                {isFresh && (
                  <span
                    aria-label="새로 획득한 뱃지"
                    className="pointer-events-none absolute -top-2 -right-1.5 z-10 px-2 py-0.5 rounded-full bg-[#FF6B9D] text-[#FFFDF7] border-2 border-[#3D2314] text-[9px] font-extrabold shadow-sm animate-sticker-pop"
                  >
                    NEW! ✨
                  </span>
                )}

                <div
                  className={`w-11 h-11 rounded-2xl border-2 flex items-center justify-center text-2xl shrink-0 ${
                    unlocked
                      ? 'bg-[#FFFDF7] border-[#3D2314] shadow-sm'
                      : 'bg-[#ECE6D8] border-[#B8AA93] grayscale opacity-55'
                  } ${isFresh ? 'animate-sticker-pop' : ''}`}
                >
                  {badge.icon}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <span
                        className="text-[9px] font-extrabold px-1.5 py-0.2 rounded-full border border-[#3D2314] shrink-0"
                        style={{
                          backgroundColor: unlocked ? ts.badgeBg : '#EFECE4',
                          color: unlocked ? ts.text : '#7A6F62',
                        }}
                      >
                        {ts.label}
                      </span>
                      <span
                        className={`text-xs font-extrabold truncate ${
                          unlocked ? 'text-[#3D2314]' : 'text-[#6B5E52]'
                        }`}
                      >
                        {badge.title}
                      </span>
                    </div>

                    {unlocked ? (
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#52E082] border border-[#3D2314] text-[#3D2314] shrink-0">
                        달성!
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
