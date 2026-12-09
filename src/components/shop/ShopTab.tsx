import { useFloatingToast } from '../layout/FloatingToast';
import { lazy, Suspense, useRef, useState } from 'react';
import {
  Check,
  Cookie,
  Egg,
  Eye,
  Gift,
  Home,
  Lock,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  DECOR_CATEGORY_META,
  DECOR_ITEMS,
  DECOR_THEME_SETS,
  GIFT_BOX_POOL,
  getThemeSetProgress,
} from '../../data/decorations';
import { PET_SPECIES_LIST } from '../../data/pets';
import {
  FOOD_CATALOG,
  GIFT_BOX_DUPLICATE_REFUND,
  GIFT_BOX_PRICE,
  getPetAdoptionPrice,
  useGameStore,
} from '../../store/useGameStore';
import type {
  DecorCategory,
  DecorItem,
  FoodType,
  GiftBoxResult,
} from '../../types/game';
import { playClickSound, playPurchaseSound } from '../../utils/sound';
import { DecorIllustration } from '../room/DecorIllustration';
import { PetIllustration } from '../room/PetIllustration';
import { ThemeRoomPreviewModal } from '../room/ThemeRoomPreviewModal';

// 선물 상자 개봉 모달 지연 로딩
const GiftBoxModal = lazy(() =>
  import('./GiftBoxModal').then((m) => ({ default: m.GiftBoxModal })),
);

type ShopSubTab = 'giftbox' | 'food' | 'room' | 'egg' | 'charge';

const SUB_TABS: {
  id: ShopSubTab;
  label: string;
  icon: typeof Gift;
  activeBg: string;
}[] = [
  { id: 'giftbox', label: '선물 상자', icon: Gift, activeBg: 'bg-[#FF6B9D] text-[#FFFDF5]' },
  { id: 'food', label: '먹이', icon: Cookie, activeBg: 'bg-[#FF924C] text-[#2B2338]' },
  { id: 'room', label: '방 꾸미기', icon: Home, activeBg: 'bg-[#4ADE80] text-[#2B2338]' },
  { id: 'egg', label: '새 알', icon: Egg, activeBg: 'bg-[#A78BFA] text-[#FFFDF5]' },
  { id: 'charge', label: '별 충전', icon: Zap, activeBg: 'bg-[#FFCE31] text-[#2B2338]' },
];

const ROOM_FILTER_CATS = DECOR_CATEGORY_META.filter((c) => c.group === 'room');

/** 상점 탭: 6개 서브 탭 (선물 상자, 먹이, 펫 꾸미기, 방 꾸미기, 새 알, 별 충전) */
export function ShopTab() {
  const [subTab, setSubTab] = useState<ShopSubTab>('giftbox');
  const [roomFilter, setRoomFilter] = useState<DecorCategory>('theme');
  const [setFilter, setSetFilter] = useState<string | null>(null);
  const { toast: toast, show: showToast } = useFloatingToast();
  const [giftResult, setGiftResult] = useState<GiftBoxResult | null>(null);
  const [giftOpenSeq, setGiftOpenSeq] = useState(0);
  const [isGiftModalOpen, setIsGiftModalOpen] = useState(false);
  const giftOpenLockRef = useRef(false);
  const [previewBgItem, setPreviewBgItem] = useState<DecorItem | null>(null);

  const stars = useGameStore((s) => s.stars);
  const foodInventory = useGameStore((s) => s.foodInventory);
  const ownedDecorIds = useGameStore((s) => s.ownedDecorIds);
  const roomPlacement = useGameStore((s) => s.roomPlacement);
  const pets = useGameStore((s) => s.pets);
  const currentPet = useGameStore((s) => s.getCurrentPet());
  const isAdult = useGameStore((s) => s.isCurrentPetAdult());

  const buyFood = useGameStore((s) => s.buyFood);
  const buyDecorItem = useGameStore((s) => s.buyDecorItem);
  const equipDecorItem = useGameStore((s) => s.equipDecorItem);
  const openGiftBox = useGameStore((s) => s.openGiftBox);
  const adoptPetEgg = useGameStore((s) => s.adoptPetEgg);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const handleOpenGiftBox = () => {
    // 연속 탭/중복 클릭 시 단 1회만 차감·추첨·지급되도록 동기 락 적용
    if (giftOpenLockRef.current) return;
    giftOpenLockRef.current = true;
    const res = openGiftBox();
    if (!res.success) {
      giftOpenLockRef.current = false;
      playClickSound();
      showToast(`별이 부족해요! (${GIFT_BOX_PRICE}별 필요)`);
      return;
    }
    setGiftResult(res);
    setGiftOpenSeq((n) => n + 1);
    setIsGiftModalOpen(true);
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
        className={`cartoon-card-sm p-2.5 flex flex-col justify-between gap-2 ${
          owned ? 'bg-[#FFFDF5]' : 'bg-white'
        }`}
      >
        <div>
          <div className="relative h-20 rounded-xl bg-[#FFF8E7] border-2 border-[#3D2314] p-2 flex items-center justify-center overflow-hidden">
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
              className="cartoon-btn w-full py-1 text-[11px] font-extrabold bg-[#FFF8E7] text-[#3D2314] flex items-center justify-center gap-1"
            >
              <Eye className="w-3.5 h-3.5 stroke-[2.5] text-[#7C3AED]" />
              내 방 미리보기
            </button>
          )}
          {owned ? (
            <button
              type="button"
              onClick={() => handleEquipDecor(item)}
              className={`cartoon-btn w-full py-1.5 text-xs font-extrabold flex items-center justify-center gap-1 ${
                equipped
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : 'bg-[#4CC9F0] text-[#3D2314]'
              }`}
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
              {equipped ? (item.category === 'theme' ? '사용 중' : '장착 중') : item.category === 'theme' ? '배경 적용' : '즉시 장착'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleBuyDecor(item)}
              className={`cartoon-btn w-full py-1.5 text-xs font-extrabold flex items-center justify-center gap-1 ${
                canAfford
                  ? item.giftBoxExclusive
                    ? 'bg-[#EDE9FE] text-[#5B21B6]'
                    : 'bg-[#FFCF33] text-[#3D2314]'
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
      {/* 5개 서브 탭 바 (컴팩트 한눈에 보기 그리드) */}
      <div className="grid grid-cols-5 gap-1">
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
              className={`cartoon-btn py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-extrabold ${
                active ? tab.activeBg : 'bg-[#FFFDF5] text-[#5C4F73]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
              <span className="truncate leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 구매/장착 알림: 문서 흐름 완전 분리 고정 플로팅 토스트 (버튼 밀림 0px) */}
      {toast}

      {/* 1) 선물 상자 탭 */}
      {subTab === 'giftbox' && (
        <div className="space-y-3">
          <div className="cartoon-card bg-gradient-to-b from-[#FFE0EC] to-[#FFFDF5] p-5 flex flex-col items-center text-center space-y-3">
            <div className="cartoon-badge bg-[#FFCE31] px-3 py-1 text-xs font-extrabold text-[#2B2338]">
              희귀 전용 아이템 포함 · 총 {GIFT_BOX_POOL.length}종 랜덤
            </div>

            <div className="relative">
              <div className="w-32 h-32 rounded-3xl bg-gradient-to-b from-[#FFE6F0] to-[#FFFDF7] border-[3.5px] border-[#3D2314] border-b-[6px] shadow-[0_6px_14px_rgba(61,35,20,0.18)] flex items-center justify-center p-3">
                <img
                  src="/assets/items/gift_box.webp"
                  alt="랜덤 선물 상자"
                  className="w-full h-full object-contain animate-star-twinkle"
                />
              </div>
              <Sparkles className="w-6 h-6 text-[#FFCF33] fill-[#FFCF33] stroke-[#3D2314] absolute -top-2 -right-2 animate-star-twinkle" />
              <img
                src="/assets/items/star_coin.webp"
                alt="별"
                className="w-6 h-6 object-contain absolute -bottom-1 -left-2 animate-star-twinkle"
              />
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-[#2B2338]">
                랜덤 꾸미기 선물 상자
              </h2>
              <p className="text-xs font-bold text-[#6B5E80] mt-1">
                방 테마·가구 중 1종이 무작위로 나와요! (희귀 6종은 400별 직구도 가능)
                <br />
                이미 가진 아이템이 나오면{' '}
                <span className="text-[#D97706] font-extrabold">
                  {GIFT_BOX_DUPLICATE_REFUND}별 자동 환급
                </span>
                !
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenGiftBox}
              className={`cartoon-btn w-full py-3 text-base font-extrabold flex items-center justify-center gap-2 ${
                stars >= GIFT_BOX_PRICE
                  ? 'bg-[#FFCF33] text-[#3D2314]'
                  : 'bg-[#E5DFD0] text-[#8E83A3]'
              }`}
            >
              <img
                src="/assets/items/star_coin.webp"
                alt="별"
                className="w-5 h-5 object-contain"
              />
              선물 상자 열기 ({GIFT_BOX_PRICE}별)
            </button>
          </div>

          <div className="cartoon-card-sm bg-[#FFFDF5] p-3 text-xs font-bold text-[#5C4F73]">
            현재 수집률:{' '}
            <span className="font-extrabold text-[#2B2338]">
              {ownedDecorIds.length} / {DECOR_ITEMS.length}종
            </span>{' '}
            보유 중
          </div>
        </div>
      )}

      {/* 2) 먹이 탭 */}
      {subTab === 'food' && (
        <div className="space-y-2.5">
          {(['normalSnack', 'specialMeal'] as FoodType[]).map((foodType) => {
            const info = FOOD_CATALOG[foodType];
            const count = foodInventory[foodType];
            const canAfford = stars >= info.price;
            return (
              <div
                key={foodType}
                className="cartoon-card bg-[#FFFDF5] p-3.5 flex items-center justify-between gap-3"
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

      {/* 3) 방 꾸미기 탭 */}
      {subTab === 'room' && (
        <div className="space-y-2.5">
          {/* 카테고리 필터 (스크롤바 숨김) */}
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
                    active ? 'bg-[#52E082] text-[#3D2314]' : 'bg-[#FFFDF7] text-[#6B4630]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* 5대 테마 세트 모아보기 칩 (가구 3/3 & 테마 방 4/4 진행률) */}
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

      {/* 5) 새 펫 알 입양 탭 */}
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
                  className="cartoon-card-sm bg-[#FFFDF5] p-3 flex flex-col items-center text-center justify-between gap-2"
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

      {/* 6) 유료 별 충전 (준비중) 탭 */}
      {subTab === 'charge' && (
        <div className="cartoon-card bg-[#FFFDF5] p-6 flex flex-col items-center text-center space-y-3">
          <div className="w-20 h-20 rounded-3xl bg-[#FFCE31] border-[3.5px] border-[#2B2338] shadow-[0_5px_0_#2B2338] flex items-center justify-center">
            <Zap className="w-10 h-10 text-[#2B2338] stroke-[2.5]" />
          </div>
          <span className="cartoon-badge bg-[#EDE9FE] text-[#6D28D9] px-3 py-1 text-xs font-extrabold">
            준비중 (Coming Soon)
          </span>
          <h3 className="text-lg font-extrabold text-[#2B2338]">
            학습 별 충전소 준비 중이에요!
          </h3>
          <p className="text-xs font-bold text-[#6B5E80] leading-relaxed">
            추후 안전한 학부모 인증 결제와 연동될 예정입니다.
            <br />
            지금은 매일 출석 체크와 신나는 퀴즈 학습으로 별을 모아보세요!
          </p>
        </div>
      )}

      {/* 상점 방 배경 실시간 미리보기 모달 (닫으면 별·소유권·배치·저장 원상태 유지) */}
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

      {/* 랜덤 선물 상자 개봉 연출 모달 */}
      {isGiftModalOpen && (
        <Suspense fallback={null}>
          <GiftBoxModal
            isOpen
            openSeq={giftOpenSeq}
            result={giftResult}
            onRevealReady={() => {
              giftOpenLockRef.current = false;
            }}
            onClose={() => {
              giftOpenLockRef.current = false;
              setIsGiftModalOpen(false);
            }}
            onOpenAnother={handleOpenGiftBox}
          />
        </Suspense>
      )}
    </section>
  );
}
