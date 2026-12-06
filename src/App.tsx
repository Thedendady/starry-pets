import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BottomNav } from './components/layout/BottomNav';
import { TopBar } from './components/layout/TopBar';
import { AdventureTab } from './components/adventure/AdventureTab';
import { ParentModal } from './components/parent/ParentModal';
import { RoomTab } from './components/room/RoomTab';
import { ShopTab } from './components/shop/ShopTab';
import { StudyTab } from './components/study/StudyTab';
import { useGameStore } from './store/useGameStore';

/** Starry Pets 메인 앱 프레임 (모바일 세로 및 태블릿/PC 중앙 반응형 컨테이너) */
export function App() {
  const activeTab = useGameStore((s) => s.activeTab);
  const checkDailyAttendance = useGameStore((s) => s.checkDailyAttendance);
  const pendingAttendanceBonus = useGameStore((s) => s.pendingAttendanceBonus);
  const dismissAttendanceBonus = useGameStore((s) => s.dismissAttendanceBonus);
  const badgeToastQueue = useGameStore((s) => s.badgeToastQueue);
  const dismissNextBadgeToast = useGameStore((s) => s.dismissNextBadgeToast);

  const [isParentModalOpen, setIsParentModalOpen] = useState(false);

  // 앱 최초 진입 시 매일 첫 접속 출석 보너스(+15별) 자동 체크
  useEffect(() => {
    checkDailyAttendance();
  }, [checkDailyAttendance]);

  // 신규 뱃지 획득 토스트 자동 닫기 (3.2초)
  const activeBadgeToast = badgeToastQueue[0] ?? null;
  useEffect(() => {
    if (!activeBadgeToast) return;
    const timer = window.setTimeout(() => {
      dismissNextBadgeToast();
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [activeBadgeToast, dismissNextBadgeToast]);

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'room':
        return <RoomTab />;
      case 'study':
        return <StudyTab />;
      case 'adventure':
        return <AdventureTab />;
      case 'shop':
        return <ShopTab />;
    }
  };

  return (
    <div className="h-full w-full flex items-center justify-center bg-gradient-to-b from-[#CBEBFF] via-[#E5F6FF] to-[#FFF3D1] sm:py-4 sm:px-4">
      {/* 모바일 전체 화면 / 태블릿·PC 중앙 정렬 상용 2D 카툰 앱 프레임 */}
      <div className="w-full h-full max-w-md sm:max-w-lg sm:max-h-[900px] flex flex-col bg-[#FFF9EC] sm:border-[4px] sm:border-[#3D2314] sm:rounded-[2.2rem] sm:shadow-[0_10px_0_#3D2314,0_20px_32px_rgba(61,35,20,0.22)] overflow-hidden relative">
        <TopBar onOpenParentModal={() => setIsParentModalOpen(true)} />

        {/* 신규 뱃지 획득 축하 토스트 */}
        {activeBadgeToast && (
          <button
            type="button"
            onClick={dismissNextBadgeToast}
            className="mx-3.5 mt-2.5 cartoon-card-sm bg-gradient-to-r from-[#FEF08A] to-[#FDE047] px-3 py-2 flex items-center justify-between gap-2 shrink-0 animate-pop-in text-left cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xl leading-none shrink-0">{activeBadgeToast.icon}</span>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#3D2314] truncate">
                  🎉 새 뱃지 획득! {activeBadgeToast.title}
                </div>
                <div className="text-[11px] font-bold text-[#92400E]">
                  보너스 학습 별 +{activeBadgeToast.rewardStars}★ 지급 완료!
                </div>
              </div>
            </div>
            <X className="w-4 h-4 text-[#3D2314] shrink-0" />
          </button>
        )}

        {/* 출석 보너스 자동 지급 배너 */}
        {pendingAttendanceBonus && (
          <div className="mx-3.5 mt-3 cartoon-card-sm bg-[#FFF3B0] px-3 py-2.5 flex items-center justify-between gap-2 shrink-0 animate-pop-in">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#FFCF33] border-2 border-[#3D2314] flex items-center justify-center shrink-0 p-1">
                <img
                  src="/assets/items/star_coin.png"
                  alt="출석 별"
                  className="w-full h-full object-contain animate-star-twinkle"
                />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#3D2314] flex items-center gap-1">
                  <span>출석 보너스 도착!</span>
                  <span className="inline-flex items-center gap-0.5 text-[#D97706] font-num">
                    +{pendingAttendanceBonus.amount}별
                  </span>
                </div>
                <div className="text-[11px] font-bold text-[#6B4630] truncate">
                  {pendingAttendanceBonus.streak}일차 첫 접속 선물이 지급되었어요!
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissAttendanceBonus}
              aria-label="출석 알림 닫기"
              className="cartoon-btn w-7 h-7 flex items-center justify-center bg-[#FFFDF7] text-[#3D2314] shrink-0"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        )}

        {/* 메인 콘텐츠 영역 */}
        <main className="flex-1 min-h-0 scroll-area">{renderActiveTab()}</main>

        <BottomNav />

        {/* 학부모 설정 임시 모달 */}
        <ParentModal
          isOpen={isParentModalOpen}
          onClose={() => setIsParentModalOpen(false)}
        />
      </div>
    </div>
  );
}

export default App;
