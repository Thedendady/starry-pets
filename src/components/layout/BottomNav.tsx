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
    activeBg: 'bg-gradient-to-b from-[#FFE675] to-[#FFCF33]',
    activeText: 'text-[#2B180E]',
  },
  {
    id: 'study',
    label: '학습',
    icon: BookOpen,
    activeBg: 'bg-gradient-to-b from-[#8BE3FF] to-[#56CFF5]',
    activeText: 'text-[#2B180E]',
  },
  {
    id: 'adventure',
    label: '모험',
    icon: Swords,
    activeBg: 'bg-gradient-to-b from-[#FFA3C7] to-[#FF7EB1]',
    activeText: 'text-[#2B180E]',
  },
  {
    id: 'shop',
    label: '상점',
    icon: ShoppingBag,
    activeBg: 'bg-gradient-to-b from-[#87F2AA] to-[#58DE87]',
    activeText: 'text-[#2B180E]',
  },
];

/** 상용 2D 카툰 게임 하단 독(Dock) 스타일 내비게이션 */
export function BottomNav() {
  const activeTab = useGameStore((s) => s.activeTab);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  return (
    <nav
      aria-label="메인 메뉴"
      className="shrink-0 px-2.5 pt-1 pb-[calc(0.45rem+env(safe-area-inset-bottom))] bg-gradient-to-t from-[#F7E5C4]/95 via-[#FFF6E5]/85 to-transparent z-20"
    >
      <div className="rounded-[22px] bg-[#FFFDF7] border-2 border-[#3D2314] border-b-[4.5px] p-1.5 shadow-[inset_0_2px_0_rgba(255,255,255,0.95),0_-4px_14px_rgba(61,35,20,0.10)] overflow-hidden">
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
                className={`dock-tab-btn flex-col min-h-[48px] py-1.5 px-1 gap-0.5 rounded-2xl transition-all ${
                  isActive
                    ? `dock-tab-btn-active ${item.activeBg} ${item.activeText}`
                    : 'dock-tab-btn-idle bg-[#FFF9EB] text-[#6B4630] hover:bg-[#FFF2D6]'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-xl flex items-center justify-center transition-colors ${
                    isActive
                      ? 'bg-white/65 border border-[#2B180E]/20 text-[#2B180E]'
                      : 'bg-[#FFF2D6] text-[#6B4630]'
                  }`}
                >
                  <Icon className="w-4 h-4 stroke-[2.7]" />
                </span>
                <span
                  className={`font-display text-[11.5px] leading-none whitespace-nowrap ${
                    isActive
                      ? 'font-extrabold text-[#2B180E]'
                      : 'font-bold text-[#6B4630]'
                  }`}
                >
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
