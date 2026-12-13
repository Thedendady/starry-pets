import { useFloatingToast } from '../layout/FloatingToast';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronRight,
  Eye,
  Heart,
  KeyRound,
  Lock,
  Move,
  Palette,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trophy,
  Utensils,
  X,
} from 'lucide-react';
import {
  DECOR_THEME_SETS,
  getThemeSetProgress,
} from '../../data/decorations';
import {
  ADULT_COMBAT_STAT_BONUS,
  ADULT_MOVE_SPEED_BONUS_PCT,
  ADULT_SKILL_POWER_MULT,
  getPetBasicAttackLabel,
  getPetNextLevelDeltaPct,
  getPetSpeciesById,
  getPetTotalAdultBonusPct,
} from '../../data/pets';
import {
  FOOD_CATALOG,
  PET_LEVELUP_BONUS_STARS,
  getPetGrowthProgress,
  getPetStageLabel,
  useGameStore,
} from '../../store/useGameStore';
import type { DecorItem, FeedResult, FoodType } from '../../types/game';
import {
  playClickSound,
  playCorrectSound,
  playEvolutionFanfare,
  playFeedSound,
  playPurchaseSound,
  playWrongSound,
} from '../../utils/sound';
import { DecoDrawer } from './DecoDrawer';
import { PetIllustration } from './PetIllustration';
import { RoomStage } from './RoomStage';
import { ThemeRoomPreviewModal } from './ThemeRoomPreviewModal';

const ShowcaseModal = lazy(() =>
  import('./ShowcaseModal').then((m) => ({ default: m.ShowcaseModal })),
);
const BadgeCollectionModal = lazy(() =>
  import('./BadgeCollectionModal').then((m) => ({ default: m.BadgeCollectionModal })),
);

interface SpecialShowcaseItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  benefit: string;
  imageUrl: string;
  badgeLabel: string;
  isPremiumUpcoming: boolean;
  previewSetName?: string;
}

const SPECIAL_SHOWCASE_ITEMS: SpecialShowcaseItem[] = [
  {
    id: 'showcase-moonlight',
    title: '달빛 천문대 풀세트',
    subtitle: '밤하늘 별빛이 반짝이는 인기 테마 방',
    description: '천문대 돔 침대, 별자리 방위판 러그, 꼬마 망원경과 전용 배경까지 4종을 모으면 반짝이는 별빛 효과가 펼쳐져요!',
    benefit: '학습 별(★)로 100% 무료 획득 · 4/4 완성 축하 카드',
    imageUrl: '/assets/rooms/bg_theme_moonlight.webp',
    badgeLabel: '인기 테마 방',
    isPremiumUpcoming: false,
    previewSetName: '달빛 천문대',
  },
  {
    id: 'showcase-strawberry',
    title: '딸기 빵집 스위트 룸',
    subtitle: '달콤한 브리오슈 침대와 디저트 진열대',
    description: '포근한 딸기 브리오슈 침대와 체크 러그로 꾸미면 사랑스러운 하트와 크림빛 반짝임이 방 안에 퍼져요!',
    benefit: '학습 별(★)로 100% 무료 획득 · 3/3 · 4/4 컬렉션',
    imageUrl: '/assets/rooms/bg_theme_strawberry.webp',
    badgeLabel: '스페셜 테마',
    isPremiumUpcoming: false,
    previewSetName: '딸기 빵집',
  },
  {
    id: 'showcase-premium-pack',
    title: '별빛 반딧불 프리미엄 팩',
    subtitle: '반딧불 서재 테마 + 특별 꾸미기 확장 예정',
    description: '따뜻한 반딧불 서재 테마 방과 스페셜 펫 육성 혜택이 담긴 프리미엄 컬렉션이에요. 방 미리보기로 먼저 구경해 보세요!',
    benefit: 'v1.0에서는 기본 테마를 별(★)로 무료 체험 가능',
    imageUrl: '/assets/rooms/bg_theme_firefly_library.webp',
    badgeLabel: '출시 예정 프리미엄',
    isPremiumUpcoming: true,
    previewSetName: '반딧불 서재',
  },
];

function createRoomParentGateQuiz() {
  const a = 3 + Math.floor(Math.random() * 7);
  const b = 3 + Math.floor(Math.random() * 7);
  return { a, b, answer: a * b };
}

/**
 * 내 방 탭 (6~7세 단순화 개편)
 * - 대표 펫과 꾸민 방을 가장 크게 노출
 * - 펫 이름/성장 단계 터치 시 경험치·진화·대표 펫 교체 모달
 * - 방 아래 주요 버튼 2개: [먹이 주기] · [방 꾸미기]
 * - 보조 진입점 1개: [🏆 진열장] (피규어 · 뱃지 211종 · 성장 가이드 통합)
 */
export function RoomTab() {
  const currentPet = useGameStore((s) => s.getCurrentPet());
  const pets = useGameStore((s) => s.pets);
  const stars = useGameStore((s) => s.stars);
  const parentSettings = useGameStore((s) => s.parentSettings);
  const foodInventory = useGameStore((s) => s.foodInventory);
  const ownedDecorIds = useGameStore((s) => s.ownedDecorIds);
  const celebratedThemeRoomSets = useGameStore((s) => s.celebratedThemeRoomSets ?? []);
  const activeProfileKey = useGameStore((s) => s.activeProfileKey);
  const tutorialActive = useGameStore((s) => s.tutorialActive);
  const tutorialStep = useGameStore((s) => s.tutorialStep);
  const feedCurrentPet = useGameStore((s) => s.feedCurrentPet);
  const buyFood = useGameStore((s) => s.buyFood);
  const setCurrentPet = useGameStore((s) => s.setCurrentPet);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const equipDecorItem = useGameStore((s) => s.equipDecorItem);
  const markThemeRoomCelebrated = useGameStore((s) => s.markThemeRoomCelebrated);

  const [isDecoOpen, setIsDecoOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isViewMode, setIsViewMode] = useState(false);
  const [isFeedModalOpen, setIsFeedModalOpen] = useState(false);
  const [isPetGrowthModalOpen, setIsPetGrowthModalOpen] = useState(false);
  const [isSpecialShowcaseOpen, setIsSpecialShowcaseOpen] = useState(false);
  const [selectedSpecialId, setSelectedSpecialId] = useState<string>(SPECIAL_SHOWCASE_ITEMS[0].id);
  const [premiumGateOpen, setPremiumGateOpen] = useState(false);
  const [premiumGatePassed, setPremiumGatePassed] = useState(false);
  const [premiumGateQuiz, setPremiumGateQuiz] = useState(createRoomParentGateQuiz);
  const [premiumGateInput, setPremiumGateInput] = useState('');
  const [premiumGateError, setPremiumGateError] = useState<string | null>(null);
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
  const [levelUpBanner, setLevelUpBanner] = useState<{
    petName: string;
    newLevel: number;
    prevBonusPct: number;
    newBonusPct: number;
    bonusStars: number;
  } | null>(null);
  const { toast: feedToast, show: setFeedToast } = useFloatingToast();

  useEffect(() => {
    if (!levelUpBanner) return;
    const timer = window.setTimeout(() => setLevelUpBanner(null), 3800);
    return () => window.clearTimeout(timer);
  }, [levelUpBanner]);

  // 최초 4/4 테마 방 완성 감지 (프로필별 1회만 축하 카드 표시)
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
  const basicAttackLabel = getPetBasicAttackLabel(currentPet.speciesId);
  const growth = getPetGrowthProgress(
    currentPet.exp,
    currentPet.level ?? 1,
    currentPet.levelExp ?? 0,
  );
  const adultBaseBonusPct = Math.round(ADULT_COMBAT_STAT_BONUS * 100);
  const totalAdultCombatBonusPct = getPetTotalAdultBonusPct(growth.level);
  const totalFoodCount = foodInventory.normalSnack + foodInventory.specialMeal;

  const handleFeed = (foodType: FoodType) => {
    if (growth.isMax) {
      playClickSound();
      setFeedToast('이미 최대 레벨(Lv.9,999)이에요!');
      return;
    }

    if (foodInventory[foodType] <= 0) {
      const ok = buyFood(foodType);
      if (!ok) {
        playClickSound();
        const need = FOOD_CATALOG[foodType].price - stars;
        setFeedToast(`${need.toLocaleString()}별이 더 필요해요!`);
        return;
      }
      playPurchaseSound();
    }

    const prevBonusPct = getPetTotalAdultBonusPct(growth.level);
    const result = feedCurrentPet(foodType);
    if (!result.success) return;

    setLastFedEvent({ id: ++fedSeqRef.current, foodType });

    if (result.evolved) {
      playEvolutionFanfare();
      setIsFeedModalOpen(false);
      setEvolutionInfo(result);
    } else if (result.levelsGained > 0) {
      playEvolutionFanfare();
      const newBonusPct = getPetTotalAdultBonusPct(result.newLevel);
      const bonusStars = result.levelsGained * PET_LEVELUP_BONUS_STARS;
      setLevelUpBanner({
        petName: currentPet.nickname,
        newLevel: result.newLevel,
        prevBonusPct,
        newBonusPct,
        bonusStars,
      });
      setFeedToast(
        `성체 Lv.${result.newLevel} 달성! 능력치 +${newBonusPct}% · +${bonusStars}별!`,
      );
    } else if (result.nextStage === 'adult') {
      playFeedSound();
      const nextDelta = getPetNextLevelDeltaPct(result.newLevel);
      setFeedToast(`냠냠! +${result.expGained} EXP (다음 Lv +${nextDelta}%)`);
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

  const isPinLockActive =
    Boolean(parentSettings.pinEnabled) &&
    typeof parentSettings.pinCode === 'string' &&
    /^\d{4}$/.test(parentSettings.pinCode);

  const openPremiumParentGate = () => {
    playClickSound();
    setPremiumGateOpen(true);
    setPremiumGatePassed(false);
    setPremiumGateQuiz(createRoomParentGateQuiz());
    setPremiumGateInput('');
    setPremiumGateError(null);
  };

  const handleSubmitPremiumGate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = premiumGateInput.trim();
    if (isPinLockActive) {
      if (trimmed === parentSettings.pinCode) {
        playCorrectSound();
        setPremiumGatePassed(true);
        setPremiumGateError(null);
      } else {
        playWrongSound();
        setPremiumGateInput('');
        setPremiumGateError('4자리 PIN 번호가 달라요.');
      }
      return;
    }
    if (Number(trimmed) === premiumGateQuiz.answer) {
      playCorrectSound();
      setPremiumGatePassed(true);
      setPremiumGateError(null);
    } else {
      playWrongSound();
      setPremiumGateInput('');
      setPremiumGateQuiz(createRoomParentGateQuiz());
      setPremiumGateError('정답이 달라요! 새 문제를 확인해 주세요.');
    }
  };

  const anyModalOpen =
    isShowcaseOpen ||
    isBadgeModalOpen ||
    isFeedModalOpen ||
    isPetGrowthModalOpen ||
    isSpecialShowcaseOpen ||
    premiumGateOpen ||
    Boolean(evolutionInfo) ||
    Boolean(collectionPreviewSet) ||
    Boolean(celebratingSetName);

  return (
    <section className="h-full flex flex-col gap-2 px-3 py-2 overflow-hidden">
      {/* 1. 대표 펫과 꾸민 방 (4:3 디오라마, .no-kid-scale로 그림·좌표 비율 100% 보존) */}
      <div
        className={`no-kid-scale w-full ${
          isDecoOpen
            ? 'h-[38%] min-h-[175px] max-h-[245px] shrink-0'
            : 'flex-1 min-h-0'
        }`}
      >
        <RoomStage
          fitContainer
          isEditMode={isEditMode}
          isViewMode={isViewMode}
          isModalOpen={anyModalOpen}
          onToggleEditMode={() => {
            setIsViewMode(false);
            setIsEditMode((v) => !v);
          }}
          onEnterViewMode={enterViewMode}
          onExitViewMode={() => setIsViewMode(false)}
          onOpenShowcase={() => setIsShowcaseOpen(true)}
          onOpenBadges={() => setIsBadgeModalOpen(true)}
          previewItem={previewItem}
          lastFedEvent={lastFedEvent}
        />
      </div>

      {feedToast}

      {/* 성체 레벨업 축하 배너 */}
      {levelUpBanner && (
        <div
          role="status"
          className="kid-panel bg-[#FFF3B0] px-3.5 py-2 flex items-center justify-between gap-2 animate-pop-in shrink-0"
        >
          <div className="min-w-0">
            <div className="text-[17px] font-extrabold text-[#2B180E] truncate">
              🎉 {levelUpBanner.petName} Lv.{levelUpBanner.newLevel} 달성! (+{levelUpBanner.bonusStars}★)
            </div>
            <p className="text-[15px] font-bold text-[#6B4630] truncate">
              전투 능력치 +{levelUpBanner.prevBonusPct}% → +{levelUpBanner.newBonusPct}%
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLevelUpBanner(null)}
            className="game-btn game-btn-secondary px-3 py-1 text-[15px] shrink-0"
          >
            확인
          </button>
        </div>
      )}

      {/* 방 구경 모드 안내 */}
      {isViewMode ? (
        <div className="kid-panel p-3 text-center space-y-2 animate-pop-in shrink-0">
          <p className="text-[19px] font-extrabold font-display text-[#2B180E]">
            우리 펫의 방을 구경하고 있어요!
          </p>
          <p className="text-[15px] font-bold text-[#5C3D28]">
            펫을 톡톡 눌러 쓰다듬거나 아래 버튼으로 돌아갈 수 있어요.
          </p>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setIsViewMode(false);
            }}
            className="game-btn game-btn-gold w-full py-2.5 text-[18px]"
          >
            구경 끝내기
          </button>
        </div>
      ) : (
        <>
          {/* 2. 중단 컨트롤: [펫 이름·단계] + [🏆 진열장] / [먹이 주기] + [방 꾸미기] */}
          <div className="shrink-0 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                data-testid="room-pet-growth-btn"
                onClick={() => {
                  playClickSound();
                  setIsPetGrowthModalOpen(true);
                }}
                className="game-btn game-btn-secondary flex-1 min-w-0 justify-start px-3 py-1.5 gap-2 text-left"
              >
                <span className="font-display text-[19px] font-extrabold text-[#2B180E] truncate">
                  {currentPet.nickname}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#FFE0EC] border border-[#3D2314] text-[15px] font-extrabold text-[#9D174D] shrink-0">
                  {growth.stageLabel}
                </span>
              </button>

              <button
                type="button"
                data-testid="room-showcase-btn"
                onClick={() => {
                  playClickSound();
                  setIsShowcaseOpen(true);
                }}
                className="game-btn game-btn-gold px-3 py-1.5 gap-1.5 text-[17px] shrink-0"
              >
                <Trophy className="w-5 h-5 stroke-[2.6] text-[#B45309] shrink-0" />
                <span className="font-display">진열장</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid="room-feed-btn"
                data-tutorial={
                  tutorialActive && tutorialStep === 3
                    ? foodInventory.normalSnack > 0
                      ? 'room-feed-snack'
                      : 'room-feed-meal'
                    : undefined
                }
                onClick={() => {
                  playClickSound();
                  // 튜토리얼 3단계에서 먹이를 보유 중이면 즉시 급여해 튜토리얼 진행 보장
                  if (tutorialActive && tutorialStep === 3 && totalFoodCount > 0) {
                    handleFeed(foodInventory.normalSnack > 0 ? 'normalSnack' : 'specialMeal');
                    return;
                  }
                  setIsFeedModalOpen(true);
                }}
                className="game-btn game-btn-mint py-2.5 px-3 text-[19px] font-display gap-2"
              >
                <Utensils className="w-5 h-5 stroke-[2.6] shrink-0" />
                <span>먹이 주기</span>
              </button>

              <button
                type="button"
                data-tutorial="room-deco-btn"
                onClick={toggleRoomDeco}
                className={`game-btn py-2.5 px-3 text-[19px] font-display gap-2 ${
                  isDecoOpen ? 'game-btn-sky' : 'game-btn-gold'
                }`}
              >
                <Palette className="w-5 h-5 stroke-[2.6] shrink-0" />
                <span>{isDecoOpen ? '꾸미기 닫기' : '방 꾸미기'}</span>
              </button>
            </div>
          </div>

          {/* 3-1. 하단 컴팩트 [✨ 스페셜 아이템 쇼케이스] 가로 배너 카드 (약 92px) */}
          {!isDecoOpen && (
            <div className="shrink-0 kid-panel bg-gradient-to-br from-[#FFF6CC] via-[#FFFDF7] to-[#FCE7F3] px-2.5 py-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-extrabold font-display text-[#2B180E] flex items-center gap-1">
                  <Sparkles className="w-4 h-4 text-[#D97706] shrink-0" />
                  <span>스페셜 아이템 쇼케이스</span>
                </h3>
                <button
                  type="button"
                  data-testid="room-special-all-btn"
                  onClick={() => {
                    playClickSound();
                    setIsSpecialShowcaseOpen(true);
                  }}
                  className="text-[14px] font-extrabold text-[#7C3AED] flex items-center gap-0.5 cursor-pointer shrink-0"
                >
                  <span>전체 보기</span>
                  <ChevronRight className="w-4 h-4 stroke-[2.8]" />
                </button>
              </div>

              <div className="flex gap-2 overflow-x-auto hide-scrollbar">
                {SPECIAL_SHOWCASE_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setSelectedSpecialId(item.id);
                      setIsSpecialShowcaseOpen(true);
                    }}
                    className="shrink-0 w-[238px] h-[56px] rounded-xl border-2 border-[#3D2314] border-b-[3px] bg-[#FFFDF7] overflow-hidden flex items-center text-left cursor-pointer active:translate-y-[1px] transition-transform"
                  >
                    <div className="relative w-[68px] h-full border-r-2 border-[#3D2314] overflow-hidden shrink-0">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="px-2 py-1 min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span
                          className={`px-1.5 py-0.2 rounded-full border border-[#3D2314] text-[11px] font-extrabold shrink-0 ${
                            item.isPremiumUpcoming
                              ? 'bg-[#EDE9FE] text-[#5B21B6]'
                              : 'bg-[#FFE066] text-[#2B180E]'
                          }`}
                        >
                          {item.badgeLabel}
                        </span>
                      </div>
                      <div className="text-[15px] font-extrabold text-[#2B180E] truncate font-display leading-tight mt-0.5">
                        {item.title}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 4. [방 꾸미기] 통합 패널: 배치 편집 · 구경 모드 · 보유 가구/배경 · 테마 컬렉션 */}
          {isDecoOpen && (
            <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pb-1 animate-pop-in">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setIsEditMode((v) => !v);
                  }}
                  className={`game-btn text-[18px] gap-1.5 ${
                    isEditMode ? 'game-btn-gold' : 'game-btn-secondary'
                  }`}
                >
                  <Move className="w-5 h-5 stroke-[2.5]" />
                  <span>{isEditMode ? '배치 완료' : '가구 위치 옮기기'}</span>
                </button>
                <button
                  type="button"
                  onClick={enterViewMode}
                  className="game-btn game-btn-secondary text-[18px] gap-1.5"
                >
                  <Eye className="w-5 h-5 stroke-[2.5] text-[#7C3AED]" />
                  <span>방 구경 모드</span>
                </button>
              </div>

              <DecoDrawer
                previewItem={previewItem}
                onPreviewItem={setPreviewItem}
                onClose={() => {
                  setIsDecoOpen(false);
                  setIsEditMode(false);
                  setPreviewItem(null);
                }}
              />

              {/* 테마 방 컬렉션 (가구 3/3 · 테마 방 4/4 수집 및 완성 미리보기) */}
              <div className="kid-panel p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[20px] font-extrabold font-display text-[#2B180E]">
                    테마 방 컬렉션
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setActiveTab('shop');
                    }}
                    className="text-[16px] font-extrabold text-[#B45309] flex items-center gap-1 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    상점 가기
                  </button>
                </div>

                <div className="space-y-2">
                  {DECOR_THEME_SETS.map((setMeta) => {
                    const prog = getThemeSetProgress(setMeta.name, ownedDecorIds);
                    const totalOwned = prog?.totalOwned ?? 0;
                    const totalCount = prog?.totalCount ?? 4;
                    const furnOwned = prog?.furnitureOwned ?? 0;
                    const furnTotal = prog?.furnitureTotal ?? 3;
                    const fullComplete = Boolean(prog?.fullRoomComplete);
                    const coverUrl =
                      prog?.themeItem?.imageUrl ?? prog?.furnitureItems[0]?.imageUrl;
                    return (
                      <button
                        key={setMeta.name}
                        type="button"
                        onClick={() => {
                          playClickSound();
                          setCollectionPreviewSet(setMeta.name);
                        }}
                        className="w-full rounded-2xl border-2 border-[#3D2314] p-2.5 flex items-center gap-3 text-left cursor-pointer"
                        style={{
                          backgroundColor: fullComplete ? setMeta.accentBg : '#FFF8E7',
                        }}
                      >
                        <div className="w-16 h-12 rounded-xl border border-[#3D2314]/40 overflow-hidden bg-[#FFFDF7] shrink-0">
                          {coverUrl && (
                            <img
                              src={coverUrl}
                              alt={setMeta.name}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[18px] font-extrabold text-[#2B180E] truncate">
                            {setMeta.name}
                          </div>
                          <div className="text-[16px] font-bold text-[#5C3D28]">
                            가구 {furnOwned}/{furnTotal} · 테마 방 {totalOwned}/{totalCount}
                          </div>
                        </div>
                        <span className="text-[16px] font-extrabold text-[#7C3AED] shrink-0">
                          미리보기
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* 먹이 주기 모달 (먹이 종류 · 가격 · 경험치 확인 후 구매·급여) */}
      {isFeedModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#2B180E]/65 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="먹이 주기"
            onClick={() => {
              playClickSound();
              setIsFeedModalOpen(false);
            }}
          >
            <div
              className="game-modal-frame w-full max-w-[380px] max-h-[85dvh] flex flex-col overflow-hidden animate-pop-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="game-modal-header flex items-center justify-between bg-[#FFE066] px-4 py-3">
                <h2 className="text-[22px] font-extrabold font-display text-[#2B180E]">
                  {currentPet.nickname} 먹이 주기
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setIsFeedModalOpen(false);
                  }}
                  aria-label="닫기"
                  className="game-btn game-btn-secondary w-11 h-11 rounded-xl p-0"
                >
                  <X className="w-6 h-6 stroke-[3]" />
                </button>
              </div>

              <div className="p-4 space-y-3 overflow-y-auto">
                <div className="rounded-2xl bg-[#FFF8E7] border-2 border-[#3D2314]/30 p-3 flex items-center justify-between gap-2">
                  <span className="text-[18px] font-extrabold text-[#2B180E]">
                    {growth.stageLabel}
                  </span>
                  <span className="text-[16px] font-extrabold font-num text-[#5C3D28]">
                    {growth.isMax
                      ? '최대 레벨!'
                      : growth.isAdult
                        ? `다음 Lv까지 ${growth.nextThreshold - growth.currentInStage} EXP`
                        : `진화까지 ${growth.nextThreshold - currentPet.exp} EXP`}
                  </span>
                </div>

                {(['normalSnack', 'specialMeal'] as FoodType[]).map((foodType) => {
                  const info = FOOD_CATALOG[foodType];
                  const ownedCnt = foodInventory[foodType];
                  const canAfford = stars >= info.price;
                  const diff = Math.max(0, info.price - stars);

                  return (
                    <div key={foodType} className="kid-panel p-3.5 space-y-2.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={
                            foodType === 'normalSnack'
                              ? '/assets/items/food_snack.webp'
                              : '/assets/items/food_feast.webp'
                          }
                          alt={info.name}
                          className="w-16 h-16 object-contain shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[20px] font-extrabold text-[#2B180E]">
                            {info.name}
                          </div>
                          <div className="text-[16px] font-bold text-[#5C3D28]">
                            경험치 +{info.exp} EXP · 가격 {info.price}별
                          </div>
                          <div className="text-[16px] font-extrabold text-[#15803D]">
                            지금 보유: {ownedCnt}개
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        data-tutorial={
                          foodType === 'normalSnack' ? 'room-feed-snack' : 'room-feed-meal'
                        }
                        onClick={() => handleFeed(foodType)}
                        className={`game-btn w-full text-[18px] ${
                          ownedCnt > 0
                            ? 'game-btn-mint'
                            : canAfford
                              ? 'game-btn-gold'
                              : 'bg-[#E5DFD0] text-[#5C4F73]'
                        }`}
                      >
                        {ownedCnt > 0
                          ? `먹이 주기 (+${info.exp} EXP)`
                          : canAfford
                            ? `${info.price}별로 사서 바로 주기`
                            : `${diff}별 더 필요`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* 펫 경험치 · 성장 정보 & 대표 펫 교체 모달 */}
      {isPetGrowthModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#2B180E]/65 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="펫 성장 정보"
            onClick={() => {
              playClickSound();
              setIsPetGrowthModalOpen(false);
            }}
          >
            <div
              className="game-modal-frame w-full max-w-[380px] max-h-[85dvh] flex flex-col overflow-hidden animate-pop-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="game-modal-header flex items-center justify-between bg-[#FFE066] px-4 py-3">
                <div className="flex items-center gap-2 text-[#2B180E]">
                  <Heart className="w-5 h-5 fill-[#FF6B9D] text-[#3D2314]" />
                  <h2 className="text-[22px] font-extrabold font-display">
                    {currentPet.nickname} 성장 정보
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setIsPetGrowthModalOpen(false);
                  }}
                  aria-label="닫기"
                  className="game-btn game-btn-secondary w-11 h-11 rounded-xl p-0"
                >
                  <X className="w-6 h-6 stroke-[3]" />
                </button>
              </div>

              <div className="p-4 space-y-4 overflow-y-auto">
                <div className="flex items-center gap-3">
                  <div
                    className="w-24 h-24 rounded-2xl border-2 border-[#3D2314] p-2 shrink-0 flex items-center justify-center"
                    style={{ backgroundColor: `${speciesMeta.accentColor}55` }}
                  >
                    <PetIllustration
                      speciesId={currentPet.speciesId}
                      stage={currentPet.stage}
                      showShadow={false}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-[22px] font-extrabold font-display text-[#2B180E]">
                      {currentPet.nickname}
                    </div>
                    <div className="text-[16px] font-extrabold text-[#9D174D]">
                      {growth.stageLabel}
                      {growth.isAdult ? ` · 전투력 +${totalAdultCombatBonusPct}%` : ''}
                    </div>
                    <div className="text-[16px] font-bold text-[#5C3D28]">
                      스킬: {growth.isAdult ? speciesMeta.awakenedSkillName : speciesMeta.skillName}
                    </div>
                  </div>
                </div>

                {/* 경험치 막대 */}
                <div className="space-y-1.5">
                  <div className="h-4 w-full bg-[#EFE3CC] border-2 border-[#3D2314] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#52E082] to-[#22C55E]"
                      style={{ width: `${Math.max(growth.percent, 8)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[16px] font-extrabold text-[#5C3D28] font-num">
                    <span>
                      {growth.isMax
                        ? '최대 레벨 달성!'
                        : growth.isAdult
                          ? `다음 Lv까지 ${growth.nextThreshold - growth.currentInStage} EXP`
                          : `다음 진화까지 ${growth.nextThreshold - currentPet.exp} EXP`}
                    </span>
                    <span>{growth.percent}%</span>
                  </div>
                </div>

                {/* 보유 펫 대표 교체 */}
                {pets.length > 1 && (
                  <div className="space-y-2">
                    <div className="text-[18px] font-extrabold text-[#2B180E]">
                      대표 펫 바꾸기
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {pets.map((p) => {
                        const active = p.id === currentPet.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              playClickSound();
                              setCurrentPet(p.id);
                            }}
                            className={`game-btn px-3 py-2 justify-between text-[16px] ${
                              active ? 'game-btn-gold' : 'game-btn-secondary'
                            }`}
                          >
                            <span className="truncate">{p.nickname}</span>
                            {active && <Check className="w-5 h-5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setIsPetGrowthModalOpen(false);
                    setIsShowcaseOpen(true);
                  }}
                  className="game-btn game-btn-secondary w-full text-[18px] gap-2"
                >
                  <Trophy className="w-5 h-5 text-[#B45309]" />
                  진열장에서 성장 가이드 보기
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* 스페셜 아이템 쇼케이스 홍보 모달 (v1.0 무료 정책 및 학부모 게이트 준수) */}
      {isSpecialShowcaseOpen &&
        (() => {
          const activeItem =
            SPECIAL_SHOWCASE_ITEMS.find((i) => i.id === selectedSpecialId) ??
            SPECIAL_SHOWCASE_ITEMS[0];
          return createPortal(
            <div
              className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#2B180E]/65 p-4"
              role="dialog"
              aria-modal="true"
              aria-label="스페셜 아이템 쇼케이스"
              onClick={() => {
                playClickSound();
                setIsSpecialShowcaseOpen(false);
              }}
            >
              <div
                className="game-modal-frame w-full max-w-[390px] max-h-[86dvh] flex flex-col overflow-hidden animate-pop-in"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="game-modal-header flex items-center justify-between bg-gradient-to-r from-[#FFE066] to-[#FFB36B] px-4 py-3 shrink-0">
                  <div className="flex items-center gap-1.5 text-[#2B180E]">
                    <Sparkles className="w-5 h-5 stroke-[2.6]" />
                    <h2 className="text-[21px] font-extrabold font-display">
                      스페셜 아이템 쇼케이스
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setIsSpecialShowcaseOpen(false);
                    }}
                    aria-label="닫기"
                    className="game-btn game-btn-secondary w-11 h-11 rounded-xl p-0 shrink-0"
                  >
                    <X className="w-6 h-6 stroke-[3]" />
                  </button>
                </div>

                <div className="p-4 space-y-3.5 overflow-y-auto">
                  {/* 대표 아이템 선택 칩 */}
                  <div className="flex gap-1.5 overflow-x-auto hide-scrollbar">
                    {SPECIAL_SHOWCASE_ITEMS.map((it) => (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => {
                          playClickSound();
                          setSelectedSpecialId(it.id);
                        }}
                        className={`game-btn shrink-0 px-3 text-[16px] ${
                          it.id === activeItem.id ? 'game-btn-gold' : 'game-btn-secondary'
                        }`}
                      >
                        {it.title.split(' ')[0]}
                      </button>
                    ))}
                  </div>

                  {/* 큰 이미지 미리보기 */}
                  <div className="relative w-full aspect-[4/3] rounded-2xl border-2 border-[#3D2314] overflow-hidden bg-[#FFF8E7]">
                    <img
                      src={activeItem.imageUrl}
                      alt={activeItem.title}
                      className="w-full h-full object-cover"
                    />
                    <span
                      className={`absolute top-2 left-2 px-3 py-1 rounded-full border-2 border-[#3D2314] text-[15px] font-extrabold ${
                        activeItem.isPremiumUpcoming
                          ? 'bg-[#EDE9FE] text-[#5B21B6]'
                          : 'bg-[#FFE066] text-[#2B180E]'
                      }`}
                    >
                      {activeItem.badgeLabel}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-[22px] font-extrabold font-display text-[#2B180E]">
                      {activeItem.title}
                    </h3>
                    <p className="kid-body break-keep">{activeItem.description}</p>
                    <div className="rounded-xl bg-[#DCFCE7] border border-[#16A34A]/50 px-3 py-2 text-[16px] font-extrabold text-[#14532D]">
                      ✨ {activeItem.benefit}
                    </div>
                  </div>

                  {/* 액션 버튼: 무료 항목은 상점 이동, 출시 예정 프리미엄은 방 미리보기 + 학부모 안내 */}
                  <div className="space-y-2">
                    {activeItem.previewSetName && (
                      <button
                        type="button"
                        onClick={() => {
                          playClickSound();
                          setIsSpecialShowcaseOpen(false);
                          setCollectionPreviewSet(activeItem.previewSetName!);
                        }}
                        className="game-btn game-btn-secondary w-full text-[18px] gap-1.5"
                      >
                        <Eye className="w-5 h-5 text-[#7C3AED]" />
                        방 미리보기
                      </button>
                    )}

                    {activeItem.isPremiumUpcoming ? (
                      <button
                        type="button"
                        onClick={() => {
                          setIsSpecialShowcaseOpen(false);
                          openPremiumParentGate();
                        }}
                        className="game-btn game-btn-violet w-full text-[18px] gap-1.5"
                      >
                        <ShieldCheck className="w-5 h-5" />
                        학부모 안내 보기
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          playClickSound();
                          setIsSpecialShowcaseOpen(false);
                          setActiveTab('shop');
                        }}
                        className="game-btn game-btn-gold w-full text-[19px] gap-1.5"
                      >
                        <ShoppingBag className="w-5 h-5" />
                        상점에서 보기
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>,
            document.body,
          );
        })()}

      {/* 출시 예정 프리미엄 학부모 안내 모달 (구구단/4자리 PIN 학부모 게이트 통과 필수) */}
      {premiumGateOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#2B180E]/65 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="학부모 프리미엄 안내"
            onClick={() => {
              playClickSound();
              setPremiumGateOpen(false);
            }}
          >
            <div
              className="game-modal-frame w-full max-w-[360px] overflow-hidden animate-pop-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="game-modal-header flex items-center justify-between bg-[#52E082] px-4 py-3">
                <h2 className="text-[20px] font-extrabold font-display text-[#2B180E]">
                  {premiumGatePassed ? '프리미엄 팩 안내 (v1.0)' : '보호자 확인'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setPremiumGateOpen(false);
                  }}
                  aria-label="닫기"
                  className="game-btn game-btn-secondary w-11 h-11 rounded-xl p-0"
                >
                  <X className="w-6 h-6 stroke-[3]" />
                </button>
              </div>

              {!premiumGatePassed ? (
                <form onSubmit={handleSubmitPremiumGate} className="p-4 space-y-3 text-center">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EDE9FE] border-2 border-[#3D2314] flex items-center justify-center">
                    {isPinLockActive ? (
                      <KeyRound className="w-6 h-6 text-[#6D28D9]" />
                    ) : (
                      <Lock className="w-6 h-6 text-[#6D28D9]" />
                    )}
                  </div>
                  <p className="kid-body">
                    {isPinLockActive
                      ? '학부모 4자리 PIN 번호를 입력해 주세요.'
                      : '아래 구구단 정답을 입력해 주세요.'}
                  </p>
                  {!isPinLockActive && (
                    <div className="kid-panel py-3 text-[24px] font-extrabold font-num">
                      {premiumGateQuiz.a} × {premiumGateQuiz.b} = ?
                    </div>
                  )}
                  <input
                    type={isPinLockActive ? 'password' : 'number'}
                    inputMode="numeric"
                    maxLength={isPinLockActive ? 4 : 3}
                    value={premiumGateInput}
                    onChange={(e) => setPremiumGateInput(e.target.value)}
                    placeholder={isPinLockActive ? '4자리 PIN' : '정답 입력'}
                    autoFocus
                    className="w-full rounded-xl border-2 border-[#3D2314] bg-[#FFFDF7] px-3 py-3 text-center text-[20px] font-extrabold font-num"
                  />
                  {premiumGateError && (
                    <p className="text-[16px] font-extrabold text-[#BE123C]">{premiumGateError}</p>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPremiumGateOpen(false)}
                      className="game-btn game-btn-secondary text-[18px]"
                    >
                      취소
                    </button>
                    <button type="submit" className="game-btn game-btn-mint text-[18px]">
                      확인
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-4 space-y-3 text-center">
                  <p className="kid-body break-keep">
                    Starry Pets v1.0은 광고와 인앱 결제가 없는 완전 무료 버전이에요! 향후 업데이트에서 선택형 프리미엄 테마 팩이 추가될 예정이며, 현재 모든 기본·테마 아이템은 상점에서 학습 별(★)로 무료 획득할 수 있습니다.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setPremiumGateOpen(false);
                    }}
                    className="game-btn game-btn-mint w-full text-[18px]"
                  >
                    확인했어요
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}

      {/* 테마 방 컬렉션 4종 완성 미리보기 모달 */}
      <ThemeRoomPreviewModal
        isOpen={Boolean(collectionPreviewSet)}
        mode="collection-full"
        setName={collectionPreviewSet}
        onClose={() => setCollectionPreviewSet(null)}
        onGoToShopSet={() => setActiveTab('shop')}
      />

      {/* 최초 4/4 테마 방 완성 축하 카드 */}
      {celebratingSetName &&
        (() => {
          const prog = getThemeSetProgress(celebratingSetName, ownedDecorIds);
          if (!prog) return null;
          return createPortal(
            <div
              className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#3D2314]/65"
              role="dialog"
              aria-modal="true"
              onClick={() => {
                playClickSound();
                setCelebratingSetName(null);
              }}
            >
              <div
                className="game-modal-frame w-full max-w-sm overflow-hidden text-center animate-pop-in"
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  className="border-b-[3px] border-[#3D2314] px-4 py-3"
                  style={{ backgroundColor: prog.meta.accentBg }}
                >
                  <div className="text-[16px] font-extrabold" style={{ color: prog.meta.accentText }}>
                    <Sparkles className="w-4 h-4 inline mr-1" />
                    테마 방 4/4 완성!
                  </div>
                  <h3 className="text-[22px] font-extrabold text-[#2B180E] font-display mt-0.5">
                    {prog.meta.name} 완성!
                  </h3>
                </div>
                <div className="p-4 space-y-3">
                  {prog.themeItem?.imageUrl && (
                    <div className="w-full aspect-[4/3] rounded-2xl border-2 border-[#3D2314] overflow-hidden">
                      <img
                        src={prog.themeItem.imageUrl}
                        alt={prog.meta.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <p className="kid-sub">
                    전용 배경과 가구 3종을 모두 모았어요!
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound();
                        setCelebratingSetName(null);
                      }}
                      className="game-btn game-btn-secondary text-[18px]"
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
                      className="game-btn game-btn-mint text-[18px]"
                    >
                      바로 꾸미기
                    </button>
                  </div>
                </div>
              </div>
            </div>,
            document.body,
          );
        })()}

      {/* 명예 진열장 모달 (피규어 · 뱃지 211종 · 성장 가이드 통합) */}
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

      {/* 전용 뱃지 도감 모달 */}
      {isBadgeModalOpen && (
        <Suspense fallback={null}>
          <BadgeCollectionModal
            isOpen
            onClose={() => setIsBadgeModalOpen(false)}
          />
        </Suspense>
      )}

      {/* 진화 축하 모달 */}
      {evolutionInfo &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/55"
            role="dialog"
            aria-modal="true"
            aria-labelledby="evolution-modal-title"
          >
            <div className="game-modal-frame w-full max-w-[360px] max-h-[85dvh] flex flex-col overflow-hidden text-center animate-pop-in">
              <div className="bg-[#FFCE31] border-b-[3px] border-[#3D2314] px-4 py-3 shrink-0">
                <h2 id="evolution-modal-title" className="text-[22px] font-extrabold text-[#2B180E]">
                  {evolutionInfo.becameAdult ? '성체 진화 완성!' : '짜잔! 펫이 진화했어요!'}
                </h2>
              </div>

              <div className="p-5 flex-1 min-h-0 overflow-y-auto flex flex-col items-center space-y-3">
                <div className="w-36 h-36 rounded-3xl bg-[#FFF8E7] border-2 border-[#EFE3CC] flex items-center justify-center">
                  <div className="w-28 h-28">
                    <PetIllustration
                      speciesId={currentPet.speciesId}
                      stage={evolutionInfo.nextStage}
                      showShadow={false}
                    />
                  </div>
                </div>

                <div className="px-4 py-1 rounded-full bg-[#FFF3B0] border-2 border-[#3D2314] text-[18px] font-extrabold text-[#2B180E]">
                  {getPetStageLabel(evolutionInfo.prevStage)} → {getPetStageLabel(evolutionInfo.nextStage)}
                </div>

                <div className="rounded-2xl bg-[#FFF8E7] border-2 border-[#3D2314]/30 p-3 text-[16px] font-bold text-[#3D2314] w-full">
                  {evolutionInfo.becameAdult
                    ? `전투 능력치 +${adultBaseBonusPct}% · 이동속도 +${ADULT_MOVE_SPEED_BONUS_PCT}% · 각성 스킬 [${speciesMeta.awakenedSkillName}] (×${ADULT_SKILL_POWER_MULT}) 해금!`
                    : evolutionInfo.prevStage === 'egg'
                      ? `부화 완료! [${basicAttackLabel}] & [${speciesMeta.skillName}] 활성화!`
                      : `${currentPet.nickname}가 어린이 단계로 쑥쑥 자랐어요!`}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setEvolutionInfo(null);
                  }}
                  className="game-btn game-btn-mint w-full text-[20px]"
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
