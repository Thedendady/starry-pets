import { useState } from 'react';
import {
  Crown,
  Palette,
  ShoppingBag,
  Sparkles,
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
import { BadgeCollectionModal } from './BadgeCollectionModal';
import { DecoDrawer } from './DecoDrawer';
import { PetIllustration } from './PetIllustration';
import { RoomStage } from './RoomStage';
import { ShowcaseModal } from './ShowcaseModal';

/** 홈(내 방) 탭: 4:3 방 스테이지 + 퀵 먹이 주기 + 하단 서랍형 꾸미기 + 진화 모달 */
export function RoomTab() {
  const currentPet = useGameStore((s) => s.getCurrentPet());
  const foodInventory = useGameStore((s) => s.foodInventory);
  const feedCurrentPet = useGameStore((s) => s.feedCurrentPet);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const [drawerMode, setDrawerMode] = useState<'room' | 'pet' | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isShowcaseOpen, setIsShowcaseOpen] = useState(false);
  const [isBadgeModalOpen, setIsBadgeModalOpen] = useState(false);
  const [evolutionInfo, setEvolutionInfo] = useState<FeedResult | null>(null);
  const [feedToast, setFeedToast] = useState<string | null>(null);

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
      window.setTimeout(() => setFeedToast(null), 2400);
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
      window.setTimeout(() => setFeedToast(null), 2600);
    } else {
      playFeedSound();
      setFeedToast(`냠냠! 경험치 +${result.expGained} 획득!`);
      window.setTimeout(() => setFeedToast(null), 1800);
    }
  };

  const toggleDrawer = (mode: 'room' | 'pet') => {
    playClickSound();
    setDrawerMode((prev) => {
      const next = prev === mode ? null : mode;
      setIsEditMode(next === 'room');
      return next;
    });
  };

  return (
    <section className="p-3 space-y-2.5">
      {/* 1. 상단 4:3 고정 비율 방 스테이지 (서랍이 열려도 절대 가려지지 않음) */}
      <RoomStage
        isEditMode={isEditMode}
        onToggleEditMode={() => setIsEditMode((v) => !v)}
        onOpenShowcase={() => setIsShowcaseOpen(true)}
        onOpenBadges={() => setIsBadgeModalOpen(true)}
      />

      {/* 먹이 피드백 토스트 */}
      {feedToast && (
        <div className="cartoon-card-sm bg-[#FFF3B0] px-3 py-1.5 text-center text-xs font-extrabold text-[#2B2338] animate-pop-in">
          {feedToast}
        </div>
      )}

      {/* 2. 방 꾸미기 / 펫 꾸미기 서랍 열기 버튼 */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => toggleDrawer('room')}
          className={`cartoon-btn py-2 px-3 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold ${
            drawerMode === 'room'
              ? 'bg-[#4CC9F0] text-[#2B2338]'
              : 'bg-[#FFFDF5] text-[#2B2338]'
          }`}
        >
          <Palette className="w-4 h-4 stroke-[2.5]" />
          <span>방 꾸미기</span>
        </button>

        <button
          type="button"
          onClick={() => toggleDrawer('pet')}
          className={`cartoon-btn py-2 px-3 flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold ${
            drawerMode === 'pet'
              ? 'bg-[#FF6B9D] text-[#FFFDF5]'
              : 'bg-[#FFFDF5] text-[#2B2338]'
          }`}
        >
          <Sparkles className="w-4 h-4 stroke-[2.5]" />
          <span>펫 꾸미기</span>
        </button>
      </div>

      {/* 3. 하단 서랍형 꾸미기 OR 퀵 먹이 주기 & 펫 정보 */}
      {drawerMode ? (
        <DecoDrawer
          mode={drawerMode}
          onClose={() => {
            setDrawerMode(null);
            setIsEditMode(false);
          }}
        />
      ) : (
        <div className="space-y-2.5">
          {/* 퀵 먹이 주기 바 */}
          <div className="cartoon-card p-3 bg-[#FFFDF5] space-y-2">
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
      <ShowcaseModal
        isOpen={isShowcaseOpen}
        onClose={() => setIsShowcaseOpen(false)}
        onOpenBadgeCollection={() => {
          setIsShowcaseOpen(false);
          setIsBadgeModalOpen(true);
        }}
      />

      {/* 전용 뱃지 도감 모달 (131종) */}
      <BadgeCollectionModal
        isOpen={isBadgeModalOpen}
        onClose={() => setIsBadgeModalOpen(false)}
      />

      {/* 진화 축하 모달 */}
      {evolutionInfo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B2338]/65 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="cartoon-card w-full max-w-sm bg-[#FFFDF5] overflow-hidden text-center animate-pop-in">
            <div className="bg-[#FFCE31] border-b-[3px] border-[#2B2338] px-4 py-3">
              <h2 className="text-lg font-extrabold text-[#2B2338]">
                {evolutionInfo.becameAdult ? '축하해요! 성체 진화 완성!' : '짜잔! 펫이 진화했어요!'}
              </h2>
            </div>

            <div className="p-5 flex flex-col items-center space-y-3">
              <div className="w-36 h-36">
                <PetIllustration
                  speciesId={currentPet.speciesId}
                  stage={evolutionInfo.nextStage}
                  equippedAccessoryId={currentPet.equippedAccessoryId}
                />
              </div>

              <div className="cartoon-badge bg-[#FFF3B0] px-4 py-1 text-sm font-extrabold text-[#2B2338]">
                {getPetStageLabel(evolutionInfo.prevStage)} →{' '}
                <span className="text-[#FF6B9D]">
                  {getPetStageLabel(evolutionInfo.nextStage)}
                </span>
              </div>

              {evolutionInfo.becameAdult ? (
                <div className="cartoon-card-sm bg-[#FFF8E7] p-3 text-xs font-bold text-[#4A3F5C] space-y-1">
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
        </div>
      )}
    </section>
  );
}
