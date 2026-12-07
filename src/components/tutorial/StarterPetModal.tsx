import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Heart, Sparkles, X } from 'lucide-react';
import { getPetImageUrl, getPetSpeciesById } from '../../data/pets';
import {
  STARTER_PET_SPECIES_IDS,
  useGameStore,
} from '../../store/useGameStore';
import type { PetSpeciesId } from '../../types/game';
import { playClickSound, playEvolutionFanfare } from '../../utils/sound';

const STARTER_TAGLINES: Record<string, string> = {
  corgi: '활발하고 씩씩한 강아지!',
  cat: '사뿐사뿐 애교쟁이 고양이!',
  triceratops: '세 개의 뿔이 튼튼한 아기 공룡!',
  tyranno: '멋쟁이 꼬마 불꽃 공룡!',
};

/** 최초 진입 또는 초기화 직후 표시되는 스타팅 아기 펫 3종 선택 모달 */
export function StarterPetModal() {
  const showStarterPicker = useGameStore((s) => s.showStarterPicker);
  const tutorialReplayMode = useGameStore((s) => s.tutorialReplayMode);
  const selectStarterPet = useGameStore((s) => s.selectStarterPet);
  const skipTutorial = useGameStore((s) => s.skipTutorial);

  const [selectedId, setSelectedId] = useState<PetSpeciesId>(
    STARTER_PET_SPECIES_IDS[0],
  );

  if (!showStarterPicker) return null;

  const starterMetas = STARTER_PET_SPECIES_IDS.map((id) => getPetSpeciesById(id));
  const activeMeta = getPetSpeciesById(selectedId);

  const handleConfirm = () => {
    playEvolutionFanfare();
    selectStarterPet(selectedId);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9900] flex items-center justify-center bg-[#231838]/75 backdrop-blur-[2px] p-3.5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="starter-pet-title"
    >
      <div className="cartoon-card w-full max-w-md max-h-[92dvh] flex flex-col bg-[#FFFDF5] overflow-hidden animate-pop-in">
        {/* 상단 헤더 */}
        <div className="relative bg-gradient-to-b from-[#FFE055] to-[#FFCF33] border-b-[3px] border-[#3D2314] px-4 py-3.5 text-center shrink-0">
          {tutorialReplayMode && (
            <button
              type="button"
              onClick={() => {
                playClickSound();
                skipTutorial();
              }}
              aria-label="체험 닫기"
              className="cartoon-btn absolute top-2.5 right-2.5 w-8 h-8 flex items-center justify-center bg-[#FFFDF5] text-[#2B2338]"
            >
              <X className="w-4 h-4 stroke-[3]" />
            </button>
          )}
          <div className="inline-flex items-center gap-1 cartoon-badge bg-[#FFFDF5] px-3 py-0.5 text-[11px] font-extrabold text-[#7C3AED] mb-1">
            <Sparkles className="w-3.5 h-3.5 text-[#FF924C]" />
            <span>
              {tutorialReplayMode
                ? '튜토리얼 다시 보기 (기존 데이터 유지)'
                : '무료 입양 · 아기 펫 바로 시작!'}
            </span>
          </div>
          <h2
            id="starter-pet-title"
            className="font-display text-xl sm:text-2xl font-extrabold text-[#3D2314] tracking-tight"
          >
            함께할 아기 펫을 골라줘!
          </h2>
        </div>

        {/* 3종 아기 펫 카드 */}
        <div className="p-3.5 sm:p-4 space-y-3 overflow-y-auto flex-1 min-h-0">
          <div className="grid grid-cols-3 gap-2">
            {starterMetas.map((pet) => {
              const isSelected = pet.id === selectedId;
              const imgUrl = getPetImageUrl(pet.id, 'baby');
              return (
                <button
                  key={pet.id}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setSelectedId(pet.id);
                  }}
                  aria-pressed={isSelected}
                  className={`relative rounded-2xl border-[3px] p-2 flex flex-col items-center text-center transition-all ${
                    isSelected
                      ? 'border-[#3D2314] bg-[#FFF8DB] shadow-[0_5px_0_#3D2314] -translate-y-1 ring-4 ring-[#FFCF33]/70'
                      : 'border-[#3D2314]/70 bg-white shadow-[0_3px_0_#3D2314] opacity-90 hover:opacity-100'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#4ADE80] border-2 border-[#3D2314] flex items-center justify-center shadow-sm">
                      <Check className="w-3.5 h-3.5 text-[#3D2314] stroke-[3.5]" />
                    </span>
                  )}

                  <div
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-2 border-[#3D2314] flex items-center justify-center p-1.5 overflow-hidden"
                    style={{ backgroundColor: pet.accentColor }}
                  >
                    <img
                      src={imgUrl}
                      alt={`${pet.name} 아기`}
                      className={`w-full h-full object-contain transition-transform duration-200 ${
                        isSelected ? 'scale-110' : ''
                      }`}
                    />
                  </div>

                  <div className="mt-2 font-display text-sm sm:text-base font-extrabold text-[#3D2314] leading-tight">
                    {pet.defaultNickname}
                  </div>
                  <div className="text-[10px] font-bold text-[#6B5E80] mt-0.5">
                    {pet.name}
                  </div>
                </button>
              );
            })}
          </div>

          {/* 선택된 펫 한눈에 소개 카드 */}
          <div className="cartoon-card-sm bg-[#FFF8E7] px-3.5 py-2.5 flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-2xl border-2 border-[#3D2314] flex items-center justify-center p-1 shrink-0"
              style={{ backgroundColor: activeMeta.accentColor }}
            >
              <img
                src={getPetImageUrl(activeMeta.id, 'baby')}
                alt={activeMeta.name}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-extrabold text-[#3D2314]">
                  아기 {activeMeta.defaultNickname}
                </span>
                <span className="cartoon-badge bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-extrabold text-[#15803D]">
                  스킬: {activeMeta.skillName}
                </span>
              </div>
              <p className="text-xs font-bold text-[#5C4F73] mt-0.5">
                {STARTER_TAGLINES[activeMeta.id] ?? activeMeta.speechLines[0]}
              </p>
            </div>
          </div>

          {/* 선택 확정 버튼 */}
          <button
            type="button"
            onClick={handleConfirm}
            className="cartoon-btn w-full bg-gradient-to-b from-[#6EE7B7] to-[#4ADE80] text-[#2B2338] py-3.5 text-base font-extrabold flex items-center justify-center gap-2"
          >
            <Heart className="w-5 h-5 fill-[#FF6B9D] text-[#3D2314] stroke-[2.5]" />
            <span>{activeMeta.defaultNickname} 데려오기!</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
