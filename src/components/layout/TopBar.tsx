import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Lock, User, Volume2, VolumeX } from 'lucide-react';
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
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const stars = useGameStore((s) => s.stars);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const profiles = useGameStore((s) => s.profiles);
  const activeProfileKey = useGameStore((s) => s.activeProfileKey);
  const switchProfile = useGameStore((s) => s.switchProfile);
  const isBattleInProgress = useGameStore((s) => s.isBattleInProgress);
  const currentPet = useGameStore((s) => s.getCurrentPet());
  const activeProfile =
    profiles.find((p) => p.id === activeProfileKey) ??
    profiles[0] ?? { id: activeProfileKey, name: activeProfileKey, createdAt: '' };
  const growth = getPetGrowthProgress(
    currentPet.exp,
    currentPet.level ?? 1,
    currentPet.levelExp ?? 0,
  );
  const speciesMeta = getPetSpeciesById(currentPet.speciesId);
  const petThumbUrl = getPetImageUrl(currentPet.speciesId, currentPet.stage);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [profileMenuOpen]);

  return (
    <header className="shrink-0 bg-gradient-to-b from-[#FFE055] via-[#FFCF33] to-[#F5B400] border-b-[3px] border-[#3D2314] px-2 py-1.5 shadow-[0_3px_8px_rgba(61,35,20,0.14)] z-20">
      <div className="flex items-center justify-between gap-1.5">
        {/* 좌측: 자녀 프로필 빠른 전환 버튼 + 학습 별 뱃지 */}
        <div className="flex items-center gap-1 shrink-0">
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              disabled={isBattleInProgress}
              onClick={() => {
                playClickSound();
                setProfileMenuOpen((prev) => !prev);
              }}
              aria-label={`자녀 프로필 전환 (현재 ${activeProfile.name})`}
              aria-expanded={profileMenuOpen}
              className="cartoon-btn flex items-center gap-0.5 bg-[#FFFDF7] text-[#3D2314] px-1.5 py-1 text-[11px] font-extrabold max-w-[72px] disabled:opacity-60"
            >
              <User className="w-3.5 h-3.5 text-[#7C3AED] stroke-[2.6] shrink-0" />
              <span className="truncate">{activeProfile.name}</span>
              <ChevronDown className="w-3 h-3 stroke-[2.6] shrink-0" />
            </button>

            {profileMenuOpen && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-1.5 w-40 cartoon-card bg-[#FFFDF7] p-1.5 space-y-1 z-50 shadow-xl animate-pop-in"
              >
                <div className="px-2 py-0.5 text-[10px] font-extrabold text-[#7A6F8E]">
                  아이 프로필 선택
                </div>
                {profiles.map((prof) => {
                  const isCurrent = prof.id === activeProfileKey;
                  return (
                    <button
                      key={prof.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        playClickSound();
                        switchProfile(prof.id);
                        setProfileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-extrabold text-left border-2 transition-colors ${
                        isCurrent
                          ? 'bg-[#FFCF33] border-[#3D2314] text-[#3D2314]'
                          : 'bg-[#FFF8E7] border-transparent text-[#5C4F73] hover:border-[#3D2314]/30'
                      }`}
                    >
                      <span className="truncate">{prof.name}</span>
                      {isCurrent && <Check className="w-3.5 h-3.5 stroke-[3] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div
            className="cartoon-badge flex items-center gap-1 bg-[#FFFDF7] px-1.5 py-1 shrink-0"
            aria-label={`보유 학습 별 ${stars}개`}
          >
            <img
              src="/assets/items/star_coin.png"
              alt="학습 별"
              className="w-4 h-4 object-contain animate-star-twinkle"
            />
            <span className="font-num font-bold text-xs tracking-tight text-[#3D2314] tabular-nums">
              {stars.toLocaleString()}
            </span>
          </div>
        </div>

        {/* 중앙: 펫 얼굴 썸네일 + 이름·성장 게이지 */}
        <div className="flex-1 min-w-0 bg-[#FFFDF7] border-[2.5px] border-[#3D2314] border-b-[3.5px] rounded-2xl px-2 py-0.5 flex items-center gap-1.5 shadow-[inset_0_2px_0_rgba(255,255,255,0.8)]">
          <div
            className="w-8 h-8 rounded-full border-2 border-[#3D2314] flex items-center justify-center shrink-0 overflow-hidden p-0.5"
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

        {/* 우측: 3D 광택 사운드 + 학부모 자물쇠 버튼 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              toggleSound();
              playClickSound();
            }}
            aria-label={soundEnabled ? '사운드 끄기' : '사운드 켜기'}
            className={`cartoon-btn w-9 h-9 flex items-center justify-center ${
              soundEnabled
                ? 'bg-[#4CC9F0] text-[#3D2314]'
                : 'bg-[#E7DCC8] text-[#8A7060]'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 stroke-[2.6]" />
            ) : (
              <VolumeX className="w-4 h-4 stroke-[2.6]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playClickSound();
              onOpenParentModal();
            }}
            aria-label="학부모 설정 열기"
            className="cartoon-btn w-9 h-9 flex items-center justify-center bg-[#A78BFA] text-[#FFFDF7]"
          >
            <Lock className="w-4 h-4 stroke-[2.6]" />
          </button>
        </div>
      </div>
    </header>
  );
}
