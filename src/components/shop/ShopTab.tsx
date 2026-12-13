import { useFloatingToast } from '../layout/FloatingToast';
import { createPortal } from 'react-dom';
import { useRef, useState } from 'react';
import {
  Check,
  Cookie,
  Egg,
  Eye,
  Home,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DECOR_CATEGORY_META,
  DECOR_ITEMS,
  DECOR_THEME_SETS,
  THEME_BUNDLE_PACKAGES,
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

type ShopSubTab = 'room' | 'food' | 'egg';

const SUB_TABS: {
  id: ShopSubTab;
  label: string;
  icon: typeof Home;
  activeBg: string;
}[] = [
  { id: 'room', label: '가구', icon: Home, activeBg: 'bg-[#52E082] text-[#2B180E]' },
  { id: 'food', label: '먹이', icon: Cookie, activeBg: 'bg-[#FFB36B] text-[#2B180E]' },
  { id: 'egg', label: '새 알', icon: Egg, activeBg: 'bg-[#C4B5FD] text-[#2B180E]' },
];

const ROOM_FILTER_CATS = DECOR_CATEGORY_META.filter((c) => c.group === 'room');

function createParentGateQuiz() {
  const a = 3 + Math.floor(Math.random() * 7);
  const b = 3 + Math.floor(Math.random() * 7);
  return { a, b, answer: a * b };
}

/**
 * 상점 탭 (6~7세 단순화 개편)
 * - 주요 분류 3개: [가구 · 먹이 · 새 알]
 * - 가구 안에 배경·테마 필터·v1.0 무료 세트 안내·완성 모습 미리보기·수집 진행률 통합
 * - 목록 카드: 그림 · 이름 · 가격 · 구매 가능 여부 / 정확한 부족 차액('N별 더 필요')
 * - 상품 터치 시 상세 모달 (설명 · 방 배경 미리보기 · 구매 확인 · 연타 중복 차감 방지)
 */
export function ShopTab() {
  const [subTab, setSubTab] = useState<ShopSubTab>('room');
  const [roomFilter, setRoomFilter] = useState<DecorCategory>('theme');
  const [setFilter, setSetFilter] = useState<string | null>(null);
  const { toast, show: showToast } = useFloatingToast();

  // 상품 상세 모달 & 방 배경/컬렉션 미리보기 모달
  const [detailItem, setDetailItem] = useState<DecorItem | null>(null);
  const [previewBgItem, setPreviewBgItem] = useState<DecorItem | null>(null);
  const [collectionPreviewSet, setCollectionPreviewSet] = useState<string | null>(null);

  // v1.0 무료 세트 안내 모달 + 학부모 게이트
  const [showFreeSetList, setShowFreeSetList] = useState(false);
  const [gatePackage, setGatePackage] = useState<ThemeBundlePackageMeta | null>(null);
  const [gatePassed, setGatePassed] = useState(false);
  const [gateQuiz, setGateQuiz] = useState(createParentGateQuiz);
  const [gateAnswerInput, setGateAnswerInput] = useState('');
  const [gateErrorMsg, setGateErrorMsg] = useState<string | null>(null);

  // 빠른 연속 터치에 의한 중복 차감 방지 락
  const buyLockUntilRef = useRef(0);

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

  const acquireBuyLock = (): boolean => {
    const now = Date.now();
    if (now < buyLockUntilRef.current) return false;
    buyLockUntilRef.current = now + 350;
    return true;
  };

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
        setGateErrorMsg('4자리 PIN 번호가 달라요.');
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
      setGateErrorMsg('정답이 달라요! 새 구구단을 확인해 주세요.');
    }
  };

  const handleBuyFood = (foodType: FoodType) => {
    if (!acquireBuyLock()) return;
    const ok = buyFood(foodType);
    if (!ok) {
      playClickSound();
      const diff = Math.max(0, FOOD_CATALOG[foodType].price - stars);
      showToast(`${diff.toLocaleString()}별이 더 필요해요!`);
      return;
    }
    playPurchaseSound();
    showToast(`${FOOD_CATALOG[foodType].name} 구매 완료!`);
  };

  const handleBuyDecor = (item: DecorItem) => {
    if (ownedDecorIds.includes(item.id)) return;
    if (!acquireBuyLock()) return;
    const ok = buyDecorItem(item.id);
    if (!ok) {
      playClickSound();
      const diff = Math.max(0, item.price - stars);
      showToast(`${diff.toLocaleString()}별이 더 필요해요!`);
      return;
    }
    playPurchaseSound();
    showToast(`[${item.name}] 구매 완료! 바로 배치할 수 있어요.`);
  };

  const handleEquipDecor = (item: DecorItem) => {
    playClickSound();
    equipDecorItem(item.id);
    showToast(`[${item.name}]을(를) 방에 배치했어요!`);
  };

  const isDecorEquipped = (item: DecorItem): boolean => {
    if (item.category === 'accessory') return false;
    if (item.category === 'theme') return roomPlacement.theme === item.id;
    if (item.category === 'toy') return roomPlacement.toys.some((t) => t.id === item.id);
    if (item.category === 'wall') return roomPlacement.wallDecos.some((w) => w.id === item.id);
    return roomPlacement[item.category]?.id === item.id;
  };

  const filteredItems = setFilter
    ? DECOR_ITEMS.filter((i) => i.setName === setFilter)
    : DECOR_ITEMS.filter((i) => i.category === roomFilter);

  return (
    <section className="h-full flex flex-col gap-2 px-3 pt-2 overflow-hidden">
      {toast}

      {/* 주요 분류 3개: [가구 · 먹이 · 새 알] (상단 고정) */}
      <div className="shrink-0 grid grid-cols-3 gap-2">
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
              className={`game-btn py-2 px-2 text-[19px] font-display gap-1.5 ${
                active ? tab.activeBg : 'game-btn-secondary text-[#5C3D28]'
              }`}
            >
              <Icon className="w-5 h-5 stroke-[2.6] shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== 1. 가구 탭 (배경 · 테마 필터 고정 + 상품 그리드 내부 스크롤) ==================== */}
      {subTab === 'room' && (
        <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
          {/* 카테고리 필터 */}
          <div className="shrink-0 flex gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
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
                  className={`game-btn shrink-0 px-3 py-1.5 text-[16px] ${
                    active ? 'game-btn-mint' : 'game-btn-secondary'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* 5대 테마 필터 + v1.0 무료 세트 안내 버튼 */}
          <div className="shrink-0 flex gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
            {DECOR_THEME_SETS.map((setMeta) => {
              const prog = getThemeSetProgress(setMeta.name, ownedDecorIds);
              const active = setFilter === setMeta.name;
              return (
                <button
                  key={setMeta.name}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setSetFilter(active ? null : setMeta.name);
                  }}
                  className="game-btn shrink-0 px-3 py-1.5 text-[15px] gap-1"
                  style={{
                    backgroundColor: active ? setMeta.accentBg : '#FFFDF7',
                    color: active ? setMeta.accentText : '#5C3D28',
                  }}
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    {setMeta.shortLabel} {prog?.totalOwned ?? 0}/{prog?.totalCount ?? 4}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                playClickSound();
                setShowFreeSetList(true);
              }}
              className="game-btn game-btn-gold shrink-0 px-3 py-1.5 text-[15px] gap-1"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>v1.0 무료 세트</span>
            </button>
          </div>

          {/* 테마 선택 시 수집 진행률 + 완성 모습 미리보기 */}
          {setFilter && (() => {
            const prog = getThemeSetProgress(setFilter, ownedDecorIds);
            if (!prog) return null;
            return (
              <div
                className="shrink-0 kid-panel px-3 py-2 flex items-center justify-between gap-2 flex-wrap"
                style={{ backgroundColor: prog.meta.accentBg, color: prog.meta.accentText }}
              >
                <div className="text-[16px] font-extrabold">
                  {prog.meta.name} · 가구 {prog.furnitureOwned}/{prog.furnitureTotal} · 테마 방{' '}
                  {prog.totalOwned}/{prog.totalCount}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setCollectionPreviewSet(prog.meta.name);
                  }}
                  className="game-btn game-btn-secondary px-3 py-1 text-[15px] gap-1"
                >
                  <Eye className="w-4 h-4" />
                  완성 모습 보기
                </button>
              </div>
            );
          })()}

          {/* 상품 목록 카드 (내부 스크롤 영역) */}
          <div className="flex-1 min-h-0 overflow-y-auto pb-2">
          <div className="grid grid-cols-2 gap-2.5">
            {filteredItems.map((item) => {
              const owned = ownedDecorIds.includes(item.id);
              const equipped = isDecorEquipped(item);
              const diff = Math.max(0, item.price - stars);
              const canAfford = diff === 0;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setDetailItem(item);
                  }}
                  className={`kid-panel p-2.5 flex flex-col justify-between gap-2 text-left cursor-pointer active:scale-[0.99] transition-transform ${
                    equipped ? 'ring-2 ring-[#22C55E]' : ''
                  }`}
                >
                  <div className="w-full h-24 rounded-xl bg-[#FFF8E7] border border-[#3D2314]/30 p-1.5 flex items-center justify-center overflow-hidden">
                    <DecorIllustration item={item} className="w-full h-full" />
                  </div>

                  <div className="space-y-1">
                    <div className="text-[18px] font-extrabold text-[#2B180E] leading-snug break-keep">
                      {item.name}
                    </div>
                    <div className="text-[17px] font-extrabold font-num text-[#B45309] flex items-center gap-1">
                      <img
                        src="/assets/items/star_coin.webp"
                        alt=""
                        aria-hidden="true"
                        className="w-5 h-5 object-contain"
                      />
                      <span>{item.price.toLocaleString()}별</span>
                    </div>
                  </div>

                  <div
                    className={`w-full rounded-xl py-1.5 px-2 text-center text-[16px] font-extrabold ${
                      owned
                        ? equipped
                          ? 'bg-[#DCFCE7] text-[#14532D]'
                          : 'bg-[#E0F2FE] text-[#0C4A6E]'
                        : canAfford
                          ? 'bg-[#FFE066] text-[#2B180E]'
                          : 'bg-[#EFECE4] text-[#5C3D28]'
                    }`}
                  >
                    {owned
                      ? equipped
                        ? '사용 중'
                        : '보유 중'
                      : canAfford
                        ? '구매 가능'
                        : `${diff.toLocaleString()}별 더 필요`}
                  </div>
                </button>
              );
            })}
          </div>
          </div>
        </div>
      )}

      {/* ==================== 2. 먹이 탭 (반복 구매 유지) ==================== */}
      {subTab === 'food' && (
        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pb-2">
          {(['normalSnack', 'specialMeal'] as FoodType[]).map((foodType) => {
            const info = FOOD_CATALOG[foodType];
            const count = foodInventory[foodType];
            const diff = Math.max(0, info.price - stars);
            const canAfford = diff === 0;
            return (
              <div key={foodType} className="kid-panel p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-[#FFF8E7] border-2 border-[#3D2314] p-1.5 shrink-0">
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
                  <div className="min-w-0 flex-1">
                    <div className="text-[20px] font-extrabold text-[#2B180E]">{info.name}</div>
                    <div className="text-[16px] font-bold text-[#5C3D28]">
                      경험치 +{info.exp} EXP · 보유 {count}개
                    </div>
                    <div className="text-[18px] font-extrabold text-[#B45309] font-num">
                      {info.price}별
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  data-tutorial={
                    foodType === 'normalSnack' ? 'shop-buy-snack' : 'shop-buy-meal'
                  }
                  onClick={() => handleBuyFood(foodType)}
                  className={`game-btn w-full text-[18px] ${
                    canAfford ? 'game-btn-gold' : 'bg-[#E5DFD0] text-[#5C4F73]'
                  }`}
                >
                  {canAfford
                    ? `${info.price}별로 구매하기`
                    : `${diff.toLocaleString()}별 더 필요`}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== 3. 새 알 입양 탭 ==================== */}
      {subTab === 'egg' && (
        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pb-2">
          {!isAdult && (
            <div className="kid-panel bg-[#EDE9FE] p-3.5 flex items-center gap-2.5">
              <Lock className="w-6 h-6 text-[#6D28D9] shrink-0" />
              <p className="text-[16px] font-extrabold text-[#4C1D95]">
                현재 펫({currentPet.nickname})이 성체가 되면 새 펫 알을 입양할 수 있어요!
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            {PET_SPECIES_LIST.map((species) => {
              const alreadyOwned = pets.some((p) => p.speciesId === species.id);
              const adoptionPrice = getPetAdoptionPrice(species.id);
              const diff = Math.max(0, adoptionPrice - stars);
              const canAdopt = isAdult && !alreadyOwned && diff === 0;
              return (
                <div
                  key={species.id}
                  className="kid-panel p-3 flex flex-col items-center text-center justify-between gap-2"
                >
                  <div className="w-20 h-20">
                    <PetIllustration
                      speciesId={species.id}
                      stage={alreadyOwned ? 'child' : 'egg'}
                    />
                  </div>
                  <div>
                    <div className="text-[18px] font-extrabold text-[#2B180E]">
                      {species.name}
                    </div>
                    <div className="text-[16px] font-bold text-[#B45309] font-num">
                      {adoptionPrice === 0 ? '무료' : `${adoptionPrice.toLocaleString()}별`}
                    </div>
                  </div>

                  {alreadyOwned ? (
                    <span className="w-full rounded-xl bg-[#DCFCE7] text-[#14532D] py-2 text-[16px] font-extrabold">
                      보유 중
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!isAdult}
                      onClick={() => {
                        if (!acquireBuyLock()) return;
                        const ok = adoptPetEgg(species.id);
                        if (!ok) {
                          playClickSound();
                          showToast(`${diff.toLocaleString()}별이 더 필요해요!`);
                          return;
                        }
                        playPurchaseSound();
                        showToast(`${species.name} 알 입양 완료!`);
                        window.setTimeout(() => setActiveTab('room'), 600);
                      }}
                      className={`game-btn w-full text-[16px] px-2 ${
                        canAdopt ? 'game-btn-violet' : 'bg-[#E5DFD0] text-[#5C4F73]'
                      }`}
                    >
                      {!isAdult
                        ? '성체 필요'
                        : diff > 0
                          ? `${diff.toLocaleString()}별 더 필요`
                          : '입양하기'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== 상품 상세 · 미리보기 · 구매 확인 모달 ==================== */}
      {detailItem &&
        (() => {
          const owned = ownedDecorIds.includes(detailItem.id);
          const equipped = isDecorEquipped(detailItem);
          const diff = Math.max(0, detailItem.price - stars);
          const canAfford = diff === 0;
          return createPortal(
            <div
              className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#2B180E]/65 p-4"
              role="dialog"
              aria-modal="true"
              aria-label={`${detailItem.name} 상세`}
              onClick={() => {
                playClickSound();
                setDetailItem(null);
              }}
            >
              <div
                className="game-modal-frame w-full max-w-[360px] overflow-hidden animate-pop-in"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="game-modal-header flex items-center justify-between bg-[#FFE066] px-4 py-3">
                  <h2 className="text-[20px] font-extrabold font-display text-[#2B180E] truncate">
                    {detailItem.name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setDetailItem(null);
                    }}
                    aria-label="닫기"
                    className="game-btn game-btn-secondary w-11 h-11 rounded-xl p-0 shrink-0"
                  >
                    <X className="w-6 h-6 stroke-[3]" />
                  </button>
                </div>

                <div className="p-4 space-y-3.5 text-center">
                  <div className="w-full h-36 rounded-2xl bg-[#FFF8E7] border-2 border-[#3D2314]/30 p-3 flex items-center justify-center overflow-hidden">
                    <DecorIllustration item={detailItem} className="w-full h-full" />
                  </div>

                  {detailItem.setName && (
                    <span className="inline-block px-3 py-1 rounded-full bg-[#EDE9FE] border border-[#3D2314] text-[16px] font-extrabold text-[#5B21B6]">
                      {detailItem.setName} 세트
                    </span>
                  )}

                  <p className="kid-body break-keep">{detailItem.description}</p>

                  <div className="text-[20px] font-extrabold font-num text-[#B45309]">
                    가격: {detailItem.price.toLocaleString()}별 (내 별 {stars.toLocaleString()}별)
                  </div>

                  {/* 배경 또는 테마 세트 미리보기 (별이 부족해도 미리보기 가능, 소유권/배치 불변) */}
                  {detailItem.category === 'theme' ? (
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound();
                        const target = detailItem;
                        setDetailItem(null);
                        setPreviewBgItem(target);
                      }}
                      className="game-btn game-btn-secondary w-full text-[18px] gap-1.5"
                    >
                      <Eye className="w-5 h-5 text-[#7C3AED]" />
                      내 방에 미리보기
                    </button>
                  ) : detailItem.setName ? (
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound();
                        const targetSet = detailItem.setName!;
                        setDetailItem(null);
                        setCollectionPreviewSet(targetSet);
                      }}
                      className="game-btn game-btn-secondary w-full text-[18px] gap-1.5"
                    >
                      <Eye className="w-5 h-5 text-[#7C3AED]" />
                      테마 방 배치 미리보기
                    </button>
                  ) : null}

                  {owned ? (
                    <button
                      type="button"
                      onClick={() => {
                        handleEquipDecor(detailItem);
                        setDetailItem(null);
                      }}
                      className="game-btn game-btn-mint w-full text-[19px] gap-1.5"
                    >
                      <Check className="w-5 h-5 stroke-[3]" />
                      {equipped ? '이미 방에 사용 중이에요' : '내 방에 바로 배치하기'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        handleBuyDecor(detailItem);
                        setDetailItem(null);
                      }}
                      className={`game-btn w-full text-[19px] ${
                        canAfford ? 'game-btn-gold' : 'bg-[#E5DFD0] text-[#5C4F73]'
                      }`}
                    >
                      {canAfford
                        ? `${detailItem.price.toLocaleString()}별로 구매하기`
                        : `${diff.toLocaleString()}별 더 필요`}
                    </button>
                  )}
                </div>
              </div>
            </div>,
            document.body,
          );
        })()}

      {/* v1.0 무료 세트 목록 모달 */}
      {showFreeSetList &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#2B180E]/65 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="v1.0 무료 세트 안내"
            onClick={() => setShowFreeSetList(false)}
          >
            <div
              className="game-modal-frame w-full max-w-[380px] max-h-[85dvh] flex flex-col overflow-hidden animate-pop-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="game-modal-header flex items-center justify-between bg-[#52E082] px-4 py-3">
                <h2 className="text-[20px] font-extrabold font-display text-[#2B180E]">
                  v1.0 무료 테마 세트
                </h2>
                <button
                  type="button"
                  onClick={() => setShowFreeSetList(false)}
                  aria-label="닫기"
                  className="game-btn game-btn-secondary w-11 h-11 rounded-xl p-0"
                >
                  <X className="w-6 h-6 stroke-[3]" />
                </button>
              </div>
              <div className="p-4 space-y-3 overflow-y-auto">
                <p className="kid-sub">
                  v1.0은 광고와 유료 결제가 없는 완전 무료 버전이에요! 모든 테마 세트를 학습 별(★)로 모을 수 있어요.
                </p>
                {THEME_BUNDLE_PACKAGES.map((pkg) => {
                  const ownedCnt = pkg.itemIds.filter((id) => ownedDecorIds.includes(id)).length;
                  return (
                    <div key={pkg.id} className="kid-panel p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[18px] font-extrabold text-[#2B180E]">
                          {pkg.title}
                        </span>
                        <span className="text-[16px] font-extrabold text-[#15803D]">
                          {ownedCnt}/4 보유
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowFreeSetList(false);
                          openPackageParentGate(pkg);
                        }}
                        className="game-btn game-btn-mint w-full text-[17px]"
                      >
                        v1.0 무료 제공 안내 (보호자 확인)
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* 방 배경 & 테마 완성 미리보기 모달 */}
      <ThemeRoomPreviewModal
        isOpen={Boolean(previewBgItem)}
        mode="shop-bg"
        themeItem={previewBgItem}
        onClose={() => setPreviewBgItem(null)}
        onBuyTheme={(it) => handleBuyDecor(it)}
        onEquipTheme={(it) => handleEquipDecor(it)}
      />

      <ThemeRoomPreviewModal
        isOpen={Boolean(collectionPreviewSet)}
        mode="collection-full"
        setName={collectionPreviewSet}
        onClose={() => setCollectionPreviewSet(null)}
        onGoToShopSet={(name) => {
          setCollectionPreviewSet(null);
          setSetFilter(name);
        }}
      />

      {/* v1.0 무료 제공 안내 학부모 게이트 모달 */}
      {gatePackage &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#3D2314]/65 p-4"
            role="dialog"
            aria-modal="true"
            aria-label={gatePassed ? 'v1.0 무료 제공 안내' : '학부모 인증 게이트'}
            onClick={closePackageModal}
          >
            <div
              className="game-modal-frame w-full max-w-[360px] overflow-hidden animate-pop-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="game-modal-header flex items-center justify-between bg-[#52E082] px-4 py-3">
                <h2 className="text-[20px] font-extrabold font-display text-[#2B180E]">
                  {gatePassed ? 'v1.0 무료 제공 안내' : '보호자 확인'}
                </h2>
                <button
                  type="button"
                  onClick={closePackageModal}
                  aria-label="닫기"
                  className="game-btn game-btn-secondary w-11 h-11 rounded-xl p-0"
                >
                  <X className="w-6 h-6 stroke-[3]" />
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
                  <p className="kid-body">
                    {isPinLockActive
                      ? '학부모 4자리 PIN 번호를 입력해 주세요.'
                      : '아래 구구단 정답을 입력해 주세요.'}
                  </p>
                  {!isPinLockActive && (
                    <div className="kid-panel py-3 text-[24px] font-extrabold font-num">
                      {gateQuiz.a} × {gateQuiz.b} = ?
                    </div>
                  )}
                  <input
                    type={isPinLockActive ? 'password' : 'number'}
                    inputMode="numeric"
                    maxLength={isPinLockActive ? 4 : 3}
                    value={gateAnswerInput}
                    onChange={(e) => setGateAnswerInput(e.target.value)}
                    placeholder={isPinLockActive ? '4자리 PIN' : '정답 입력'}
                    autoFocus
                    className="w-full rounded-xl border-2 border-[#3D2314] bg-[#FFFDF7] px-3 py-3 text-center text-[20px] font-extrabold font-num"
                  />
                  {gateErrorMsg && (
                    <p className="text-[16px] font-extrabold text-[#BE123C]">{gateErrorMsg}</p>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={closePackageModal} className="game-btn game-btn-secondary text-[18px]">
                      취소
                    </button>
                    <button type="submit" className="game-btn game-btn-mint text-[18px]">
                      확인
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-4 space-y-3 text-center">
                  <p className="kid-body">
                    Starry Pets v1.0은 광고와 유료 결제가 없는 완전 무료 버전이에요! 이 테마의 모든 아이템(배경·침대·러그·소품)은 방 꾸미기 탭에서 학습으로 모은 별(★)로 100% 무료로 모을 수 있어요.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const targetSet = gatePackage.setName;
                        closePackageModal();
                        setSubTab('room');
                        setSetFilter(targetSet);
                      }}
                      className="game-btn game-btn-gold text-[17px]"
                    >
                      가구 보러가기
                    </button>
                    <button type="button" onClick={closePackageModal} className="game-btn game-btn-mint text-[18px]">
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
