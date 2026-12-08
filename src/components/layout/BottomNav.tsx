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
      className="shrink-0 bg-gradient-to-b from-[#FFF7E2] to-[#FCE4B3] border-t-[2.5px] border-[#3D2314] px-2 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] shadow-[0_-4px_12px_rgba(61,35,20,0.08)] z-20"
    >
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
              className={`cartoon-btn flex flex-col items-center justify-center py-1.5 px-1 gap-0.5 rounded-2xl transition-all ${
                isActive
                  ? `${item.activeBg} ${item.activeText} -translate-y-1 scale-[1.03]`
                  : 'bg-[#FFFDF7] text-[#7D5A44]'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-xl flex items-center justify-center transition-transform ${
                  isActive
                    ? 'bg-white/45 scale-105'
                    : 'bg-[#FFF6E3]'
                }`}
              >
                <Icon className="w-4 h-4 stroke-[2.7]" />
              </span>
              <span className="font-display text-[11px] leading-none">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
