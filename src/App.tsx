import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FloatingToast } from './components/layout/FloatingToast';
import { BottomNav } from './components/layout/BottomNav';
import { TopBar } from './components/layout/TopBar';
import { RoomTab } from './components/room/RoomTab';
import { useGameStore } from './store/useGameStore';
import { initAutoBackup } from './lib/cloudSync';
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
const StarterPetModal = lazy(() =>
  import('./components/tutorial/StarterPetModal').then((m) => ({
    default: m.StarterPetModal,
  })),
);
const TutorialOverlay = lazy(() =>
  import('./components/tutorial/TutorialOverlay').then((m) => ({
    default: m.TutorialOverlay,
  })),
);

function TabLoadingFallback() {
  return (
    <div className="h-full w-full flex items-center justify-center p-6">
      <div className="cartoon-card-sm bg-[#FFFDF7] px-4 py-2.5 text-xs font-extrabold text-[#6B4630]">
        화면을 불러오고 있어요...
      </div>
    </div>
  );
}

/** Starry Pets 메인 앱 프레임 (모바일 세로 및 태블릿/PC 중앙 반응형 컨테이너) */
export function App() {
  const activeTab = useGameStore((s) => s.activeTab);
  const pendingAppUpdate = useGameStore((s) => s.pendingAppUpdate);
  const isQuizInProgress = useGameStore((s) => s.isQuizInProgress);
  const isBattleInProgress = useGameStore((s) => s.isBattleInProgress);
  const applyPendingAppUpdateIfSafe = useGameStore((s) => s.applyPendingAppUpdateIfSafe);
  const starterSelected = useGameStore((s) => s.starterSelected);
  const showStarterPicker = useGameStore((s) => s.showStarterPicker);
  const tutorialActive = useGameStore((s) => s.tutorialActive);
  const tutorialToast = useGameStore((s) => s.tutorialToast);
  const dismissTutorialToast = useGameStore((s) => s.dismissTutorialToast);
  const checkDailyAttendance = useGameStore((s) => s.checkDailyAttendance);
  const pendingAttendanceBonus = useGameStore((s) => s.pendingAttendanceBonus);
  const dismissAttendanceBonus = useGameStore((s) => s.dismissAttendanceBonus);
  const badgeToastQueue = useGameStore((s) => s.badgeToastQueue);
  const dismissNextBadgeToast = useGameStore((s) => s.dismissNextBadgeToast);

  const [isParentModalOpen, setIsParentModalOpen] = useState(false);

  // 탭별 스크롤 위치 기억
  const mainRef = useRef<HTMLElement>(null);
  const scrollByTabRef = useRef<Record<string, number>>({});
  const prevTabRef = useRef(activeTab);
  useLayoutEffect(() => {
    const el = mainRef.current;
    const prevTab = prevTabRef.current;
    if (prevTab === activeTab) return;
    prevTabRef.current = activeTab;
    const saved = scrollByTabRef.current[activeTab] ?? 0;
    if (el) el.scrollTop = saved;
    const raf = window.requestAnimationFrame(() => {
      if (mainRef.current) mainRef.current.scrollTop = saved;
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeTab]);

  // 문제 풀이·전투 중에는 상단 바·하단 메뉴를 숨겨 집중 (튜토리얼 중에는 하단 메뉴 유지)
  const focusMode = isBattleInProgress || isQuizInProgress;
  const showBottomNav = !isBattleInProgress && (!isQuizInProgress || tutorialActive);

  // 앱 최초 진입 시 모바일 첫 터치 오디오 잠금 해제 + 오프라인 우선 자동 백업
  useEffect(() => {
    initAudioUnlock();
    const stopAutoBackup = initAutoBackup();
    return () => {
      stopAutoBackup();
    };
  }, []);

  // 스타팅 아기 펫 선택이 끝난 프로필에서만 일일 출석 보너스 체크
  useEffect(() => {
    if (!starterSelected) return;
    checkDailyAttendance();
  }, [starterSelected, checkDailyAttendance]);

  // 학습·전투 도중 보류된 PWA 업데이트가 있으면 '내 방' 안전 시점에 1회 자동 새로고침
  useEffect(() => {
    if (pendingAppUpdate && !isQuizInProgress && !isBattleInProgress && activeTab === 'room') {
      applyPendingAppUpdateIfSafe();
    }
  }, [
    pendingAppUpdate,
    isQuizInProgress,
    isBattleInProgress,
    activeTab,
    applyPendingAppUpdateIfSafe,
  ]);

  // 튜토리얼 완료 축하 토스트 자동 닫기 (2.6초)
  useEffect(() => {
    if (!tutorialToast) return;
    const timer = window.setTimeout(dismissTutorialToast, 2600);
    return () => window.clearTimeout(timer);
  }, [tutorialToast, dismissTutorialToast]);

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
    <div
      inert={isParentModalOpen || showStarterPicker}
      className="h-full w-full flex items-center justify-center bg-gradient-to-b from-[#BCE7FF] via-[#DCFBF0] to-[#FFF2D2] sm:py-4 sm:px-4 relative overflow-hidden"
    >
      {/* 태블릿/PC 바깥 배경의 은은한 동화 구름·별빛 장식 (모바일 미노출, 클릭 방해 없음) */}
      <div
        aria-hidden="true"
        className="hidden sm:block pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute top-[9%] left-[7%] w-36 h-12 rounded-full bg-white/55 blur-[1px] animate-cloud-drift" />
        <div
          className="absolute top-[18%] right-[8%] w-44 h-14 rounded-full bg-white/50 blur-[1px] animate-cloud-drift"
          style={{ animationDelay: '-4s' }}
        />
        <div
          className="absolute bottom-[16%] left-[10%] w-28 h-10 rounded-full bg-[#FFFDF7]/50 blur-[1px] animate-cloud-drift"
          style={{ animationDelay: '-7s' }}
        />
        <span className="absolute top-[13%] left-[22%] text-[#FFCF33]/80 text-xl animate-star-twinkle">
          ✦
        </span>
        <span
          className="absolute top-[28%] right-[19%] text-[#FF87B2]/70 text-lg animate-star-twinkle"
          style={{ animationDelay: '-1.1s' }}
        >
          ✦
        </span>
        <span
          className="absolute bottom-[24%] right-[14%] text-[#FFCF33]/75 text-2xl animate-star-twinkle"
          style={{ animationDelay: '-0.6s' }}
        >
          ✦
        </span>
      </div>

      {/* 모바일 전체 화면 / 태블릿·PC 중앙 정렬 상용 2D 카툰 앱 프레임 */}
      <div className="relative z-10 w-full h-full max-w-md sm:max-w-lg sm:max-h-[900px] flex flex-col diorama-sky-backdrop sm:border-[3.5px] sm:border-[#3D2314] sm:rounded-[2.3rem] sm:shadow-[0_10px_0_#3D2314,0_22px_38px_rgba(61,35,20,0.20)] overflow-hidden">
        {!focusMode && <TopBar onOpenParentModal={() => setIsParentModalOpen(true)} />}

        {tutorialToast ? (
          <FloatingToast key={tutorialToast} color="bg-[#DCFCE7]">
            {tutorialToast}
          </FloatingToast>
        ) : activeBadgeToast ? (
          <FloatingToast key={activeBadgeToast.badgeId} secondary color="bg-[#FEF08A]">
            {activeBadgeToast.icon} 새 뱃지 획득! {activeBadgeToast.title} · +{activeBadgeToast.rewardStars}별
          </FloatingToast>
        ) : pendingAttendanceBonus && !tutorialActive && !showStarterPicker && (
          <FloatingToast secondary>출석 보너스 도착! {pendingAttendanceBonus.streak}일차 · +{pendingAttendanceBonus.amount}별</FloatingToast>
        )}

        {/* 메인 콘텐츠 영역 (scrollport에 pb를 주지 않아 sticky bottom-0가 독 바로 위에 밀착되고, 내부 래퍼 pb-28로 학습·방·상점 하단 잘림 방지) */}
        <main
          ref={mainRef}
          onScroll={(e) => {
            scrollByTabRef.current[activeTab] = e.currentTarget.scrollTop;
          }}
          className={
            isBattleInProgress
              ? 'flex-1 min-h-0 overflow-hidden'
              : 'flex-1 min-h-0 scroll-area'
          }
        >
          <div
            className={
              isBattleInProgress
                ? 'h-full'
                : activeTab === 'adventure'
                  ? 'min-h-full kid-readable'
                  : showBottomNav
                    ? 'pb-28 kid-readable'
                    : 'pb-8 kid-readable'
            }
          >
            <Suspense fallback={<TabLoadingFallback />}>{renderActiveTab()}</Suspense>
          </div>
        </main>

        {showBottomNav && <BottomNav />}

        {/* 스타팅 아기 펫 3종 선택 모달 */}
        {showStarterPicker && (
          <Suspense fallback={null}>
            <StarterPetModal />
          </Suspense>
        )}

        {/* 4단계 스포트라이트 체험형 튜토리얼 오버레이 */}
        {tutorialActive && !showStarterPicker && (
          <Suspense fallback={null}>
            <TutorialOverlay />
          </Suspense>
        )}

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
