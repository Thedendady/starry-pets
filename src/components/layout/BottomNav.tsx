import { BookOpen, Home, ShoppingBag, Swords } from 'lucide-react';
import type { ComponentType } from 'react';
import { useGameStore } from '../../store/useGameStore';
import type { MainTab } from '../../types/game';
import { playClickSound } from '../../utils/sound';

interface NavItem {
  id: MainTab;
  label: string;
  icon: ComponentType<{ className?: string }>;
  activeBg: string;
  activeText: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'room',
    label: '내 방',
    icon: Home,
    activeBg: 'bg-gradient-to-b from-[#FFE055] to-[#FFCF33]',
    activeText: 'text-[#3D2314]',
  },
  {
    id: 'study',
    label: '학습',
    icon: BookOpen,
    activeBg: 'bg-gradient-to-b from-[#72DCFF] to-[#4CC9F0]',
    activeText: 'text-[#3D2314]',
  },
  {
    id: 'adventure',
    label: '모험',
    icon: Swords,
    activeBg: 'bg-gradient-to-b from-[#FF87B2] to-[#FF6B9D]',
    activeText: 'text-[#FFFDF7]',
  },
  {
    id: 'shop',
    label: '상점',
    icon: ShoppingBag,
    activeBg: 'bg-gradient-to-b from-[#74ED9C] to-[#52E082]',
    activeText: 'text-[#3D2314]',
  },
];

/** 상용 2D 카툰 게임 하단 독(Dock) 스타일 내비게이션 */
export function BottomNav() {
  const activeTab = useGameStore((s) => s.activeTab);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  return (
    <nav
      aria-label="메인 메뉴"
      className="shrink-0 px-2.5 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] bg-gradient-to-t from-[#F7E5C4]/95 via-[#FFF6E5]/85 to-transparent z-20"
    >
      <div className="rounded-[22px] bg-[#FFFDF7] border-[2.5px] border-[#3D2314] border-b-[5px] p-1.5 shadow-[inset_0_2px_0_rgba(255,255,255,0.95),0_-4px_14px_rgba(61,35,20,0.12)]">
        <div className="grid grid-cols-4 gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-tutorial={`nav-${item.id}`}
                onClick={() => {
                  playClickSound();
                  setActiveTab(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`game-btn flex-col min-h-[48px] py-1.5 px-1 gap-0.5 rounded-2xl transition-all ${
                  isActive
                    ? `${item.activeBg} ${item.activeText} -translate-y-1.5 scale-[1.03] shadow-[inset_0_2.5px_0_rgba(255,255,255,0.75),0_6px_12px_rgba(61,35,20,0.18)]`
                    : 'bg-[#FFF9EB] text-[#7D5A44] border-[#3D2314]/65 border-b-[3px] shadow-none'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 left-1/2 -translate-x-1/2 w-5 h-1 rounded-full bg-white/85"
                  />
                )}
                <span
                  className={`w-7 h-7 rounded-xl flex items-center justify-center transition-transform ${
                    isActive ? 'bg-white/50 scale-105' : 'bg-[#FFF2D6]'
                  }`}
                >
                  <Icon className="w-4 h-4 stroke-[2.7]" />
                </span>
                <span className="font-display text-[11px] leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
