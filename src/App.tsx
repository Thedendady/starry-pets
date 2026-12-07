import { lazy, Suspense, useEffect, useState } from 'react';
import { FloatingToast } from './components/layout/FloatingToast';
import { BottomNav } from './components/layout/BottomNav';
import { TopBar } from './components/layout/TopBar';
import { RoomTab } from './components/room/RoomTab';
import { useGameStore } from './store/useGameStore';
import { initCloudSync } from './lib/cloudSync';
import { initAudioUnlock } from './utils/tts';

// 무거운 탭·모달 컴포넌트 지연 로딩으로 초기 번들 크기 최적화
const StudyTab = lazy(() =>
  import('./components/study/StudyTab').then((m) => ({ default: m.StudyTab })),
);
const AdventureTab = lazy(() =>
  import('./components/adventure/AdventureTab').then((m) => ({ default: m.AdventureTab })),
);
const ShopTab = lazy(() =>
  import('./components/shop/ShopTab').then((m) => ({ default: m.ShopTab })),
);
const ParentModal = lazy(() =>
  import('./components/parent/ParentModal').then((m) => ({ default: m.ParentModal })),
);

function TabLoadingFallback() {
  return (
    <div className="h-full w-full flex items-center justify-center p-6">
      <div className="cartoon-card-sm bg-[#FFFDF5] px-4 py-2.5 text-xs font-extrabold text-[#4A3F5C]">
        화면을 불러오고 있어요...
      </div>
    </div>
  );
}

/** Starry Pets 메인 앱 프레임 (모바일 세로 및 태블릿/PC 중앙 반응형 컨테이너) */
export function App() {
  const activeTab = useGameStore((s) => s.activeTab);
  const checkDailyAttendance = useGameStore((s) => s.checkDailyAttendance);
  const pendingAttendanceBonus = useGameStore((s) => s.pendingAttendanceBonus);
  const dismissAttendanceBonus = useGameStore((s) => s.dismissAttendanceBonus);
  const badgeToastQueue = useGameStore((s) => s.badgeToastQueue);
  const dismissNextBadgeToast = useGameStore((s) => s.dismissNextBadgeToast);

  const [isParentModalOpen, setIsParentModalOpen] = useState(false);

  // 앱 최초 진입 시 출석 보너스 체크 + 모바일 첫 터치 오디오 잠금 해제 + 클라우드 양방향 동기화
  useEffect(() => {
    checkDailyAttendance();
    initAudioUnlock();
    const stopCloudSync = initCloudSync();
    return () => {
      stopCloudSync();
    };
  }, [checkDailyAttendance]);

  // 신규 뱃지 획득 토스트 자동 닫기 (1.8초)
  const activeBadgeToast = badgeToastQueue[0] ?? null;
  useEffect(() => {
    if (!activeBadgeToast) return;
    const timer = window.setTimeout(() => {
      dismissNextBadgeToast();
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [activeBadgeToast, dismissNextBadgeToast]);

  useEffect(() => {
    if (!pendingAttendanceBonus || activeBadgeToast) return;
    const timer = window.setTimeout(dismissAttendanceBonus, 1800);
    return () => window.clearTimeout(timer);
  }, [pendingAttendanceBonus, activeBadgeToast, dismissAttendanceBonus]);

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
    <div inert={isParentModalOpen} className="h-full w-full flex items-center justify-center bg-gradient-to-b from-[#CBEBFF] via-[#E5F6FF] to-[#FFF3D1] sm:py-4 sm:px-4">
      {/* 모바일 전체 화면 / 태블릿·PC 중앙 정렬 상용 2D 카툰 앱 프레임 */}
      <div className="w-full h-full max-w-md sm:max-w-lg sm:max-h-[900px] flex flex-col bg-[#FFF9EC] sm:border-[4px] sm:border-[#3D2314] sm:rounded-[2.2rem] sm:shadow-[0_10px_0_#3D2314,0_20px_32px_rgba(61,35,20,0.22)] overflow-hidden relative">
        <TopBar onOpenParentModal={() => setIsParentModalOpen(true)} />

        {activeBadgeToast ? (
          <FloatingToast key={activeBadgeToast.badgeId} secondary color="bg-[#FEF08A]">
            {activeBadgeToast.icon} 새 뱃지 획득! {activeBadgeToast.title} · +{activeBadgeToast.rewardStars}별
          </FloatingToast>
        ) : pendingAttendanceBonus && (
          <FloatingToast secondary>출석 보너스 도착! {pendingAttendanceBonus.streak}일차 · +{pendingAttendanceBonus.amount}별</FloatingToast>
        )}

        {/* 메인 콘텐츠 영역 */}
        <main className="flex-1 min-h-0 scroll-area">
          <Suspense fallback={<TabLoadingFallback />}>{renderActiveTab()}</Suspense>
        </main>

        <BottomNav />

        {/* 학부모 설정 모달 */}
        {isParentModalOpen && (
          <Suspense fallback={null}>
            <ParentModal
              isOpen
              onClose={() => setIsParentModalOpen(false)}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}

export default App;
