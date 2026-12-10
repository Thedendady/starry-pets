import { useFloatingToast } from '../layout/FloatingToast';
import { createPortal } from 'react-dom';
import { useState } from 'react';
import {
  Check,
  Cookie,
  Egg,
  Eye,
  Home,
  KeyRound,
  Lock,
  Package,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DECOR_CATEGORY_META,
  DECOR_ITEMS,
  DECOR_THEME_SETS,
  THEME_BUNDLE_PACKAGES,
  getDecorItemById,
  getThemeSetProgress,
  type ThemeBundlePackageMeta,
} from '../../data/decorations';
import { PET_SPECIES_LIST } from '../../data/pets';
import {
  FOOD_CATALOG,
  getPetAdoptionPrice,
  useGameStore,
} from '../../store/useGameStore';
import type { DecorCategory, DecorItem, FoodType } from '../../types/game';
import {
  playClickSound,
  playCorrectSound,
  playPurchaseSound,
  playWrongSound,
} from '../../utils/sound';
import { DecorIllustration } from '../room/DecorIllustration';
import { PetIllustration } from '../room/PetIllustration';
import { ThemeRoomPreviewModal } from '../room/ThemeRoomPreviewModal';

type ShopSubTab = 'room' | 'package' | 'food' | 'egg';

const SUB_TABS: {
  id: ShopSubTab;
  label: string;
  icon: typeof Home;
  activeBg: string;
}[] = [
  { id: 'room', label: '방 꾸미기', icon: Home, activeBg: 'bg-[#52E082] text-[#2B180E]' },
  { id: 'package', label: '테마 패키지', icon: Package, activeBg: 'bg-[#FFE066] text-[#2B180E]' },
  { id: 'food', label: '먹이', icon: Cookie, activeBg: 'bg-[#FFB36B] text-[#2B180E]' },
  { id: 'egg', label: '새 알', icon: Egg, activeBg: 'bg-[#C4B5FD] text-[#2B180E]' },
];

const ROOM_FILTER_CATS = DECOR_CATEGORY_META.filter((c) => c.group === 'room');

const CATEGORY_SHORT_LABEL: Record<DecorCategory, string> = {
  theme: '배경',
  bed: '침대',
  window: '창문',
  rug: '러그',
  toy: '소품',
  wall: '벽장식',
  accessory: '액세서리',
};

function createParentGateQuiz() {
  const a = 3 + Math.floor(Math.random() * 7); // 3~9
  const b = 3 + Math.floor(Math.random() * 7); // 3~9
  return { a, b, answer: a * b };
}

/** 상점 탭: 방 꾸미기(전 품목 별 직구), 스페셜 테마 풀세트 패키지(학부모 게이트 연동), 먹이, 새 알 */
export function ShopTab() {
  const [subTab, setSubTab] = useState<ShopSubTab>('room');
  const [roomFilter, setRoomFilter] = useState<DecorCategory>('theme');
  const [setFilter, setSetFilter] = useState<string | null>(null);
  const { toast: toast, show: showToast } = useFloatingToast();
  const [previewBgItem, setPreviewBgItem] = useState<DecorItem | null>(null);

  // 스페셜 테마 풀세트 패키지: 학부모 게이트 → 정식 출시 안내 모달 상태
  const [gatePackage, setGatePackage] = useState<ThemeBundlePackageMeta | null>(null);
  const [gatePassed, setGatePassed] = useState(false);
  const [gateQuiz, setGateQuiz] = useState(createParentGateQuiz);
  const [gateAnswerInput, setGateAnswerInput] = useState('');
  const [gateErrorMsg, setGateErrorMsg] = useState<string | null>(null);

  const stars = useGameStore((s) => s.stars);
  const foodInventory = useGameStore((s) => s.foodInventory);
  const ownedDecorIds = useGameStore((s) => s.ownedDecorIds);
  const roomPlacement = useGameStore((s) => s.roomPlacement);
  const pets = useGameStore((s) => s.pets);
  const currentPet = useGameStore((s) => s.getCurrentPet());
  const isAdult = useGameStore((s) => s.isCurrentPetAdult());
  const parentSettings = useGameStore((s) => s.parentSettings);

  const buyFood = useGameStore((s) => s.buyFood);
  const buyDecorItem = useGameStore((s) => s.buyDecorItem);
  const equipDecorItem = useGameStore((s) => s.equipDecorItem);
  const adoptPetEgg = useGameStore((s) => s.adoptPetEgg);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const isPinLockActive =
    Boolean(parentSettings.pinEnabled) &&
    typeof parentSettings.pinCode === 'string' &&
    /^\d{4}$/.test(parentSettings.pinCode);

  const openPackageParentGate = (pkg: ThemeBundlePackageMeta) => {
    playClickSound();
    setGatePackage(pkg);
    setGatePassed(false);
    setGateQuiz(createParentGateQuiz());
    setGateAnswerInput('');
    setGateErrorMsg(null);
  };

  const closePackageModal = () => {
    playClickSound();
    setGatePackage(null);
    setGatePassed(false);
    setGateAnswerInput('');
    setGateErrorMsg(null);
  };

  const handleSubmitParentGate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = gateAnswerInput.trim();
    if (isPinLockActive) {
      if (trimmed === parentSettings.pinCode) {
        playCorrectSound();
        setGatePassed(true);
        setGateErrorMsg(null);
      } else {
        playWrongSound();
        setGateAnswerInput('');
        setGateErrorMsg('4자리 PIN 번호가 올바르지 않아요.');
      }
      return;
    }

    if (Number(trimmed) === gateQuiz.answer) {
      playCorrectSound();
      setGatePassed(true);
      setGateErrorMsg(null);
    } else {
      playWrongSound();
      setGateAnswerInput('');
      setGateQuiz(createParentGateQuiz());
      setGateErrorMsg('정답이 달라요! 새 구구단 문제를 확인해 주세요.');
    }
  };

  const handleBuyFood = (foodType: FoodType) => {
    const ok = buyFood(foodType);
    if (!ok) {
      playClickSound();
      showToast('학습 별이 부족해요!');
      return;
    }
    playPurchaseSound();
    showToast(`${FOOD_CATALOG[foodType].name}을(를) 구매했어요! 내 방에서 먹여주세요.`);
  };

  const handleBuyDecor = (item: DecorItem) => {
    const ok = buyDecorItem(item.id);
    if (!ok) {
      playClickSound();
      showToast('학습 별이 부족해요!');
      return;
    }
    playPurchaseSound();
    showToast(`[${item.name}] 구매 완료! 바로 장착할 수 있어요.`);
  };

  const handleEquipDecor = (item: DecorItem) => {
    playClickSound();
    equipDecorItem(item.id);
    showToast(`[${item.name}]을(를) 바로 장착했어요!`);
  };

  const isDecorEquipped = (item: DecorItem): boolean => {
    if (item.category === 'accessory') return false;
    if (item.category === 'theme') return roomPlacement.theme === item.id;
    if (item.category === 'toy') {
      return roomPlacement.toys.some((t) => t.id === item.id);
    }
    if (item.category === 'wall') {
      return roomPlacement.wallDecos.some((w) => w.id === item.id);
    }
    return roomPlacement[item.category]?.id === item.id;
  };

  const renderDecorCard = (item: DecorItem) => {
    const owned = ownedDecorIds.includes(item.id);
    const equipped = isDecorEquipped(item);
    const canAfford = stars >= item.price;

    return (
      <div
        key={item.id}
        className={`cartoon-card-sm p-2.5 flex flex-col justify-between gap-2 transition-transform ${
          equipped ? 'slot-selected-glow' : ''
        }`}
      >
        <div>
          <div className="relative h-20 rounded-xl bg-gradient-to-b from-[#FFFDF7] to-[#FFF2D4] border-2 border-[#3D2314] p-2 flex items-center justify-center overflow-hidden shadow-[inset_0_2px_0_rgba(255,255,255,0.92)]">
            <DecorIllustration item={item} className="w-full h-full" />
            {item.giftBoxExclusive ? (
              <span className="absolute top-1 left-1 bg-[#A78BFA] text-[#FFFDF7] border border-[#3D2314] rounded-full px-1.5 py-0.5 text-[9px] font-extrabold leading-none">
                희귀
              </span>
            ) : item.setName ? (
              <span className="absolute top-1 left-1 bg-[#FFFDF7]/95 text-[#3D2314] border border-[#3D2314] rounded-full px-1.5 py-0.5 text-[9px] font-extrabold leading-none max-w-[78%] truncate">
                {item.setName}
              </span>
            ) : null}
            {owned && (
              <span className="absolute top-1 right-1 bg-[#52E082] text-[#3D2314] border border-[#3D2314] rounded-full px-1.5 py-0.5 text-[9px] font-extrabold leading-none">
                보유
              </span>
            )}
          </div>
          <div className="mt-2 text-xs font-extrabold text-[#3D2314] truncate">
            {item.name}
          </div>
          <div className="text-[10px] font-bold text-[#7D5A44] line-clamp-1">
            {item.description}
          </div>
        </div>

        <div className="space-y-1.5">
          {item.category === 'theme' && (
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setPreviewBgItem(item);
              }}
              className="game-btn game-btn-secondary w-full py-1.5 text-[11px] gap-1"
            >
              <Eye className="w-3.5 h-3.5 stroke-[2.5] text-[#7C3AED]" />
              내 방 미리보기
            </button>
          )}
          {owned ? (
            <button
              type="button"
              onClick={() => handleEquipDecor(item)}
              className={`game-btn w-full py-1.5 text-xs gap-1 ${
                equipped
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : 'game-btn-sky'
              }`}
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              {equipped
                ? item.category === 'theme'
                  ? '사용 중'
                  : '장착 중'
                : item.category === 'theme'
                  ? '배경 적용'
                  : '즉시 장착'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleBuyDecor(item)}
              className={`game-btn w-full py-1.5 text-xs gap-1 ${
                canAfford
                  ? item.giftBoxExclusive
                    ? 'game-btn-violet'
                    : 'game-btn-gold'
                  : 'bg-[#E5DFD0] text-[#8E83A3]'
              }`}
            >
              <img
                src="/assets/items/star_coin.webp"
                alt="별"
                className="w-4 h-4 object-contain"
              />
              {item.price}별 구매
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="p-2.5 space-y-2.5">
      {/* 4개 서브 탭 바 (방 꾸미기 · 테마 패키지 · 먹이 · 새 알) */}
      <div className="grid grid-cols-4 gap-1.5">
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-tutorial={`shop-tab-${tab.id}`}
              onClick={() => {
                playClickSound();
                setSubTab(tab.id);
              }}
              className={`game-btn flex-col min-h-[46px] py-1.5 px-1 gap-0.5 text-[10.5px] ${
                active
                  ? `${tab.activeBg} slot-selected-glow`
                  : 'game-btn-secondary text-[#6B4630]'
              }`}
            >
              <Icon className="w-4 h-4 stroke-[2.5] shrink-0" />
              <span className="truncate leading-none font-extrabold">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 구매/장착 알림: 고정 플로팅 토스트 */}
      {toast}

      {/* 1) 방 꾸미기 탭 (기존 선물 상자 품목 포함 전 71종 학습 별 직접 구매) */}
      {subTab === 'room' && (
        <div className="space-y-2.5">
          {/* 카테고리 필터 */}
          <div className="flex gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
            {ROOM_FILTER_CATS.map((cat) => {
              const active = setFilter === null && roomFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setSetFilter(null);
                    setRoomFilter(cat.id);
                  }}
                  className={`shrink-0 px-3 py-1 rounded-full border-2 border-[#3D2314] text-xs font-extrabold cursor-pointer ${
                    active ? 'bg-[#52E082] text-[#2B180E]' : 'bg-[#FFFDF7] text-[#6B4630]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* 5대 테마 세트 모아보기 칩 */}
          <div className="flex gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
            {DECOR_THEME_SETS.map((setMeta) => {
              const prog = getThemeSetProgress(setMeta.name, ownedDecorIds);
              const ownedCnt = prog?.totalOwned ?? 0;
              const totalCnt = prog?.totalCount ?? 4;
              const active = setFilter === setMeta.name;
              return (
                <button
                  key={setMeta.name}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setSetFilter(active ? null : setMeta.name);
                  }}
                  className={`shrink-0 px-2.5 py-1 rounded-full border-[1.5px] border-[#3D2314] text-[11px] font-extrabold cursor-pointer flex items-center gap-1 ${
                    active ? 'ring-2 ring-[#FFE066]' : ''
                  }`}
                  style={{
                    backgroundColor: active ? setMeta.accentBg : '#FFF8E7',
                    color: active ? setMeta.accentText : '#6B4630',
                  }}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{setMeta.shortLabel}</span>
                  <span className="font-num opacity-85">
                    {ownedCnt}/{totalCnt}
                  </span>
                </button>
              );
            })}
          </div>

          {setFilter && (() => {
            const prog = getThemeSetProgress(setFilter, ownedDecorIds);
            if (!prog) return null;
            return (
              <div
                className="cartoon-card-sm px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-extrabold"
                style={{ backgroundColor: prog.meta.accentBg, color: prog.meta.accentText }}
              >
                <span>{prog.meta.name} 수집 현황</span>
                <span className="font-num">
                  가구 세트 {prog.furnitureOwned}/{prog.furnitureTotal} · 테마 방 {prog.totalOwned}/{prog.totalCount}
                </span>
              </div>
            );
          })()}

          <div className="grid grid-cols-2 gap-2.5">
            {(setFilter
              ? DECOR_ITEMS.filter((i) => i.setName === setFilter)
              : DECOR_ITEMS.filter((i) => i.category === roomFilter)
            ).map(renderDecorCard)}
          </div>
        </div>
      )}

      {/* 2) 스페셜 테마 풀세트 패키지 탭 (4종 풀세트 + 보너스 400★ 결합 상품 · 학부모 게이트 필수) */}
      {subTab === 'package' && (
        <div className="space-y-2.5">
          {/* 상단 스페셜 패키지 헤더 배너 */}
          <div className="cartoon-card bg-gradient-to-r from-[#FFF3BE] via-[#FFE699] to-[#FFD978] p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="game-section-ribbon game-ribbon-pink">
                <Package className="w-3.5 h-3.5 text-[#BE123C]" />
                <span>스페셜 테마 풀세트 패키지</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFDF7] border-[1.5px] border-[#3D2314] px-2 py-0.5 text-[9.5px] font-extrabold text-[#15803D]">
                <ShieldCheck className="w-3 h-3" />
                학부모 인증 필수
              </span>
            </div>
            <p className="text-[11px] font-bold text-[#4A3321] leading-snug">
              전용 배경 · 침대 · 러그 · 소품 <strong>4종 풀세트</strong>와{' '}
              <strong className="text-[#B45309]">보너스 별 +400★</strong>가 함께 담긴 스페셜 패키지예요!
              <span className="block text-[10px] text-[#7D5A44] mt-0.5">
                · 모든 꾸미기 아이템은 ‘방 꾸미기’에서 학습 별(★)로도 100% 개별 구매할 수 있어요.
              </span>
            </p>
          </div>

          {/* 5대 테마 풀세트 결합 패키지 카드 목록 */}
          <div className="space-y-2.5">
            {THEME_BUNDLE_PACKAGES.map((pkg) => {
              const setMeta = DECOR_THEME_SETS.find((s) => s.name === pkg.setName);
              const items = pkg.itemIds
                .map((id) => getDecorItemById(id))
                .filter((it): it is DecorItem => Boolean(it));
              const ownedItems = items.filter((it) => ownedDecorIds.includes(it.id));
              const ownedCount = ownedItems.length;
              const missingCount = items.length - ownedCount;
              const allOwned = items.length > 0 && missingCount === 0;
              const bgItem = items.find((it) => it.category === 'theme');
              const individualTotalStars = items.reduce((sum, it) => sum + it.price, 0);

              return (
                <div
                  key={pkg.id}
                  className="cartoon-card overflow-hidden"
                  style={{ borderColor: '#3D2314' }}
                >
                  {/* 패키지 상단 헤더 + 배경 배너 */}
                  <div
                    className="relative h-20 w-full border-b-2 border-[#3D2314] overflow-hidden"
                    style={{ backgroundColor: setMeta?.accentBg ?? '#FFF3C4' }}
                  >
                    {bgItem?.imageUrl && (
                      <img
                        src={bgItem.imageUrl}
                        alt={pkg.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2B180E]/75 via-[#2B180E]/25 to-transparent" />
                    <div className="absolute top-1.5 right-2 flex items-center gap-1">
                      <span className="cartoon-badge bg-[#FFE066] px-2 py-0.5 text-[10px] font-extrabold text-[#2B180E] flex items-center gap-0.5 font-num">
                        <img
                          src="/assets/items/star_coin.webp"
                          alt="별"
                          className="w-3.5 h-3.5 object-contain"
                        />
                        보너스 +{pkg.bonusStars}★
                      </span>
                    </div>
                    <div className="absolute bottom-1.5 inset-x-2.5 flex items-end justify-between gap-2">
                      <div>
                        <div className="font-display text-sm font-extrabold text-[#FFFDF7] drop-shadow-[0_1.5px_0_#2B180E]">
                          {pkg.title}
                        </div>
                        <div className="text-[10px] font-bold text-[#FFF3C4] drop-shadow-[0_1px_0_#2B180E]">
                          4종 풀세트(개별 {individualTotalStars.toLocaleString()}★ 가치) + 보너스 +{pkg.bonusStars}★
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 구성품 4종 목록 + 보유 안내 + 구매 버튼 */}
                  <div className="p-2.5 space-y-2">
                    <div className="grid grid-cols-4 gap-1.5">
                      {items.map((item) => {
                        const owned = ownedDecorIds.includes(item.id);
                        return (
                          <div
                            key={item.id}
                            className={`rounded-xl border-[1.5px] p-1 flex flex-col items-center text-center relative ${
                              owned
                                ? 'bg-[#DCFCE7]/75 border-[#16A34A]'
                                : 'bg-[#FFFDF7] border-[#3D2314]/35'
                            }`}
                          >
                            {owned && (
                              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#52E082] border border-[#3D2314] flex items-center justify-center">
                                <Check className="w-2.5 h-2.5 text-[#2B180E] stroke-[3]" />
                              </span>
                            )}
                            <div className="w-10 h-10 rounded-lg bg-[#FFF8E7] overflow-hidden flex items-center justify-center p-0.5">
                              <DecorIllustration item={item} className="w-full h-full" />
                            </div>
                            <span className="text-[8.5px] font-extrabold text-[#7D5A44] mt-0.5 leading-none">
                              {CATEGORY_SHORT_LABEL[item.category]}
                            </span>
                            <span className="text-[9px] font-extrabold text-[#2B180E] truncate w-full leading-tight mt-0.5">
                              {item.name.replace(' 배경', '')}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* 이미 보유한 구성품 안내 */}
                    <div
                      className={`rounded-xl border px-2.5 py-1.5 text-[10px] font-extrabold flex items-center justify-between gap-2 ${
                        allOwned
                          ? 'bg-[#DCFCE7] border-[#16A34A]/60 text-[#14532D]'
                          : ownedCount > 0
                            ? 'bg-[#FEF3C7] border-[#D97706]/60 text-[#92400E]'
                            : 'bg-[#FFF8E7] border-[#3D2314]/25 text-[#6B4630]'
                      }`}
                    >
                      <span>
                        {allOwned
                          ? '✓ 4종 구성품을 모두 보유 중이에요! (중복 구매 주의)'
                          : ownedCount > 0
                            ? `이미 보유 중인 구성품 ${ownedCount}종 포함 · 미보유 ${missingCount}종 + 보너스 +${pkg.bonusStars}★`
                            : `4종 풀세트 전부 미보유 · 보너스 +${pkg.bonusStars}★ 함께 지급`}
                      </span>
                      <span className="font-num shrink-0">
                        {ownedCount}/{items.length}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openPackageParentGate(pkg)}
                      className={`game-btn w-full py-2.5 text-xs sm:text-sm gap-1.5 font-display ${
                        allOwned ? 'game-btn-secondary' : 'game-btn-gold'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5 stroke-[2.6]" />
                      <span>
                        {allOwned
                          ? '구성품 모두 보유 중 · 상품 안내 보기'
                          : `풀세트 + 보너스 ${pkg.bonusStars}★ 구매 안내 (보호자 인증)`}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3) 먹이 탭 (6단계 튜토리얼 data-tutorial 유지) */}
      {subTab === 'food' && (
        <div className="space-y-2.5">
          {(['normalSnack', 'specialMeal'] as FoodType[]).map((foodType) => {
            const info = FOOD_CATALOG[foodType];
            const count = foodInventory[foodType];
            const canAfford = stars >= info.price;
            return (
              <div
                key={foodType}
                className="cartoon-card p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-16 h-16 rounded-2xl border-[2.5px] border-[#3D2314] border-b-[4px] flex items-center justify-center shrink-0 p-1.5 ${
                      foodType === 'normalSnack' ? 'bg-[#FFE5B4]' : 'bg-[#DCFCE7]'
                    }`}
                  >
                    <img
                      src={
                        foodType === 'normalSnack'
                          ? '/assets/items/food_snack.webp'
                          : '/assets/items/food_feast.webp'
                      }
                      alt={info.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-base font-extrabold text-[#2B2338]">
                        {info.name}
                      </h3>
                      <span className="cartoon-badge bg-[#FFF8E7] px-2 py-0.5 text-[10px] font-extrabold text-[#2B2338]">
                        보유 {count}개
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#6B5E80] mt-0.5">
                      {info.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  data-tutorial={
                    foodType === 'normalSnack' ? 'shop-buy-snack' : 'shop-buy-meal'
                  }
                  onClick={() => handleBuyFood(foodType)}
                  className={`cartoon-btn px-3 py-2 text-xs font-extrabold flex items-center gap-1 shrink-0 ${
                    canAfford
                      ? 'bg-[#FFCF33] text-[#3D2314]'
                      : 'bg-[#E5DFD0] text-[#8E83A3]'
                  }`}
                >
                  <img
                    src="/assets/items/star_coin.webp"
                    alt="별"
                    className="w-4 h-4 object-contain"
                  />
                  {info.price}별
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 4) 새 펫 알 입양 탭 */}
      {subTab === 'egg' && (
        <div className="space-y-3">
          {!isAdult && (
            <div className="cartoon-card-sm bg-[#EDE9FE] p-3 flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-[#6D28D9] shrink-0 stroke-[2.5]" />
              <p className="text-xs font-extrabold text-[#4C1D95]">
                현재 펫({currentPet.nickname})이 성체(1,800 EXP)에 도달하면 새 펫 알을 입양할 수 있어요!
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            {PET_SPECIES_LIST.map((species) => {
              const alreadyOwned = pets.some((p) => p.speciesId === species.id);
              const adoptionPrice = getPetAdoptionPrice(species.id);
              const canAdopt = isAdult && !alreadyOwned && stars >= adoptionPrice;
              return (
                <div
                  key={species.id}
                  className="cartoon-card-sm p-3 flex flex-col items-center text-center justify-between gap-2"
                >
                  <div className="w-20 h-20">
                    <PetIllustration
                      speciesId={species.id}
                      stage={alreadyOwned ? 'child' : 'egg'}
                    />
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-[#2B2338]">
                      {species.name}
                    </div>
                    <div className="text-[10px] font-bold text-[#6B5E80]">
                      스킬: {species.skillName}
                    </div>
                  </div>

                  {alreadyOwned ? (
                    <span className="cartoon-badge bg-[#DCFCE7] text-[#15803D] w-full py-1.5 text-xs font-extrabold">
                      보유 중
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!isAdult}
                      onClick={() => {
                        const ok = adoptPetEgg(species.id);
                        if (!ok) {
                          playClickSound();
                          showToast(`학습 별 ${adoptionPrice.toLocaleString()}개가 필요해요!`);
                          return;
                        }
                        playPurchaseSound();
                        showToast(`${species.name} 알을 입양했어요! 내 방으로 이동합니다.`);
                        window.setTimeout(() => setActiveTab('room'), 700);
                      }}
                      className={`cartoon-btn w-full py-1.5 text-xs font-extrabold flex items-center justify-center gap-1 ${
                        canAdopt
                          ? 'bg-[#A78BFA] text-[#FFFDF5]'
                          : 'bg-[#E5DFD0] text-[#8E83A3]'
                      }`}
                    >
                      {!isAdult ? (
                        <>
                          <Lock className="w-3.5 h-3.5" /> 성체 필요
                        </>
                      ) : adoptionPrice === 0 ? (
                        <>무료 입양</>
                      ) : (
                        <>
                          <img
                            src="/assets/items/star_coin.webp"
                            alt="별"
                            className="w-4 h-4 object-contain"
                          />
                          {adoptionPrice.toLocaleString()}별 입양
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 상점 방 배경 실시간 미리보기 모달 */}
      <ThemeRoomPreviewModal
        isOpen={Boolean(previewBgItem)}
        mode="shop-bg"
        themeItem={previewBgItem}
        onClose={() => setPreviewBgItem(null)}
        onBuyTheme={(it) => {
          handleBuyDecor(it);
        }}
        onEquipTheme={(it) => {
          handleEquipDecor(it);
        }}
      />

      {/* 유료 스페셜 테마 패키지 학부모 게이트 → 정식 출시 안내 모달 */}
      {gatePackage &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#3D2314]/60 backdrop-blur-[2px] p-4"
            role="dialog"
            aria-modal="true"
            aria-label={gatePassed ? 'Google Play 출시 안내' : '학부모 인증 게이트'}
            onClick={closePackageModal}
          >
            <div
              className="game-modal-frame w-full max-w-[360px] overflow-hidden animate-pop-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="game-modal-header flex items-center justify-between bg-gradient-to-r from-[#FFE375] to-[#FFCA3A] px-4 py-3">
                <div className="flex items-center gap-2 text-[#2B180E]">
                  {gatePassed ? (
                    <Package className="w-5 h-5 stroke-[2.5]" />
                  ) : (
                    <ShieldCheck className="w-5 h-5 stroke-[2.5]" />
                  )}
                  <h2 className="text-sm font-extrabold font-display">
                    {gatePassed ? '스페셜 패키지 구매 안내' : '보호자 확인 (학부모 게이트)'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closePackageModal}
                  aria-label="닫기"
                  className="game-btn game-btn-secondary w-9 h-9 min-h-[36px] rounded-xl p-0"
                >
                  <X className="w-4 h-4 stroke-[3]" />
                </button>
              </div>

              {!gatePassed ? (
                <form onSubmit={handleSubmitParentGate} className="p-4 space-y-3 text-center">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-[#EDE9FE] border-2 border-[#3D2314] flex items-center justify-center">
                    {isPinLockActive ? (
                      <KeyRound className="w-6 h-6 text-[#6D28D9]" />
                    ) : (
                      <Lock className="w-6 h-6 text-[#6D28D9]" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-extrabold text-[#2B180E]">
                      유료 패키지 안내는 보호자 인증 후 확인할 수 있어요
                    </p>
                    <p className="text-[11px] font-bold text-[#6B4630]">
                      {isPinLockActive
                        ? '학부모 설정에서 등록한 4자리 PIN 번호를 입력해 주세요.'
                        : '아래 구구단 문제의 정답을 입력해 주세요.'}
                    </p>
                  </div>

                  {!isPinLockActive && (
                    <div className="cartoon-card-sm py-2.5 px-4 text-xl font-extrabold font-num text-[#2B180E]">
                      {gateQuiz.a} × {gateQuiz.b} = ?
                    </div>
                  )}

                  <input
                    type={isPinLockActive ? 'password' : 'number'}
                    inputMode="numeric"
                    maxLength={isPinLockActive ? 4 : 3}
                    value={gateAnswerInput}
                    onChange={(e) => setGateAnswerInput(e.target.value)}
                    placeholder={isPinLockActive ? '4자리 PIN 입력' : '정답 숫자 입력'}
                    autoFocus
                    className="w-full rounded-xl border-2 border-[#3D2314] bg-[#FFFDF7] px-3 py-2.5 text-center text-base font-extrabold font-num text-[#2B180E] focus:outline-none focus:ring-2 focus:ring-[#FFCF33]"
                  />

                  {gateErrorMsg && (
                    <p className="text-[11px] font-extrabold text-[#BE123C]">
                      {gateErrorMsg}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={closePackageModal}
                      className="game-btn game-btn-secondary py-2 text-xs"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      className="game-btn game-btn-mint py-2 text-xs"
                    >
                      인증 확인
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-4 space-y-3 text-center">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFF3B0] border-2 border-[#3D2314] flex items-center justify-center">
                    <Package className="w-7 h-7 text-[#B45309]" />
                  </div>
                  <div className="space-y-1">
                    <span className="cartoon-badge bg-[#EDE9FE] text-[#5B21B6] px-2.5 py-0.5 text-[10px] font-extrabold">
                      {gatePackage.title}
                    </span>
                    <h3 className="text-sm font-extrabold text-[#2B180E] pt-1 leading-snug">
                      Google Play 스토어 정식 출시 후
                      <br />
                      인앱 결제로 구매할 수 있어요
                    </h3>
                    <p className="text-[11px] font-bold text-[#6B4630] leading-relaxed">
                      현재 웹 테스트 빌드에서는 실제 결제가 진행되지 않습니다.
                      <br />
                      구성품: <strong>{gatePackage.setName} 4종 풀세트 + 보너스 +{gatePackage.bonusStars}★</strong>
                    </p>
                  </div>

                  {(() => {
                    const ownedCnt = gatePackage.itemIds.filter((id) =>
                      ownedDecorIds.includes(id),
                    ).length;
                    if (ownedCnt <= 0) return null;
                    return (
                      <div className="rounded-xl bg-[#FEF3C7] border border-[#D97706]/60 px-3 py-1.5 text-[10.5px] font-extrabold text-[#92400E]">
                        현재 이 패키지의 구성품 중 {ownedCnt}/4종을 이미 보유하고 있어요.
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const targetSet = gatePackage.setName;
                        closePackageModal();
                        setSubTab('room');
                        setSetFilter(targetSet);
                      }}
                      className="game-btn game-btn-gold py-2 text-[11px]"
                    >
                      별(★)로 구경하기
                    </button>
                    <button
                      type="button"
                      onClick={closePackageModal}
                      className="game-btn game-btn-mint py-2 text-xs"
                    >
                      확인
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
