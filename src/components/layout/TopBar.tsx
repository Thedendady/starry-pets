import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Lock, User, Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { playClickSound } from '../../utils/sound';

interface TopBarProps {
  onOpenParentModal: () => void;
}

/**
 * 1줄 상단 바 (어린이 가독성 개편 + 최상위 Portal 프로필 드롭다운)
 * - 상단 바 z-40으로 본문 콘텐츠(z-0 isolate)보다 항상 위 계층 유지
 * - 프로필 선택 메뉴 및 전체 화면 차단 백드롭을 document.body Portal(z-[900] / z-[910])로 렌더링
 *   (ParentModal 등 최상위 모달 z-[9999]보다는 아래 계층 유지)
 */
export function TopBar({ onOpenParentModal }: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({ top: 64, left: 12 });
  const triggerRef = useRef<HTMLButtonElement>(null);

  const stars = useGameStore((s) => s.stars);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const profiles = useGameStore((s) => s.profiles);
  const activeProfileKey = useGameStore((s) => s.activeProfileKey);
  const switchProfile = useGameStore((s) => s.switchProfile);
  const isBattleInProgress = useGameStore((s) => s.isBattleInProgress);

  const activeProfile =
    profiles.find((p) => p.id === activeProfileKey) ??
    profiles[0] ?? { id: activeProfileKey, name: activeProfileKey, createdAt: '' };

  const updateMenuPosition = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const menuWidth = Math.min(window.innerWidth - 24, 280);
    const clampedLeft = Math.max(12, Math.min(rect.left, window.innerWidth - menuWidth - 12));
    setMenuPos({
      top: Math.round(rect.bottom + 8),
      left: Math.round(clampedLeft),
    });
  };

  useEffect(() => {
    if (!menuOpen) return;
    updateMenuPosition();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="relative shrink-0 bg-gradient-to-b from-[#FFF1A8] to-[#FFD859] border-b-[3px] border-[#3D2314] px-3 py-1.5 z-40">
      <div className="flex items-center justify-between gap-2">
        {/* 좌측: 프로필 메뉴 (자녀 전환 · 소리 · 학부모 설정) */}
        <div className="relative min-w-0">
          <button
            ref={triggerRef}
            type="button"
            data-testid="profile-menu-btn"
            disabled={isBattleInProgress}
            onClick={() => {
              playClickSound();
              if (!menuOpen) updateMenuPosition();
              setMenuOpen((prev) => !prev);
            }}
            aria-label={`프로필 메뉴 열기 (현재 ${activeProfile.name})`}
            aria-expanded={menuOpen}
            className="game-hud-pill min-h-[44px] max-w-[205px] flex items-center gap-1.5 pl-1.5 pr-2.5 text-[#3D2314] cursor-pointer disabled:opacity-60"
          >
            <span className="w-7 h-7 rounded-full bg-[#EDE9FE] border-2 border-[#7C3AED] flex items-center justify-center shrink-0">
              <User className="w-4 h-4 text-[#7C3AED] stroke-[2.8]" />
            </span>
            <span className="truncate text-[17px] font-extrabold font-display">
              {activeProfile.name}
            </span>
            <ChevronDown className="w-4 h-4 stroke-[2.8] shrink-0 text-[#6B4630]" />
          </button>
        </div>

        {/* 우측: 보유 별 잔액 */}
        <div
          className="game-hud-pill min-h-[44px] flex items-center gap-1.5 px-2.5 shrink-0"
          aria-label={`보유 별 ${stars.toLocaleString()}개`}
          data-testid="star-balance"
        >
          <img
            src="/assets/items/star_coin.webp"
            alt=""
            aria-hidden="true"
            className="w-6 h-6 object-contain shrink-0"
          />
          <span className="font-num font-extrabold text-[19px] text-[#3D2314] tabular-nums">
            {stars.toLocaleString()}
          </span>
        </div>
      </div>

      {/* 프로필 선택 드롭다운 & 전체 화면 뒤 터치·드래그 차단 백드롭 (document.body Portal) */}
      {menuOpen &&
        createPortal(
          <>
            <div
              aria-hidden="true"
              data-testid="profile-menu-backdrop"
              className="fixed inset-0 z-[900] bg-[#2B180E]/20"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                playClickSound();
                setMenuOpen(false);
              }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            />
            <div
              role="menu"
              style={{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }}
              onPointerDown={(e) => e.stopPropagation()}
              className="fixed z-[910] w-[min(calc(100vw-24px),280px)] game-modal-frame p-2.5 space-y-1.5 animate-pop-in"
            >
              <div className="px-1 text-[16px] font-extrabold text-[#6B4630]">
                프로필 선택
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
                      setMenuOpen(false);
                    }}
                    className={`w-full min-h-[52px] flex items-center justify-between gap-2 px-3 rounded-2xl text-[18px] font-extrabold text-left border-2 cursor-pointer ${
                      isCurrent
                        ? 'bg-[#FFE066] border-[#3D2314] text-[#2B180E]'
                        : 'bg-[#FFF8E7] border-[#E7D8BE] text-[#3D2314]'
                    }`}
                  >
                    <span className="truncate">{prof.name}</span>
                    {isCurrent && <Check className="w-5 h-5 stroke-[3] shrink-0" />}
                  </button>
                );
              })}

              <div className="h-px bg-[#E7D8BE] my-1" />

              <button
                type="button"
                role="menuitem"
                data-testid="menu-sound-toggle"
                onClick={() => {
                  toggleSound();
                  playClickSound();
                }}
                className="w-full min-h-[52px] flex items-center gap-2.5 px-3 rounded-2xl bg-[#E0F2FE] border-2 border-[#7DD3FC] text-[18px] font-extrabold text-[#0C4A6E] cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-6 h-6 stroke-[2.6] shrink-0" />
                ) : (
                  <VolumeX className="w-6 h-6 stroke-[2.6] shrink-0" />
                )}
                <span>{soundEnabled ? '소리 켜짐' : '소리 꺼짐'}</span>
              </button>

              <button
                type="button"
                role="menuitem"
                data-testid="menu-parent-settings"
                onClick={() => {
                  playClickSound();
                  setMenuOpen(false);
                  onOpenParentModal();
                }}
                className="w-full min-h-[52px] flex items-center gap-2.5 px-3 rounded-2xl bg-[#EDE9FE] border-2 border-[#C4B5FD] text-[18px] font-extrabold text-[#4C1D95] cursor-pointer"
              >
                <Lock className="w-6 h-6 stroke-[2.6] shrink-0" />
                <span>학부모 설정</span>
              </button>
            </div>
          </>,
          document.body,
        )}
    </header>
  );
}
