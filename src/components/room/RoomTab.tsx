import { useFloatingToast } from '../layout/FloatingToast';
import { lazy, Suspense, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Crown,
  Eye,
  Palette,
  ShoppingBag,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { DECOR_ITEMS, DECOR_THEME_SETS } from '../../data/decorations';
import { getPetLevelCombatBonus, getPetSpeciesById } from '../../data/pets';
import {
  PET_LEVELUP_BONUS_STARS,
  getPetGrowthProgress,
  getPetStageLabel,
  useGameStore,
} from '../../store/useGameStore';
import type { DecorItem, FeedResult, FoodType } from '../../types/game';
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

/** 홈(내 방) 탭: 4:3 방 스테이지 + 방 꾸미기 메인 CTA + 방 구경 모드 + 퀵 먹이 + 테마 앨범 현황 */
export function RoomTab() {
  const currentPet = useGameStore((s) => s.getCurrentPet());
  const foodInventory = useGameStore((s) => s.foodInventory);
  const ownedDecorIds = useGameStore((s) => s.ownedDecorIds);
  const roomPlacement = useGameStore((s) => s.roomPlacement);
  const feedCurrentPet = useGameStore((s) => s.feedCurrentPet);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const [isDecoOpen, setIsDecoOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isViewMode, setIsViewMode] = useState(false);
  const [previewItem, setPreviewItem] = useState<DecorItem | null>(null);
  const [lastFedEvent, setLastFedEvent] = useState<{
    id: number;
    foodType: FoodType;
  } | null>(null);
  const fedSeqRef = useRef(0);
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
  const placedCount =
    (roomPlacement.bed ? 1 : 0) +
    (roomPlacement.window ? 1 : 0) +
    (roomPlacement.rug ? 1 : 0) +
    roomPlacement.toys.length +
    roomPlacement.wallDecos.length;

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

    setLastFedEvent({ id: ++fedSeqRef.current, foodType });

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
    setIsViewMode(false);
    setIsDecoOpen((prev) => {
      const next = !prev;
      setIsEditMode(next);
      if (!next) setPreviewItem(null);
      return next;
    });
  };

  const enterViewMode = () => {
    playClickSound();
    setIsDecoOpen(false);
    setIsEditMode(false);
    setPreviewItem(null);
    setIsViewMode(true);
  };

  return (
    <section className="p-2.5 space-y-2.5">
      {/* 1. 상단 4:3 고정 비율 방 스테이지 (내 방이 화면의 주인공) */}
      <RoomStage
        isEditMode={isEditMode}
        isViewMode={isViewMode}
        onToggleEditMode={() => {
          setIsViewMode(false);
          setIsEditMode((v) => !v);
        }}
        onExitViewMode={() => setIsViewMode(false)}
        onOpenShowcase={() => setIsShowcaseOpen(true)}
        onOpenBadges={() => setIsBadgeModalOpen(true)}
        previewItem={previewItem}
        lastFedEvent={lastFedEvent}
      />

      {/* 먹이 피드백 토스트 (고정 플로팅으로 방 화면 흔들림 차단) */}
      {feedToast}

      {/* 방 구경 모드일 때는 하단 컨트롤을 숨기고 깔끔한 감상 안내만 표시 */}
      {isViewMode ? (
        <div className="cartoon-card-sm bg-[#FFFDF7] p-3 text-center space-y-1.5 animate-pop-in">
          <div className="text-xs font-extrabold text-[#3D2314] flex items-center justify-center gap-1.5 font-display">
            <Sparkles className="w-4 h-4 text-[#E5A300]" />
            <span>우리 펫의 포근한 방 구경 중이에요!</span>
          </div>
          <p className="text-[11px] font-bold text-[#7D5A44]">
            펫을 톡톡 눌러 인사하거나, 좌측 상단 ‘구경 끝’으로 돌아올 수 있어요.
          </p>
        </div>
      ) : (
        <>
          {/* 2. 방 꾸미기 메인 CTA + 방 구경 모드 토글 */}
          <div className="flex items-stretch gap-2">
            <button
              type="button"
              data-tutorial="room-deco-btn"
              onClick={toggleRoomDeco}
              className={`cartoon-btn flex-1 py-2.5 px-3 flex items-center justify-between gap-2 text-xs sm:text-sm font-extrabold ${
                isDecoOpen
                  ? 'bg-gradient-to-r from-[#72DCFF] to-[#52E082] text-[#3D2314]'
                  : 'bg-gradient-to-r from-[#FFE375] via-[#FFD452] to-[#FFC34D] text-[#3D2314]'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <span className="w-6 h-6 rounded-lg bg-white/65 border-[1.5px] border-[#3D2314] flex items-center justify-center shrink-0">
                  <Palette className="w-3.5 h-3.5 stroke-[2.6]" />
                </span>
                <span className="font-display">
                  {isDecoOpen ? '방 꾸미기 닫기' : '내 방 꾸미기'}
                </span>
              </span>
              <span className="cartoon-badge bg-[#FFFDF7] px-2 py-0.5 text-[10px] font-extrabold text-[#6B4630] font-num">
                배치 {placedCount} · 보유 {ownedDecorIds.length}
              </span>
            </button>

            <button
              type="button"
              onClick={enterViewMode}
              aria-label="방 구경 모드"
              className="cartoon-btn bg-[#FFFDF7] text-[#3D2314] px-3 py-2 flex items-center justify-center gap-1 text-xs font-extrabold shrink-0"
            >
              <Eye className="w-4 h-4 text-[#7C3AED] stroke-[2.5]" />
              <span>구경</span>
            </button>
          </div>

          {/* 3. 하단 서랍형 방 꾸미기 OR 퀵 먹이 주기 & 테마 아지트 카드 */}
          {isDecoOpen ? (
            <DecoDrawer
              previewItem={previewItem}
              onPreviewItem={setPreviewItem}
              onClose={() => {
                setIsDecoOpen(false);
                setIsEditMode(false);
                setPreviewItem(null);
              }}
            />
          ) : (
            <div className="space-y-2.5">
              {/* 퀵 먹이 주기 바 */}
              <div className="cartoon-card p-2.5 bg-[#FFFDF7] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#3D2314] font-display">
                    <span className="w-5 h-5 rounded-lg bg-[#FFE5B4] border-[1.5px] border-[#3D2314] flex items-center justify-center">
                      <Utensils className="w-3 h-3 text-[#D97706] stroke-[2.6]" />
                    </span>
                    <span>{currentPet.nickname} 간식 챙겨주기</span>
                  </div>
                  <span className="text-[10px] font-extrabold text-[#7D5A44] font-num">
                    {growth.isMax
                      ? '최대 Lv.9,999!'
                      : growth.isAdult
                        ? `Lv.${growth.level} (+${totalAdultCombatBonusPct}%) · 다음 Lv ${growth.nextThreshold - growth.currentInStage} EXP`
                        : `다음 진화까지 ${growth.nextThreshold - currentPet.exp} EXP`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    data-tutorial="room-feed-snack"
                    onClick={() => handleFeed('normalSnack')}
                    className={`cartoon-btn px-1.5 py-2 sm:p-2 flex items-center justify-between gap-1 sm:gap-1.5 ${
                      foodInventory.normalSnack > 0 && !growth.isMax
                        ? 'bg-gradient-to-b from-[#FFEDD5] to-[#FFE0B2] text-[#3D2314]'
                        : 'bg-[#FBF6EC] text-[#7D5A44]'
                    }`}
                  >
                    <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                      <img
                        src="/assets/items/food_snack.png"
                        alt="일반 간식"
                        className="w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0"
                      />
                      <div className="text-left min-w-0">
                        <div className="text-[11px] sm:text-xs font-extrabold truncate text-[#3D2314]">
                          일반 간식
                        </div>
                        <div className="text-[10px] font-bold font-num text-[#8B6B53]">
                          +15 EXP
                        </div>
                      </div>
                    </div>
                    <span className="cartoon-badge bg-[#FFFDF7] px-1.5 sm:px-2 py-0.5 text-[10px] font-extrabold text-[#3D2314] shrink-0">
                      {foodInventory.normalSnack > 0 ? `${foodInventory.normalSnack}개` : '구매'}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-tutorial="room-feed-meal"
                    onClick={() => handleFeed('specialMeal')}
                    className={`cartoon-btn px-1.5 py-2 sm:p-2 flex items-center justify-between gap-1 sm:gap-1.5 ${
                      foodInventory.specialMeal > 0 && !growth.isMax
                        ? 'bg-gradient-to-b from-[#DCFCE7] to-[#BBF7D0] text-[#3D2314]'
                        : 'bg-[#FBF6EC] text-[#7D5A44]'
                    }`}
                  >
                    <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                      <img
                        src="/assets/items/food_feast.png"
                        alt="특제 영양식"
                        className="w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0"
                      />
                      <div className="text-left min-w-0">
                        <div className="text-[11px] sm:text-xs font-extrabold truncate text-[#3D2314]">
                          특제 영양식
                        </div>
                        <div className="text-[10px] font-bold font-num text-[#8B6B53]">
                          +40 EXP
                        </div>
                      </div>
                    </div>
                    <span className="cartoon-badge bg-[#FFFDF7] px-1.5 sm:px-2 py-0.5 text-[10px] font-extrabold text-[#3D2314] shrink-0">
                      {foodInventory.specialMeal > 0 ? `${foodInventory.specialMeal}개` : '구매'}
                    </span>
                  </button>
                </div>
              </div>

              {/* 테마 가구 컬렉션 한눈에 보기 (방 꾸미기 동기부여 & 하단 여백 감성 채움) */}
              <div className="cartoon-card-sm bg-[#FFFDF7] p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#3D2314] font-display">
                    <Sparkles className="w-3.5 h-3.5 text-[#E04F82]" />
                    <span>테마 방 컬렉션</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setActiveTab('shop');
                    }}
                    className="text-[10px] font-extrabold text-[#D97706] flex items-center gap-0.5 cursor-pointer"
                  >
                    <ShoppingBag className="w-3 h-3" />
                    <span>상점에서 구경하기</span>
                  </button>
                </div>

                <div className="flex gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
                  {DECOR_THEME_SETS.map((setMeta) => {
                    const setItems = DECOR_ITEMS.filter((i) => i.setName === setMeta.name);
                    const ownedCnt = setItems.filter((i) =>
                      ownedDecorIds.includes(i.id),
                    ).length;
                    const completed = ownedCnt >= setItems.length && setItems.length > 0;
                    const coverItem = setItems[0];
                    return (
                      <button
                        key={setMeta.name}
                        type="button"
                        onClick={() => {
                          playClickSound();
                          setIsDecoOpen(true);
                          setIsEditMode(true);
                        }}
                        className="shrink-0 w-[92px] rounded-2xl border-2 border-[#3D2314] border-b-[3.5px] p-1.5 flex flex-col items-center text-center cursor-pointer active:translate-y-[1px] transition-transform"
                        style={{
                          backgroundColor: completed ? setMeta.accentBg : '#FFF9EB',
                        }}
                      >
                        <div className="w-10 h-9 flex items-center justify-center">
                          {coverItem?.imageUrl && (
                            <img
                              src={coverItem.imageUrl}
                              alt={setMeta.name}
                              className="w-full h-full object-contain"
                            />
                          )}
                        </div>
                        <span className="text-[10px] font-extrabold text-[#3D2314] truncate w-full mt-0.5">
                          {setMeta.shortLabel}
                        </span>
                        <span
                          className="text-[9px] font-extrabold font-num"
                          style={{ color: setMeta.accentText }}
                        >
                          {completed ? '완성! ✨' : `${ownedCnt}/${setItems.length} 수집`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 성체 달성 시 새 알 입양 및 무한 레벨 안내 카드 */}
              {growth.isAdult && (
                <div className="cartoon-card-sm bg-[#F3E8FF] p-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Crown className="w-5 h-5 text-[#7C3AED] shrink-0 stroke-[2.5]" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#3D2314]">
                        {currentPet.nickname} 성체 Lv.{growth.level} (+{totalAdultCombatBonusPct}% 전투력)
                      </div>
                      <div className="text-[11px] font-bold text-[#6B21A8] truncate">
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
                    className="cartoon-btn bg-[#FFE066] px-2.5 py-1.5 text-[11px] font-extrabold text-[#3D2314] flex items-center gap-1 shrink-0"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 stroke-[2.5]" />
                    새 알 보기
                  </button>
                </div>
              )}
            </div>
          )}
        </>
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
