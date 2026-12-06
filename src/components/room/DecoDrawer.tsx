import { useState } from 'react';
import { Check, Lock, ShoppingBag, Users, X } from 'lucide-react';
import { DECOR_CATEGORY_META, DECOR_ITEMS } from '../../data/decorations';
import { getPetStageLabel, useGameStore } from '../../store/useGameStore';
import type { DecorCategory } from '../../types/game';
import { playClickSound } from '../../utils/sound';
import { DecorIllustration } from './DecorIllustration';
import {
  PetIllustration,
  isAdultCapeRestricted,
  isCapeAccessory,
} from './PetIllustration';

interface DecoDrawerProps {
  mode: 'room' | 'pet';
  onClose: () => void;
}

const ROOM_CATEGORIES = DECOR_CATEGORY_META.filter((c) => c.group === 'room');

/**
 * 방 화면(4:3)을 가리지 않는 하단 서랍형 꾸미기 UI
 * - 방 꾸미기: 장난감/벽장식 다중 배치
 * - 펫 꾸미기: 상단 펫 선택 칩으로 개별 펫 액세서리 착용/해제 + 성체 망토 중복 차단 + 함께 놀 펫 설정
 */
export function DecoDrawer({ mode, onClose }: DecoDrawerProps) {
  const [selectedRoomCat, setSelectedRoomCat] = useState<DecorCategory>('toy');
  const [petSubMode, setPetSubMode] = useState<'acc' | 'friends'>('acc');
  const activeCategory: DecorCategory = mode === 'pet' ? 'accessory' : selectedRoomCat;

  const ownedDecorIds = useGameStore((s) => s.ownedDecorIds);
  const roomPlacement = useGameStore((s) => s.roomPlacement);
  const pets = useGameStore((s) => s.pets);
  const petAccessories = useGameStore((s) => s.petAccessories);
  const activeRoomPetIds = useGameStore((s) => s.activeRoomPetIds);
  const currentPet = useGameStore((s) => s.getCurrentPet());
  const toggleEquipDecorItem = useGameStore((s) => s.toggleEquipDecorItem);
  const togglePetAccessory = useGameStore((s) => s.togglePetAccessory);
  const toggleRoomPet = useGameStore((s) => s.toggleRoomPet);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  // 현재 꾸밀 대상 펫 ID (기본값: 현재 대표 펫)
  const [targetPetId, setTargetPetId] = useState<string>(currentPet.id);
  const targetPet = pets.find((p) => p.id === targetPetId) ?? currentPet;
  const targetPetAccId =
    petAccessories[targetPet.id] ?? targetPet.equippedAccessoryId ?? null;

  const ownedItemsInCategory = DECOR_ITEMS.filter(
    (item) => item.category === activeCategory && ownedDecorIds.includes(item.id),
  );

  const hatchedPets = pets.filter((p) => p.stage !== 'egg');

  const isItemEquipped = (itemId: string): boolean => {
    if (activeCategory === 'accessory') {
      return targetPetAccId === itemId;
    }
    if (activeCategory === 'theme') return roomPlacement.theme === itemId;
    if (activeCategory === 'toy') {
      return roomPlacement.toys.some((t) => t.id === itemId);
    }
    if (activeCategory === 'wall') {
      return roomPlacement.wallDecos.some((w) => w.id === itemId);
    }
    return roomPlacement[activeCategory]?.id === itemId;
  };

  return (
    <div className="cartoon-card bg-[#FFFDF7] overflow-hidden flex flex-col animate-pop-in">
      {/* 서랍 헤더 */}
      <div
        className={`flex items-center justify-between px-3 py-2 border-b-[2.5px] border-[#3D2314] ${
          mode === 'room' ? 'bg-[#4CC9F0] text-[#3D2314]' : 'bg-[#FF6B9D] text-[#FFFDF7]'
        }`}
      >
        <span className="text-xs font-extrabold">
          {mode === 'room'
            ? `방 꾸미기 (장난감 ${roomPlacement.toys.length}개 · 벽장식 ${roomPlacement.wallDecos.length}개 배치 중)`
            : '펫 꾸미기 & 함께 놀 펫 설정'}
        </span>
        <button
          type="button"
          onClick={() => {
            playClickSound();
            onClose();
          }}
          aria-label="꾸미기 서랍 닫기"
          className="cartoon-btn w-7 h-7 flex items-center justify-center bg-[#FFFDF7] text-[#3D2314]"
        >
          <X className="w-4 h-4 stroke-[3]" />
        </button>
      </div>

      {/* 방 꾸미기 카테고리 탭 OR 펫 서랍 서브 탭 */}
      {mode === 'room' ? (
        <div className="flex gap-1.5 px-2.5 pt-2 pb-1.5 overflow-x-auto border-b-2 border-[#EFE3CC]">
          {ROOM_CATEGORIES.map((cat) => {
            const active = selectedRoomCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  playClickSound();
                  setSelectedRoomCat(cat.id);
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
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-1.5 px-2.5 pt-2 pb-1.5 border-b-2 border-[#EFE3CC]">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setPetSubMode('acc');
            }}
            className={`py-1 rounded-full border-2 border-[#3D2314] text-[11px] font-extrabold cursor-pointer ${
              petSubMode === 'acc' ? 'bg-[#FFCF33] text-[#3D2314]' : 'bg-[#FFF8E7] text-[#6B4630]'
            }`}
          >
            액세서리 착용
          </button>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setPetSubMode('friends');
            }}
            className={`py-1 rounded-full border-2 border-[#3D2314] text-[11px] font-extrabold cursor-pointer flex items-center justify-center gap-1 ${
              petSubMode === 'friends'
                ? 'bg-[#52E082] text-[#3D2314]'
                : 'bg-[#FFF8E7] text-[#6B4630]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            함께 놀 펫 ({activeRoomPetIds.length}/6)
          </button>
        </div>
      )}

      {/* 펫 꾸미기 > 액세서리 착용 시: 현재 꾸밀 펫 개별 선택 칩 */}
      {mode === 'pet' && petSubMode === 'acc' && (
        <div className="px-2.5 pt-2 pb-1.5 bg-[#FFF8E7] border-b-2 border-[#EFE3CC]">
          <div className="text-[10px] font-extrabold text-[#6B4630] mb-1">
            꾸밀 펫 선택 (선택한 펫에게만 개별 착용돼요)
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {pets.map((pet) => {
              const isSelected = pet.id === targetPet.id;
              return (
                <button
                  key={pet.id}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setTargetPetId(pet.id);
                  }}
                  className={`shrink-0 px-2 py-1 rounded-full border-2 border-[#3D2314] flex items-center gap-1 text-[10px] font-extrabold cursor-pointer ${
                    isSelected
                      ? 'bg-[#FFCF33] text-[#3D2314]'
                      : 'bg-[#FFFDF7] text-[#6B4630]'
                  }`}
                >
                  <span className="w-4 h-4 inline-block shrink-0">
                    <PetIllustration
                      speciesId={pet.speciesId}
                      stage={pet.stage}
                      showShadow={false}
                    />
                  </span>
                  <span>
                    {pet.nickname} ({getPetStageLabel(pet.stage)})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 콘텐츠 영역 */}
      <div className="p-2.5">
        {mode === 'pet' && petSubMode === 'friends' ? (
          hatchedPets.length === 0 ? (
            <p className="py-5 text-center text-xs font-bold text-[#6B4630]">
              부화한 펫이 생기면 최대 6마리까지 방에서 함께 뛰어놀 수 있어요!
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto">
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
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#52E082] border-2 border-[#3D2314] flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 text-[#3D2314] stroke-[3.5]" />
                      </span>
                    )}
                    <div className="w-11 h-11">
                      <PetIllustration
                        speciesId={pet.speciesId}
                        stage={pet.stage}
                        equippedAccessoryId={
                          petAccessories[pet.id] ?? pet.equippedAccessoryId
                        }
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
          <div className="py-5 flex flex-col items-center justify-center text-center gap-2">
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
          <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto pr-0.5">
            {ownedItemsInCategory.map((item) => {
              const equipped = isItemEquipped(item.id);
              const blockedCape =
                activeCategory === 'accessory' &&
                isCapeAccessory(item.id) &&
                isAdultCapeRestricted(targetPet.speciesId, targetPet.stage);

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={blockedCape}
                  onClick={() => {
                    playClickSound();
                    if (activeCategory === 'accessory') {
                      togglePetAccessory(targetPet.id, item.id);
                    } else {
                      toggleEquipDecorItem(item.id);
                    }
                  }}
                  className={`cartoon-btn p-2 flex flex-col items-center text-center relative ${
                    blockedCape
                      ? 'bg-[#EFECE4] opacity-70 cursor-not-allowed'
                      : equipped
                        ? 'bg-[#FFF3B0]'
                        : 'bg-white'
                  }`}
                >
                  {equipped && !blockedCape && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#52E082] border-2 border-[#3D2314] flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 text-[#3D2314] stroke-[3.5]" />
                    </span>
                  )}
                  {blockedCape && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#9CA3AF] border-2 border-[#3D2314] flex items-center justify-center">
                      <Lock className="w-2.5 h-2.5 text-white stroke-[3]" />
                    </span>
                  )}
                  <div className="w-12 h-10 flex items-center justify-center">
                    <DecorIllustration item={item} className="w-full h-full" />
                  </div>
                  <span className="mt-1 text-[10px] font-extrabold text-[#3D2314] truncate w-full">
                    {item.name}
                  </span>
                  {blockedCape && (
                    <span className="mt-0.5 text-[8.5px] font-extrabold text-[#BE123C] leading-tight">
                      성체 기본 망토 착용 중
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
