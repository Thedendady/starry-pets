import { useEffect, useState } from 'react';
import { Check, Eye, ShoppingBag, Sparkles, Users, X } from 'lucide-react';
import {
  DECOR_CATEGORY_META,
  DECOR_ITEMS,
  DECOR_THEME_SETS,
  getThemeSetProgress,
} from '../../data/decorations';
import {
  TUTORIAL_WELCOME_DECOR,
  useGameStore,
} from '../../store/useGameStore';
import type { DecorCategory, DecorItem } from '../../types/game';
import { playClickSound } from '../../utils/sound';
import { DecorIllustration } from './DecorIllustration';
import { PetIllustration } from './PetIllustration';

interface DecoDrawerProps {
  onClose: () => void;
  previewItem?: DecorItem | null;
  onPreviewItem?: (item: DecorItem | null) => void;
}

const ROOM_CATEGORIES = DECOR_CATEGORY_META.filter((c) => c.group === 'room');

const CATEGORY_EMOJI: Record<DecorCategory, string> = {
  theme: '🏡',
  bed: '🛏️',
  window: '🪟',
  rug: '🧶',
  toy: '🧸',
  wall: '🖼️',
  accessory: '🎀',
};

/**
 * 방 화면(4:3)을 가리지 않는 하단 서랍형 방 꾸미기 전용 UI (V6)
 * - 카테고리 이미지 아이콘 + 5대 테마 세트 모아보기 + 미보유 가구 방 미리보기 지원
 */
export function DecoDrawer({
  onClose,
  previewItem = null,
  onPreviewItem,
}: DecoDrawerProps) {
  const [selectedTab, setSelectedTab] = useState<DecorCategory | 'sets' | 'friends'>('toy');
  const [selectedSetName, setSelectedSetName] = useState<string>(DECOR_THEME_SETS[0].name);

  const ownedDecorIds = useGameStore((s) => s.ownedDecorIds);
  const roomPlacement = useGameStore((s) => s.roomPlacement);
  const pets = useGameStore((s) => s.pets);
  const activeRoomPetIds = useGameStore((s) => s.activeRoomPetIds);
  const toggleEquipDecorItem = useGameStore((s) => s.toggleEquipDecorItem);
  const toggleRoomPet = useGameStore((s) => s.toggleRoomPet);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const tutorialActive = useGameStore((s) => s.tutorialActive);
  const tutorialStep = useGameStore((s) => s.tutorialStep);
  const completeTutorialDecorPlaced = useGameStore(
    (s) => s.completeTutorialDecorPlaced,
  );

  // Step 4(방 꾸미기 배치) 진입 시 환영 선물 기본 방 아이템의 카테고리로 자동 전환
  useEffect(() => {
    if (tutorialActive && tutorialStep === 4) {
      setSelectedTab(TUTORIAL_WELCOME_DECOR.category);
    }
  }, [tutorialActive, tutorialStep]);

  const ownedItemsInCategory =
    selectedTab === 'friends' || selectedTab === 'sets'
      ? []
      : DECOR_ITEMS.filter(
          (item) => item.category === selectedTab && ownedDecorIds.includes(item.id),
        );

  const itemsInSelectedSet =
    selectedTab === 'sets'
      ? DECOR_ITEMS.filter((item) => item.setName === selectedSetName)
      : [];

  const hatchedPets = pets.filter((p) => p.stage !== 'egg');

  const isItemEquipped = (item: DecorItem): boolean => {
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

  return (
    <div className="cartoon-card bg-[#FFFDF7] overflow-hidden flex flex-col animate-pop-in">
      {/* 서랍 헤더 */}
      <div className="flex items-center justify-between px-3 py-2 border-b-2 border-[#3D2314] bg-gradient-to-r from-[#72DCFF] via-[#57CEF5] to-[#6EE7B7] text-[#3D2314]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-3.5 h-3.5 stroke-[2.6] shrink-0" />
          <span className="text-xs font-extrabold truncate font-display">
            우리 방 꾸미기 · 소품 {roomPlacement.toys.length} · 벽장식 {roomPlacement.wallDecos.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            playClickSound();
            onPreviewItem?.(null);
            onClose();
          }}
          aria-label="방 꾸미기 닫기"
          className="cartoon-btn w-7 h-7 flex items-center justify-center bg-[#FFFDF7] text-[#3D2314] shrink-0"
        >
          <X className="w-4 h-4 stroke-[3]" />
        </button>
      </div>

      {/* 카테고리 탭 + 테마 세트 + 함께 놀 펫 (스크롤바 숨김) */}
      <div className="flex gap-1.5 px-2.5 pt-2 pb-1.5 overflow-x-auto hide-scrollbar border-b border-[#EFE3CC] bg-[#FFF9EB]">
        <button
          type="button"
          onClick={() => {
            playClickSound();
            setSelectedTab('sets');
          }}
          className={`shrink-0 px-2.5 py-1 rounded-full border-2 border-[#3D2314] text-[11px] font-extrabold cursor-pointer flex items-center gap-1 transition-colors ${
            selectedTab === 'sets'
              ? 'bg-[#FF87B2] text-[#FFFDF7]'
              : 'bg-[#FFFDF7] text-[#6B4630]'
          }`}
        >
          <Sparkles className="w-3 h-3" />
          테마 세트
        </button>

        {ROOM_CATEGORIES.map((cat) => {
          const active = selectedTab === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                playClickSound();
                setSelectedTab(cat.id);
              }}
              className={`shrink-0 px-2.5 py-1 rounded-full border-2 border-[#3D2314] text-[11px] font-extrabold transition-colors cursor-pointer ${
                active ? 'bg-[#FFE066] text-[#3D2314]' : 'bg-[#FFFDF7] text-[#6B4630]'
              }`}
            >
              {CATEGORY_EMOJI[cat.id]} {cat.label}
              {cat.id === 'toy' || cat.id === 'wall' ? '+' : ''}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            playClickSound();
            setSelectedTab('friends');
          }}
          className={`shrink-0 px-2.5 py-1 rounded-full border-2 border-[#3D2314] text-[11px] font-extrabold cursor-pointer flex items-center gap-1 ${
            selectedTab === 'friends'
              ? 'bg-[#52E082] text-[#3D2314]'
              : 'bg-[#FFFDF7] text-[#6B4630]'
          }`}
        >
          <Users className="w-3 h-3" />
          펫 ({activeRoomPetIds.length}/6)
        </button>
      </div>

      {/* 테마 세트 선택 하위 칩 (가구 3/3 vs 테마 방 4/4 구분 표기) */}
      {selectedTab === 'sets' && (
        <div className="flex gap-1.5 px-2.5 py-1.5 overflow-x-auto hide-scrollbar bg-[#FFFDF7] border-b border-[#EFE3CC]">
          {DECOR_THEME_SETS.map((setMeta) => {
            const prog = getThemeSetProgress(setMeta.name, ownedDecorIds);
            const ownedCnt = prog?.totalOwned ?? 0;
            const totalCnt = prog?.totalCount ?? 4;
            const active = selectedSetName === setMeta.name;
            return (
              <button
                key={setMeta.name}
                type="button"
                onClick={() => {
                  playClickSound();
                  setSelectedSetName(setMeta.name);
                }}
                className={`shrink-0 px-2.5 py-0.5 rounded-full border-[1.5px] border-[#3D2314] text-[10px] font-extrabold cursor-pointer transition-all ${
                  active ? 'scale-[1.03] shadow-sm' : 'opacity-75'
                }`}
                style={{
                  backgroundColor: active ? setMeta.accentBg : '#FFF8E7',
                  color: active ? setMeta.accentText : '#6B4630',
                }}
              >
                {setMeta.shortLabel} ({ownedCnt}/{totalCnt})
              </button>
            );
          })}
        </div>
      )}

      {/* 콘텐츠 영역 */}
      <div className="p-2.5 space-y-2">
        {selectedTab === 'friends' ? (
          hatchedPets.length === 0 ? (
            <p className="py-5 text-center text-xs font-bold text-[#6B4630]">
              부화한 펫이 생기면 최대 6마리까지 방에서 함께 뛰어놀 수 있어요!
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto">
              {hatchedPets.map((pet) => {
                const isActive = activeRoomPetIds.includes(pet.id);
                return (
                  <button
                    key={pet.id}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      toggleRoomPet(pet.id);
                    }}
                    className={`cartoon-btn p-2 flex flex-col items-center relative ${
                      isActive ? 'bg-[#DCFCE7]' : 'bg-white opacity-75'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#52E082] border-[1.5px] border-[#3D2314] flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 text-[#3D2314] stroke-[3.5]" />
                      </span>
                    )}
                    <div className="w-11 h-11">
                      <PetIllustration
                        speciesId={pet.speciesId}
                        stage={pet.stage}
                        showShadow={false}
                      />
                    </div>
                    <span className="text-[10px] font-extrabold text-[#3D2314] mt-0.5 truncate w-full text-center">
                      {pet.nickname}
                    </span>
                  </button>
                );
              })}
            </div>
          )
        ) : selectedTab === 'sets' ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-0.5">
            {itemsInSelectedSet.map((item) => {
              const owned = ownedDecorIds.includes(item.id);
              const equipped = owned && isItemEquipped(item);
              const isPreviewing = previewItem?.id === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    if (owned) {
                      onPreviewItem?.(null);
                      toggleEquipDecorItem(item.id);
                    } else {
                      onPreviewItem?.(isPreviewing ? null : item);
                    }
                  }}
                  className={`cartoon-btn p-2 flex flex-col items-center text-center relative ${
                    equipped
                      ? 'bg-[#FFF3B0]'
                      : isPreviewing
                        ? 'bg-[#FFE8CC] ring-2 ring-[#F59E0B]'
                        : owned
                          ? 'bg-[#FFFDF7]'
                          : 'bg-[#FAF5EB]'
                  }`}
                >
                  {equipped ? (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#52E082] border-[1.5px] border-[#3D2314] flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 text-[#3D2314] stroke-[3.5]" />
                    </span>
                  ) : !owned ? (
                    <span className="absolute top-1 right-1 bg-[#FFFDF7] border border-[#3D2314] rounded-full px-1 py-0.2 text-[8px] font-extrabold text-[#B45309] flex items-center gap-0.5">
                      <Eye className="w-2.5 h-2.5" />
                      {isPreviewing ? '보는중' : `${item.price}★`}
                    </span>
                  ) : null}

                  <div className={`w-12 h-10 flex items-center justify-center overflow-hidden rounded-lg ${!owned ? 'opacity-85' : ''}`}>
                    <DecorIllustration item={item} className="w-full h-full" />
                  </div>
                  <span className="mt-1 text-[10px] font-extrabold text-[#3D2314] truncate w-full">
                    {item.category === 'theme' ? '전용 배경' : item.name}
                  </span>
                  <span className="text-[9px] font-bold text-[#7D5A44]">
                    {owned ? (equipped ? '사용 중' : '보유 중') : '눌러서 미리보기'}
                  </span>
                </button>
              );
            })}
          </div>
        ) : ownedItemsInCategory.length === 0 ? (
          <div className="py-5 flex flex-col items-center justify-center text-center gap-2">
            <p className="text-xs font-bold text-[#6B4630]">
              아직 보유한 아이템이 없어요! 상점에서 귀여운 가구를 모아보세요.
            </p>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                onPreviewItem?.(null);
                setActiveTab('shop');
              }}
              className="cartoon-btn bg-[#52E082] px-3.5 py-1.5 text-xs font-extrabold text-[#3D2314] flex items-center gap-1.5"
            >
              <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
              상점으로 가기
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-0.5">
            {ownedItemsInCategory.map((item) => {
              const equipped = isItemEquipped(item);
              const isTutorialTarget =
                tutorialActive &&
                tutorialStep === 4 &&
                item.id === TUTORIAL_WELCOME_DECOR.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tutorial={isTutorialTarget ? 'deco-welcome-item' : undefined}
                  onClick={() => {
                    playClickSound();
                    onPreviewItem?.(null);
                    if (isTutorialTarget) {
                      completeTutorialDecorPlaced();
                      onClose();
                      return;
                    }
                    toggleEquipDecorItem(item.id);
                  }}
                  className={`cartoon-btn p-2 flex flex-col items-center text-center relative ${
                    equipped ? 'bg-[#FFF3B0]' : 'bg-[#FFFDF7]'
                  }`}
                >
                  {equipped && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#52E082] border-[1.5px] border-[#3D2314] flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 text-[#3D2314] stroke-[3.5]" />
                    </span>
                  )}
                  <div className="w-12 h-10 flex items-center justify-center">
                    <DecorIllustration item={item} className="w-full h-full" />
                  </div>
                  <span className="mt-1 text-[10px] font-extrabold text-[#3D2314] truncate w-full">
                    {item.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* 구매 전 미리보기 안내 바 */}
        {previewItem && (
          <div className="cartoon-card-sm bg-[#FFF3D6] px-2.5 py-1.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold text-[#3D2314] truncate">
                👀 [{previewItem.name}] 방 미리보기 중 ({previewItem.price}★)
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  onPreviewItem?.(null);
                  setActiveTab('shop');
                }}
                className="cartoon-btn bg-[#FFE066] text-[#3D2314] px-2 py-0.5 text-[10px] font-extrabold"
              >
                상점 가기
              </button>
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  onPreviewItem?.(null);
                }}
                className="cartoon-btn bg-[#FFFDF7] text-[#6B4630] px-1.5 py-0.5 text-[10px] font-extrabold"
              >
                닫기
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
