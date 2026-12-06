import { Lock, Volume2, VolumeX } from 'lucide-react';
import { getPetImageUrl, getPetSpeciesById } from '../../data/pets';
import {
  getPetGrowthProgress,
  useGameStore,
} from '../../store/useGameStore';
import { playClickSound } from '../../utils/sound';

interface TopBarProps {
  onOpenParentModal: () => void;
}

/** 상용 2D 카툰 게임 스타일 상단 HUD 바 */
export function TopBar({ onOpenParentModal }: TopBarProps) {
  const stars = useGameStore((s) => s.stars);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const currentPet = useGameStore((s) => s.getCurrentPet());
  const growth = getPetGrowthProgress(
    currentPet.exp,
    currentPet.level ?? 1,
    currentPet.levelExp ?? 0,
  );
  const speciesMeta = getPetSpeciesById(currentPet.speciesId);
  const petThumbUrl = getPetImageUrl(currentPet.speciesId, currentPet.stage);

  return (
    <header className="shrink-0 bg-gradient-to-b from-[#FFE055] via-[#FFCF33] to-[#F5B400] border-b-[3.5px] border-[#3D2314] px-2.5 py-2 shadow-[0_4px_10px_rgba(61,35,20,0.16)] z-20">
      <div className="flex items-center justify-between gap-2">
        {/* 좌측: 반짝이는 학습 별 뱃지 (실제 star_coin.png) */}
        <div
          className="cartoon-badge flex items-center gap-1.5 bg-[#FFFDF7] px-2.5 py-1.5 shrink-0"
          aria-label={`보유 학습 별 ${stars}개`}
        >
          <img
            src="/assets/items/star_coin.png"
            alt="학습 별"
            className="w-6 h-6 object-contain animate-star-twinkle"
          />
          <span className="font-num font-bold text-sm sm:text-base tracking-tight text-[#3D2314] tabular-nums">
            {stars.toLocaleString()}
          </span>
        </div>

        {/* 중앙: 펫 얼굴 썸네일 + 이름·성장 게이지 */}
        <div className="flex-1 min-w-0 bg-[#FFFDF7] border-[2.5px] border-[#3D2314] border-b-[4px] rounded-2xl px-2 py-1 flex items-center gap-2 shadow-[inset_0_2px_0_rgba(255,255,255,0.8)]">
          {/* 펫 얼굴 썸네일 원형 프레임 (실제 알/기본/성체 PNG 통일) */}
          <div
            className="w-9 h-9 rounded-full border-2 border-[#3D2314] flex items-center justify-center shrink-0 overflow-hidden p-0.5"
            style={{ backgroundColor: speciesMeta.accentColor }}
          >
            <img
              src={petThumbUrl}
              alt={currentPet.nickname}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1 text-xs font-extrabold text-[#3D2314]">
              <span className="truncate font-display text-[13px]">
                {currentPet.nickname}{' '}
                <span className="text-[#E04F82]">({growth.stageLabel})</span>
              </span>
              <span className="shrink-0 font-num text-[11px] text-[#6B4630] tabular-nums">
                {growth.isMax
                  ? 'MAX'
                  : `${growth.currentInStage}/${growth.nextThreshold}`}
              </span>
            </div>
            <div className="mt-1 h-2.5 w-full bg-[#EFE3CC] border-2 border-[#3D2314] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#52E082] to-[#22C55E] transition-all duration-300 rounded-full"
                style={{ width: `${Math.max(growth.percent, 7)}%` }}
              />
            </div>
          </div>
        </div>

        {/* 우측: 3D 광택 사운드 & 학부모 자물쇠 버튼 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              toggleSound();
              playClickSound();
            }}
            aria-label={soundEnabled ? '사운드 끄기' : '사운드 켜기'}
            className={`cartoon-btn w-10 h-10 flex items-center justify-center ${
              soundEnabled
                ? 'bg-[#4CC9F0] text-[#3D2314]'
                : 'bg-[#E7DCC8] text-[#8A7060]'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-5 h-5 stroke-[2.6]" />
            ) : (
              <VolumeX className="w-5 h-5 stroke-[2.6]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playClickSound();
              onOpenParentModal();
            }}
            aria-label="학부모 설정 열기"
            className="cartoon-btn w-10 h-10 flex items-center justify-center bg-[#A78BFA] text-[#FFFDF7]"
          >
            <Lock className="w-5 h-5 stroke-[2.6]" />
          </button>
        </div>
      </div>
    </header>
  );
}
