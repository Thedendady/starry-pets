import { useEffect, useState } from 'react';
import { Check, ShoppingBag, Users, X } from 'lucide-react';
import { DECOR_CATEGORY_META, DECOR_ITEMS } from '../../data/decorations';
import {
  TUTORIAL_WELCOME_DECOR,
  useGameStore,
} from '../../store/useGameStore';
import type { DecorCategory } from '../../types/game';
import { playClickSound } from '../../utils/sound';
import { DecorIllustration } from './DecorIllustration';
import { PetIllustration } from './PetIllustration';

interface DecoDrawerProps {
  onClose: () => void;
}

const ROOM_CATEGORIES = DECOR_CATEGORY_META.filter((c) => c.group === 'room');

/**
 * 방 화면(4:3)을 가리지 않는 하단 서랍형 방 꾸미기 전용 UI
 * - 방 테마·침대·창문·러그·장난감(다중)·벽장식(다중) + 함께 놀 펫 설정
 */
export function DecoDrawer({ onClose }: DecoDrawerProps) {
  const [selectedTab, setSelectedTab] = useState<DecorCategory | 'friends'>('toy');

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
    selectedTab === 'friends'
      ? []
      : DECOR_ITEMS.filter(
          (item) => item.category === selectedTab && ownedDecorIds.includes(item.id),
        );

  const hatchedPets = pets.filter((p) => p.stage !== 'egg');

  const isItemEquipped = (itemId: string): boolean => {
    if (selectedTab === 'friends' || selectedTab === 'accessory') return false;
    if (selectedTab === 'theme') return roomPlacement.theme === itemId;
    if (selectedTab === 'toy') {
      return roomPlacement.toys.some((t) => t.id === itemId);
    }
    if (selectedTab === 'wall') {
      return roomPlacement.wallDecos.some((w) => w.id === itemId);
    }
    return roomPlacement[selectedTab]?.id === itemId;
  };

  return (
    <div className="cartoon-card bg-[#FFFDF7] overflow-hidden flex flex-col animate-pop-in">
      {/* 서랍 헤더 */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b-[2.5px] border-[#3D2314] bg-[#4CC9F0] text-[#3D2314]">
        <span className="text-xs font-extrabold truncate">
          방 꾸미기 (장난감 {roomPlacement.toys.length} · 벽장식 {roomPlacement.wallDecos.length})
        </span>
        <button
          type="button"
          onClick={() => {
            playClickSound();
            onClose();
          }}
          aria-label="방 꾸미기 닫기"
          className="cartoon-btn w-7 h-7 flex items-center justify-center bg-[#FFFDF7] text-[#3D2314] shrink-0"
        >
          <X className="w-4 h-4 stroke-[3]" />
        </button>
      </div>

      {/* 방 꾸미기 카테고리 탭 + 함께 놀 펫 */}
      <div className="flex gap-1.5 px-2.5 pt-1.5 pb-1.5 overflow-x-auto border-b-2 border-[#EFE3CC]">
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
                active ? 'bg-[#FFCF33] text-[#3D2314]' : 'bg-[#FFF8E7] text-[#6B4630]'
              }`}
            >
              {cat.label}
              {cat.id === 'toy' || cat.id === 'wall' ? ' (다중)' : ''}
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
              : 'bg-[#FFF8E7] text-[#6B4630]'
          }`}
        >
          <Users className="w-3 h-3" />
          함께 놀 펫 ({activeRoomPetIds.length}/6)
        </button>
      </div>

      {/* 콘텐츠 영역 */}
      <div className="p-2">
        {selectedTab === 'friends' ? (
          hatchedPets.length === 0 ? (
            <p className="py-4 text-center text-xs font-bold text-[#6B4630]">
              부화한 펫이 생기면 최대 6마리까지 방에서 함께 뛰어놀 수 있어요!
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2 max-h-36 overflow-y-auto">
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
                    className={`cartoon-btn p-1.5 flex flex-col items-center relative ${
                      isActive ? 'bg-[#DCFCE7]' : 'bg-white opacity-75'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#52E082] border-2 border-[#3D2314] flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 text-[#3D2314] stroke-[3.5]" />
                      </span>
                    )}
                    <div className="w-10 h-10">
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
        ) : ownedItemsInCategory.length === 0 ? (
          <div className="py-4 flex flex-col items-center justify-center text-center gap-2">
            <p className="text-xs font-bold text-[#6B4630]">
              아직 보유한 아이템이 없어요! 상점이나 선물 상자에서 모아보세요.
            </p>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setActiveTab('shop');
              }}
              className="cartoon-btn bg-[#52E082] px-3.5 py-1.5 text-xs font-extrabold text-[#3D2314] flex items-center gap-1.5"
            >
              <ShoppingBag className="w-4 h-4 stroke-[2.5]" />
              상점으로 가기
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 max-h-36 overflow-y-auto pr-0.5">
            {ownedItemsInCategory.map((item) => {
              const equipped = isItemEquipped(item.id);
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
                    if (isTutorialTarget) {
                      completeTutorialDecorPlaced();
                      onClose();
                      return;
                    }
                    toggleEquipDecorItem(item.id);
                  }}
                  className={`cartoon-btn p-1.5 flex flex-col items-center text-center relative ${
                    equipped ? 'bg-[#FFF3B0]' : 'bg-white'
                  }`}
                >
                  {equipped && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#52E082] border-2 border-[#3D2314] flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 text-[#3D2314] stroke-[3.5]" />
                    </span>
                  )}
                  <div className="w-11 h-9 flex items-center justify-center">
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
      </div>
    </div>
  );
}
