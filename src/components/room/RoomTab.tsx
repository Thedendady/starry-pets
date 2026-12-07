import { useFloatingToast } from '../layout/FloatingToast';
import { lazy, Suspense, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Crown,
  Palette,
  ShoppingBag,
  Utensils,
} from 'lucide-react';
import { getPetLevelCombatBonus, getPetSpeciesById } from '../../data/pets';
import {
  PET_LEVELUP_BONUS_STARS,
  getPetGrowthProgress,
  getPetStageLabel,
  useGameStore,
} from '../../store/useGameStore';
import type { FeedResult, FoodType } from '../../types/game';
import {
  playClickSound,
  playEvolutionFanfare,
  playFeedSound,
} from '../../utils/sound';
import { DecoDrawer } from './DecoDrawer';
import { PetIllustration } from './PetIllustration';
import { RoomStage } from './RoomStage';

// 진열장·뱃지 도감 모달은 열릴 때만 지연 로딩
const ShowcaseModal = lazy(() =>
  import('./ShowcaseModal').then((m) => ({ default: m.ShowcaseModal })),
);
const BadgeCollectionModal = lazy(() =>
  import('./BadgeCollectionModal').then((m) => ({ default: m.BadgeCollectionModal })),
);

/** 홈(내 방) 탭: 4:3 방 스테이지 + 퀵 먹이 주기 + 하단 서랍형 꾸미기 + 진화 모달 */
export function RoomTab() {
  const currentPet = useGameStore((s) => s.getCurrentPet());
  const foodInventory = useGameStore((s) => s.foodInventory);
  const feedCurrentPet = useGameStore((s) => s.feedCurrentPet);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const [isDecoOpen, setIsDecoOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isShowcaseOpen, setIsShowcaseOpen] = useState(false);
  const [isBadgeModalOpen, setIsBadgeModalOpen] = useState(false);
  const [evolutionInfo, setEvolutionInfo] = useState<FeedResult | null>(null);
  const { toast: feedToast, show: setFeedToast } = useFloatingToast();

  const speciesMeta = getPetSpeciesById(currentPet.speciesId);
  const growth = getPetGrowthProgress(
    currentPet.exp,
    currentPet.level ?? 1,
    currentPet.levelExp ?? 0,
  );
  const totalAdultCombatBonusPct = Math.round(
    (0.35 + getPetLevelCombatBonus(growth.level)) * 100,
  );

  const handleFeed = (foodType: FoodType) => {
    if (growth.isMax) {
      playClickSound();
      setFeedToast('이미 최대 레벨(Lv.9,999)에 도달했어요!');
      return;
    }

    if (foodInventory[foodType] <= 0) {
      playClickSound();
      setActiveTab('shop');
      return;
    }

    const result = feedCurrentPet(foodType);
    if (!result.success) return;

    if (result.evolved) {
      playEvolutionFanfare();
      setEvolutionInfo(result);
    } else if (result.levelsGained > 0) {
      playEvolutionFanfare();
      setFeedToast(
        `🎉 Lv.${result.newLevel} 달성! 보너스 +${result.levelsGained * PET_LEVELUP_BONUS_STARS}별!`,
      );
    } else {
      playFeedSound();
      setFeedToast(`냠냠! 경험치 +${result.expGained} 획득!`);
    }
  };

  const toggleRoomDeco = () => {
    playClickSound();
    setIsDecoOpen((prev) => {
      const next = !prev;
      setIsEditMode(next);
      return next;
    });
  };

  return (
    <section className="p-2.5 space-y-2">
      {/* 1. 상단 4:3 고정 비율 방 스테이지 */}
      <RoomStage
        isEditMode={isEditMode}
        onToggleEditMode={() => setIsEditMode((v) => !v)}
        onOpenShowcase={() => setIsShowcaseOpen(true)}
        onOpenBadges={() => setIsBadgeModalOpen(true)}
      />

      {/* 먹이 피드백 토스트 (고정 플로팅으로 방 화면 흔들림 차단) */}
      {feedToast}

      {/* 2. 방 꾸미기 단독 버튼 (펫 꾸미기 전면 삭제) */}
      <button
        type="button"
        data-tutorial="room-deco-btn"
        onClick={toggleRoomDeco}
        className={`cartoon-btn w-full py-2 px-3 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold ${
          isDecoOpen
            ? 'bg-[#4CC9F0] text-[#2B2338]'
            : 'bg-[#FFFDF5] text-[#2B2338]'
        }`}
      >
        <Palette className="w-4 h-4 stroke-[2.5]" />
        <span>{isDecoOpen ? '방 꾸미기 닫기' : '방 꾸미기'}</span>
      </button>

      {/* 3. 하단 서랍형 방 꾸미기 OR 퀵 먹이 주기 & 펫 정보 */}
      {isDecoOpen ? (
        <DecoDrawer
          onClose={() => {
            setIsDecoOpen(false);
            setIsEditMode(false);
          }}
        />
      ) : (
        <div className="space-y-2">
          {/* 퀵 먹이 주기 바 (컴팩트 1화면 맞춤) */}
          <div className="cartoon-card p-2.5 bg-[#FFFDF5] space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2B2338]">
                <Utensils className="w-4 h-4 text-[#FF924C] stroke-[2.5]" />
                <span>퀵 먹이 주기</span>
              </div>
              <span className="text-[11px] font-bold text-[#6B4630]">
                {growth.isMax
                  ? '최대 레벨 Lv.9,999 달성!'
                  : growth.isAdult
                    ? `Lv.${growth.level} (+${totalAdultCombatBonusPct}% 전투력) · 다음 Lv까지 ${growth.nextThreshold - growth.currentInStage} EXP`
                    : `다음 진화까지 ${growth.nextThreshold - currentPet.exp} EXP`}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-tutorial="room-feed-snack"
                onClick={() => handleFeed('normalSnack')}
                className={`cartoon-btn p-2 flex items-center justify-between gap-1.5 ${
                  foodInventory.normalSnack > 0 && !growth.isMax
                    ? 'bg-[#FFE5B4] text-[#3D2314]'
                    : 'bg-[#F5F1E6] text-[#7D5A44]'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <img
                    src="/assets/items/food_snack.png"
                    alt="일반 간식"
                    className="w-9 h-9 object-contain shrink-0"
                  />
                  <div className="text-left min-w-0">
                    <div className="text-xs font-extrabold truncate">일반 간식</div>
                    <div className="text-[10px] font-bold font-num">+15 EXP</div>
                  </div>
                </div>
                <span className="cartoon-badge bg-[#FFFDF7] px-2 py-0.5 text-[11px] font-extrabold text-[#3D2314] shrink-0">
                  {foodInventory.normalSnack > 0 ? `${foodInventory.normalSnack}개` : '구매'}
                </span>
              </button>

              <button
                type="button"
                data-tutorial="room-feed-meal"
                onClick={() => handleFeed('specialMeal')}
                className={`cartoon-btn p-2 flex items-center justify-between gap-1.5 ${
                  foodInventory.specialMeal > 0 && !growth.isMax
                    ? 'bg-[#DCFCE7] text-[#3D2314]'
                    : 'bg-[#F5F1E6] text-[#7D5A44]'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <img
                    src="/assets/items/food_feast.png"
                    alt="특제 영양식"
                    className="w-9 h-9 object-contain shrink-0"
                  />
                  <div className="text-left min-w-0">
                    <div className="text-xs font-extrabold truncate">특제 영양식</div>
                    <div className="text-[10px] font-bold font-num">+40 EXP</div>
                  </div>
                </div>
                <span className="cartoon-badge bg-[#FFFDF7] px-2 py-0.5 text-[11px] font-extrabold text-[#3D2314] shrink-0">
                  {foodInventory.specialMeal > 0 ? `${foodInventory.specialMeal}개` : '구매'}
                </span>
              </button>
            </div>
          </div>

          {/* 성체 달성 시 새 알 입양 및 무한 레벨 안내 카드 */}
          {growth.isAdult && (
            <div className="cartoon-card-sm bg-[#EDE9FE] p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Crown className="w-5 h-5 text-[#7C3AED] shrink-0 stroke-[2.5]" />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#3D2314]">
                    {currentPet.nickname} 성체 Lv.{growth.level} (+{totalAdultCombatBonusPct}% 전투력)
                  </div>
                  <div className="text-[11px] font-bold text-[#5B21B6] truncate">
                    각성 [{speciesMeta.awakenedSkillName}] · 새 알 입양 가능!
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setActiveTab('shop');
                }}
                className="cartoon-btn bg-[#FFCE31] px-2.5 py-1.5 text-[11px] font-extrabold text-[#2B2338] flex items-center gap-1 shrink-0"
              >
                <ShoppingBag className="w-3.5 h-3.5 stroke-[2.5]" />
                새 알 보기
              </button>
            </div>
          )}
        </div>
      )}

      {/* 명예 진열장 모달 */}
      {isShowcaseOpen && (
        <Suspense fallback={null}>
          <ShowcaseModal
            isOpen
            onClose={() => setIsShowcaseOpen(false)}
            onOpenBadgeCollection={() => {
              setIsShowcaseOpen(false);
              setIsBadgeModalOpen(true);
            }}
          />
        </Suspense>
      )}

      {/* 전용 뱃지 도감 모달 (131종) */}
      {isBadgeModalOpen && (
        <Suspense fallback={null}>
          <BadgeCollectionModal
            isOpen
            onClose={() => setIsBadgeModalOpen(false)}
          />
        </Suspense>
      )}

      {/* 진화 축하 모달 (Portal 최상위 z-[9999] + 배경 블러로 방 펫/가구 비침·겹침 완전 차단) */}
      {evolutionInfo &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="evolution-modal-title"
          >
            <div className="cartoon-card w-full max-w-[360px] max-h-[85dvh] flex flex-col bg-[#FFFDF5] overflow-hidden text-center animate-pop-in">
              <div className="bg-[#FFCE31] border-b-[3px] border-[#2B2338] px-4 py-3 shrink-0">
                <h2
                  id="evolution-modal-title"
                  className="text-lg font-extrabold text-[#2B2338]"
                >
                  {evolutionInfo.becameAdult
                    ? '축하해요! 성체 진화 완성!'
                    : '짜잔! 펫이 진화했어요!'}
                </h2>
              </div>

              <div className="p-5 flex-1 min-h-0 overflow-y-auto flex flex-col items-center space-y-3">
                {/* 단일 진화 캐릭터 스테이지 (주변 반짝임/별 파티클만 배치) */}
                <div className="relative w-40 h-40 rounded-3xl bg-gradient-to-b from-[#FFF8E7] to-[#FFFDF5] border-2 border-[#EFE3CC] flex items-center justify-center overflow-hidden shrink-0">
                  <span
                    aria-hidden="true"
                    className="absolute top-2.5 left-3 text-lg animate-star-twinkle pointer-events-none select-none"
                  >
                    ✨
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute top-3 right-3 text-base animate-bounce pointer-events-none select-none"
                  >
                    ⭐
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-3 left-4 text-sm animate-bounce pointer-events-none select-none"
                  >
                    🌟
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-2.5 right-3.5 text-lg animate-star-twinkle pointer-events-none select-none"
                  >
                    ✨
                  </span>

                  <div className="w-32 h-32 relative z-10">
                    <PetIllustration
                      speciesId={currentPet.speciesId}
                      stage={evolutionInfo.nextStage}
                      showShadow={false}
                    />
                  </div>
                </div>

                <div className="cartoon-badge bg-[#FFF3B0] px-4 py-1 text-sm font-extrabold text-[#2B2338]">
                  {getPetStageLabel(evolutionInfo.prevStage)} →{' '}
                  <span className="text-[#FF6B9D]">
                    {getPetStageLabel(evolutionInfo.nextStage)}
                  </span>
                </div>

                {evolutionInfo.becameAdult ? (
                  <div className="cartoon-card-sm bg-[#FFF8E7] p-3 text-xs font-bold text-[#4A3F5C] space-y-1 w-full">
                    <p className="font-extrabold text-[#2B2338]">
                      황금 오라 & 왕관 획득! 모험 전투 능력치 +35%!
                    </p>
                    <p>각성 스킬 [{speciesMeta.awakenedSkillName}]이 열렸어요!</p>
                    <p className="text-[#7C3AED]">
                      명예 진열장 피규어 전시 & 상점 새 펫 알 입양이 해금되었어요!
                    </p>
                  </div>
                ) : (
                  <p className="text-xs font-bold text-[#6B5E80]">
                    {currentPet.nickname}가 한 단계 더 멋지게 자랐어요!
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setEvolutionInfo(null);
                  }}
                  className="cartoon-btn w-full bg-[#4ADE80] py-2.5 text-sm font-extrabold text-[#2B2338]"
                >
                  멋져요! 확인
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
