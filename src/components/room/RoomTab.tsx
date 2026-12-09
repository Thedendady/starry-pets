import { useFloatingToast } from '../layout/FloatingToast';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Crown,
  Eye,
  Palette,
  ShoppingBag,
  Sparkles,
  Utensils,
} from 'lucide-react';
import {
  DECOR_THEME_SETS,
  getThemeSetProgress,
} from '../../data/decorations';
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
import { ThemeRoomPreviewModal } from './ThemeRoomPreviewModal';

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
  const celebratedThemeRoomSets = useGameStore((s) => s.celebratedThemeRoomSets ?? []);
  const activeProfileKey = useGameStore((s) => s.activeProfileKey);
  const feedCurrentPet = useGameStore((s) => s.feedCurrentPet);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const equipDecorItem = useGameStore((s) => s.equipDecorItem);
  const markThemeRoomCelebrated = useGameStore((s) => s.markThemeRoomCelebrated);

  const [isDecoOpen, setIsDecoOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isViewMode, setIsViewMode] = useState(false);
  const [previewItem, setPreviewItem] = useState<DecorItem | null>(null);
  const [collectionPreviewSet, setCollectionPreviewSet] = useState<string | null>(null);
  const [celebratingSetName, setCelebratingSetName] = useState<string | null>(null);
  const [lastFedEvent, setLastFedEvent] = useState<{
    id: number;
    foodType: FoodType;
  } | null>(null);
  const fedSeqRef = useRef(0);
  const [isShowcaseOpen, setIsShowcaseOpen] = useState(false);
  const [isBadgeModalOpen, setIsBadgeModalOpen] = useState(false);
  const [evolutionInfo, setEvolutionInfo] = useState<FeedResult | null>(null);
  const { toast: feedToast, show: setFeedToast } = useFloatingToast();

  // 최초 4/4 테마 방 완성 감지 (프로필별 1회만 축하 카드 표시, 별·능력치 보너스 없음)
  useEffect(() => {
    const newlyCompleted = DECOR_THEME_SETS.find((s) => {
      if (celebratedThemeRoomSets.includes(s.name)) return false;
      const prog = getThemeSetProgress(s.name, ownedDecorIds);
      return Boolean(prog?.fullRoomComplete);
    });
    if (newlyCompleted && !celebratingSetName) {
      setCelebratingSetName(newlyCompleted.name);
      markThemeRoomCelebrated(newlyCompleted.name);
    }
  }, [
    ownedDecorIds,
    celebratedThemeRoomSets,
    activeProfileKey,
    celebratingSetName,
    markThemeRoomCelebrated,
  ]);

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
        isModalOpen={
          isShowcaseOpen ||
          isBadgeModalOpen ||
          Boolean(evolutionInfo) ||
          Boolean(collectionPreviewSet) ||
          Boolean(celebratingSetName)
        }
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
            펫을 톡톡 눌러 인사하거나, 우측 상단 ‘구경 끝’으로 돌아올 수 있어요.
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
                        src="/assets/items/food_snack.webp"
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
                        src="/assets/items/food_feast.webp"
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
                    const prog = getThemeSetProgress(setMeta.name, ownedDecorIds);
                    const totalOwned = prog?.totalOwned ?? 0;
                    const totalCount = prog?.totalCount ?? 4;
                    const fullComplete = Boolean(prog?.fullRoomComplete);
                    const furnComplete = Boolean(prog?.furnitureComplete);
                    const coverUrl = prog?.themeItem?.imageUrl ?? prog?.furnitureItems[0]?.imageUrl;
                    return (
                      <button
                        key={setMeta.name}
                        type="button"
                        onClick={() => {
                          playClickSound();
                          setCollectionPreviewSet(setMeta.name);
                        }}
                        className="shrink-0 w-[98px] rounded-2xl border-2 border-[#3D2314] border-b-[3.5px] p-1.5 flex flex-col items-center text-center cursor-pointer active:translate-y-[1px] transition-transform"
                        style={{
                          backgroundColor: fullComplete
                            ? setMeta.accentBg
                            : furnComplete
                              ? '#FFF4D6'
                              : '#FFF9EB',
                        }}
                      >
                        <div className="w-full h-10 rounded-lg border border-[#3D2314]/35 overflow-hidden bg-[#FFFDF7] flex items-center justify-center">
                          {coverUrl && (
                            <img
                              src={coverUrl}
                              alt={setMeta.name}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <span className="text-[10px] font-extrabold text-[#3D2314] truncate w-full mt-1">
                          {setMeta.shortLabel}
                        </span>
                        <span
                          className="text-[9px] font-extrabold font-num"
                          style={{ color: setMeta.accentText }}
                        >
                          {fullComplete
                            ? '테마 방 4/4 ✨'
                            : furnComplete
                              ? `가구 3/3 · ${totalOwned}/${totalCount}`
                              : `${totalOwned}/${totalCount} 수집`}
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

      {/* 테마 방 컬렉션 4종 완성 미리보기 모달 */}
      <ThemeRoomPreviewModal
        isOpen={Boolean(collectionPreviewSet)}
        mode="collection-full"
        setName={collectionPreviewSet}
        onClose={() => setCollectionPreviewSet(null)}
        onGoToShopSet={() => setActiveTab('shop')}
      />

      {/* 최초 4/4 테마 방 완성 축하 카드 (프로필별 1회, 별·능력치 추가 없음) */}
      {celebratingSetName && (() => {
        const prog = getThemeSetProgress(celebratingSetName, ownedDecorIds);
        if (!prog) return null;
        return createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#3D2314]/65 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="theme-room-complete-title"
            onClick={() => {
              playClickSound();
              setCelebratingSetName(null);
            }}
          >
            <div
              className="cartoon-card w-full max-w-sm bg-[#FFFDF7] overflow-hidden text-center animate-pop-in"
              style={{ borderColor: prog.meta.frameBorder }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="border-b-[3px] border-[#3D2314] px-4 py-3"
                style={{ backgroundColor: prog.meta.accentBg }}
              >
                <div
                  className="text-xs font-extrabold inline-flex items-center gap-1"
                  style={{ color: prog.meta.accentText }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  테마 방 4/4 최초 완성!
                </div>
                <h3
                  id="theme-room-complete-title"
                  className="text-lg font-extrabold text-[#3D2314] font-display mt-0.5"
                >
                  {prog.meta.name} 방을 완성했어요!
                </h3>
              </div>
              <div className="p-4 space-y-3">
                {prog.themeItem?.imageUrl && (
                  <div className="w-full aspect-[4/3] rounded-2xl border-[2.5px] border-[#3D2314] overflow-hidden">
                    <img
                      src={prog.themeItem.imageUrl}
                      alt={prog.meta.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <p className="text-xs font-bold text-[#6B4630] leading-relaxed">
                  전용 배경과 가구 3종을 모두 모아 멋진 테마 방이 완성되었어요!
                  <br />
                  다른 테마 가구와도 언제든 자유롭게 섞어 꾸밀 수 있어요.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setCelebratingSetName(null);
                    }}
                    className="cartoon-btn bg-[#FFF8E7] text-[#3D2314] py-2.5 text-xs font-extrabold"
                  >
                    확인
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      prog.allItems.forEach((it) => equipDecorItem(it.id));
                      setCelebratingSetName(null);
                    }}
                    className="cartoon-btn bg-[#52E082] text-[#3D2314] py-2.5 text-xs font-extrabold"
                  >
                    지금 바로 꾸미기
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        );
      })()}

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
