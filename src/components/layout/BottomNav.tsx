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
      className="shrink-0 bg-gradient-to-b from-[#FFF6DF] to-[#FBE5B5] border-t-[3.5px] border-[#3D2314] px-2.5 pt-2 pb-[calc(0.65rem+env(safe-area-inset-bottom))] z-20"
    >
      <div className="grid grid-cols-4 gap-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playClickSound();
                setActiveTab(item.id);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`cartoon-btn flex flex-col items-center justify-center py-2 px-1 gap-1 transition-all ${
                isActive
                  ? `${item.activeBg} ${item.activeText} -translate-y-1.5 scale-[1.03]`
                  : 'bg-[#FFFDF7] text-[#7D5A44]'
              }`}
            >
              <Icon
                className={`w-6 h-6 stroke-[2.6] ${
                  isActive ? 'scale-110 transition-transform' : ''
                }`}
              />
              <span className="font-display text-[13px] sm:text-sm leading-none">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
