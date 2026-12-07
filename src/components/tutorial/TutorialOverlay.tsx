import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles } from 'lucide-react';
import {
  FOOD_CATALOG,
  TUTORIAL_COMPLETION_BONUS_STARS,
  useGameStore,
} from '../../store/useGameStore';
import { playClickSound, playEvolutionFanfare } from '../../utils/sound';

interface SpotlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface GuideConfig {
  stepNumber: 1 | 2 | 3 | 4;
  selectors: string[];
  line1: string;
  line2: string;
  /** 퀴즈 풀이 중처럼 전체 화면 터치가 필요한 경우 어두운 차단막 없이 상단 가이드 배너만 표시 */
  nonBlocking?: boolean;
  /** Step 4 완료 버튼 표시 여부 */
  showFinishButton?: boolean;
  /** 리플레이 모드에서 먹이/별이 없어 Step 3 진행 불가 시 보조 건너뛰기 허용 */
  showSkipStepButton?: boolean;
}

function measureRect(selector: string, pad = 6): SpotlightRect | null {
  if (typeof document === 'undefined') return null;
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  return {
    left: Math.max(4, r.left - pad),
    top: Math.max(4, r.top - pad),
    width: r.width + pad * 2,
    height: r.height + pad * 2,
  };
}

/**
 * 6~7세 어린이를 위한 4단계 스포트라이트 체험형 튜토리얼 오버레이
 * - 어두운 반투명 배경 위 대상 버튼만 밝게 강조(Spotlight)
 * - 움직이는 손가락 포인터 + 큰 글씨 2줄 말풍선 + 우측 상단 '건너뛰기'
 */
export function TutorialOverlay() {
  const tutorialActive = useGameStore((s) => s.tutorialActive);
  const showStarterPicker = useGameStore((s) => s.showStarterPicker);
  const tutorialStep = useGameStore((s) => s.tutorialStep);
  const tutorialQuizAnswered = useGameStore((s) => s.tutorialQuizAnswered);
  const tutorialReplayMode = useGameStore((s) => s.tutorialReplayMode);
  const tutorialRewardClaimed = useGameStore((s) => s.tutorialRewardClaimed);
  const activeTab = useGameStore((s) => s.activeTab);
  const stars = useGameStore((s) => s.stars);
  const foodInventory = useGameStore((s) => s.foodInventory);
  const completeTutorial = useGameStore((s) => s.completeTutorial);
  const skipTutorial = useGameStore((s) => s.skipTutorial);

  const [rects, setRects] = useState<SpotlightRect[]>([]);
  const [domTick, setDomTick] = useState(0);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));

  const isVisible = tutorialActive && !showStarterPicker;

  // 현재 탭·DOM 상태(학습 시작 전/중, 상점 먹이 탭 열림 여부 등)에 따라 단계별 정확한 강조 대상 결정
  const computeGuide = (): GuideConfig => {
    const hasAnyFood =
      foodInventory.normalSnack > 0 || foodInventory.specialMeal > 0;

    if (tutorialStep === 1) {
      if (activeTab !== 'room') {
        return {
          stepNumber: 1,
          selectors: ['[data-tutorial="nav-room"]'],
          line1: '먼저 내 방으로 가보자!',
          line2: '귀여운 아기 펫이 기다려!',
        };
      }
      return {
        stepNumber: 1,
        selectors: ['[data-tutorial="room-pet"]'],
        line1: '아기 펫을 톡! 눌러봐!',
        line2: '반가워서 하트가 뿅 나와!',
      };
    }

    if (tutorialStep === 2) {
      if (tutorialQuizAnswered) {
        return {
          stepNumber: 2,
          selectors: ['[data-tutorial="nav-room"]'],
          line1: '우와, 1문제 정답 최고야!',
          line2: '이제 내 방으로 돌아가자!',
        };
      }
      if (activeTab !== 'study') {
        return {
          stepNumber: 2,
          selectors: ['[data-tutorial="nav-study"]'],
          line1: '아래 학습 버튼을 눌러봐!',
          line2: '퀴즈를 풀면 별을 모을 수 있어!',
        };
      }
      const hasStartBtn =
        typeof document !== 'undefined' &&
        Boolean(document.querySelector('[data-tutorial="study-start-btn"]'));
      if (hasStartBtn) {
        return {
          stepNumber: 2,
          selectors: ['[data-tutorial="study-start-btn"]'],
          line1: '시작 버튼을 눌러봐!',
          line2: '퀴즈 1문제만 맞혀보자!',
        };
      }
      // 퀴즈 풀이 중에는 선택지·키패드를 가리지 않도록 비차단 상단 배너 안내
      return {
        stepNumber: 2,
        selectors: [],
        line1: '퀴즈 1문제를 맞혀봐!',
        line2: '정답을 고르면 다음으로 넘어가!',
        nonBlocking: true,
      };
    }

    if (tutorialStep === 3) {
      const canBuySnack = stars >= FOOD_CATALOG.normalSnack.price;
      if (hasAnyFood) {
        if (activeTab !== 'room') {
          return {
            stepNumber: 3,
            selectors: ['[data-tutorial="nav-room"]'],
            line1: '간식을 샀어! 정말 잘했어!',
            line2: '내 방으로 가서 먹여주자!',
          };
        }
        const feedSelector =
          foodInventory.normalSnack > 0
            ? '[data-tutorial="room-feed-snack"]'
            : '[data-tutorial="room-feed-meal"]';
        return {
          stepNumber: 3,
          selectors: [feedSelector],
          line1: '간식 버튼을 톡 눌러봐!',
          line2: '아기 펫이 맛있게 먹고 자라!',
        };
      }

      if (activeTab !== 'shop') {
        return {
          stepNumber: 3,
          selectors: ['[data-tutorial="nav-shop"]'],
          line1: '이제 상점으로 가볼까?',
          line2: '아기 펫 간식을 사러 가자!',
          showSkipStepButton: tutorialReplayMode && !canBuySnack,
        };
      }

      const hasBuySnackBtn =
        typeof document !== 'undefined' &&
        Boolean(document.querySelector('[data-tutorial="shop-buy-snack"]'));
      if (!hasBuySnackBtn) {
        return {
          stepNumber: 3,
          selectors: ['[data-tutorial="shop-tab-food"]'],
          line1: '먹이 탭을 눌러봐!',
          line2: '맛있는 간식이 여기에 있어!',
          showSkipStepButton: tutorialReplayMode && !canBuySnack,
        };
      }

      return {
        stepNumber: 3,
        selectors: ['[data-tutorial="shop-buy-snack"]'],
        line1: '일반 간식을 눌러서 사자!',
        line2: '아기 펫에게 줄 간식이야!',
        showSkipStepButton: tutorialReplayMode && !canBuySnack,
      };
    }

    // Step 4: 모험 탭과 방 꾸미기 버튼 위치 동시 안내 + 시작하기 버튼
    return {
      stepNumber: 4,
      selectors: [
        '[data-tutorial="room-deco-btn"]',
        '[data-tutorial="nav-adventure"]',
      ],
      line1: '방도 꾸미고 모험도 떠나봐!',
      line2: '이제 스타리 펫츠를 시작할까?',
      showFinishButton: true,
    };
  };

  const guide = computeGuide();
  const selectorKey = guide.selectors.join('|');

  // 대상 요소 위치 실시간 추적 (펫 이동, 탭 전환, 리사이즈, lazy 로딩 완료 대응)
  useEffect(() => {
    if (!isVisible) return;

    const update = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      const measured = guide.selectors
        .map((sel) => measureRect(sel, sel.includes('room-pet') ? 10 : 6))
        .filter((r): r is SpotlightRect => r !== null);
      setRects(measured);
      setDomTick((t) => (t + 1) % 10000);
    };

    update();
    const interval = window.setInterval(update, 120);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVisible, selectorKey, activeTab, tutorialStep, tutorialQuizAnswered, foodInventory.normalSnack, foodInventory.specialMeal]);

  // domTick은 lazy 로드 후 DOM 변경을 computeGuide가 즉시 재평가하도록 유도
  void domTick;

  if (!isVisible) return null;

  const primaryRect = rects[0] ?? null;
  const showBonusLabel = !tutorialRewardClaimed && !tutorialReplayMode;

  // 말풍선 Y 위치 자동 결정 (대상 요소가 화면 하단이면 위쪽, 상단이면 아래쪽에 배치해 가림 방지)
  const computeBubbleStyle = (): React.CSSProperties => {
    if (guide.showFinishButton) {
      return {
        top: '50%',
        transform: 'translate(-50%, -50%)',
      };
    }
    if (!primaryRect) {
      return { top: '88px', transform: 'translateX(-50%)' };
    }
    const targetCenterY = primaryRect.top + primaryRect.height / 2;
    if (targetCenterY > viewport.h * 0.55) {
      const bottomOffset = Math.max(120, viewport.h - primaryRect.top + 18);
      return {
        bottom: `${Math.min(bottomOffset, viewport.h - 140)}px`,
        transform: 'translateX(-50%)',
      };
    }
    const topOffset = Math.min(
      primaryRect.top + primaryRect.height + 22,
      viewport.h - 170,
    );
    return {
      top: `${Math.max(64, topOffset)}px`,
      transform: 'translateX(-50%)',
    };
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9500] pointer-events-none select-none"
      role="dialog"
      aria-label={`튜토리얼 ${guide.stepNumber}단계`}
    >
      {/* 우측 상단 작은 '건너뛰기' 버튼 (항상 클릭 가능) */}
      <button
        type="button"
        onClick={() => {
          playClickSound();
          skipTutorial();
        }}
        className="pointer-events-auto fixed top-[max(12px,env(safe-area-inset-top))] right-3 z-[9650] rounded-full bg-[#FFFDF5]/95 border-2 border-[#3D2314] px-3 py-1 text-[11px] font-extrabold text-[#5C4F73] shadow-[0_2px_0_#3D2314] active:translate-y-0.5"
      >
        건너뛰기
      </button>

      {/* 1) 퀴즈 풀이 중 비차단 모드: 화면 터치를 전혀 막지 않고 상단 안내 말풍선만 표시 */}
      {guide.nonBlocking ? (
        <div className="pointer-events-none fixed top-[max(52px,calc(env(safe-area-inset-top)+44px))] inset-x-0 flex justify-center px-3 z-[9600]">
          <div className="cartoon-card-sm bg-[#FFFDF5] px-4 py-2.5 text-center shadow-xl max-w-[330px] border-[3px] border-[#3D2314]">
            <div className="inline-block cartoon-badge bg-[#FFCF33] px-2.5 py-0.5 text-[10px] font-extrabold text-[#3D2314] mb-1">
              {guide.stepNumber}/4 단계
            </div>
            <p className="font-display text-base font-extrabold text-[#3D2314] leading-snug">
              {guide.line1}
              <br />
              {guide.line2}
            </p>
          </div>
        </div>
      ) : guide.showFinishButton ? (
        /* 2) Step 4 듀얼 스포트라이트 모드: SVG 마스크로 '방 꾸미기'와 '모험' 탭을 동시에 밝게 강조 */
        <>
          <svg
            className="fixed inset-0 w-full h-full pointer-events-auto"
            width={viewport.w}
            height={viewport.h}
            aria-hidden="true"
          >
            <defs>
              <mask id="tutorial-dual-spotlight-mask">
                <rect width="100%" height="100%" fill="white" />
                {rects.map((r, idx) => (
                  <rect
                    key={idx}
                    x={r.left}
                    y={r.top}
                    width={r.width}
                    height={r.height}
                    rx={16}
                    ry={16}
                    fill="black"
                  />
                ))}
              </mask>
            </defs>
            <rect
              width="100%"
              height="100%"
              fill="rgba(26, 19, 40, 0.72)"
              mask="url(#tutorial-dual-spotlight-mask)"
            />
          </svg>

          {rects.map((r, idx) => (
            <div
              key={idx}
              className="fixed rounded-2xl border-[4px] border-[#FFE055] shadow-[0_0_0_4px_rgba(255,224,85,0.45)] pointer-events-none animate-pulse"
              style={{
                left: r.left,
                top: r.top,
                width: r.width,
                height: r.height,
              }}
            />
          ))}

          {/* 완료 말풍선 + 시작하기 버튼 */}
          <div
            className="pointer-events-auto fixed left-1/2 w-[min(336px,calc(100vw-28px))] z-[9600] animate-pop-in"
            style={computeBubbleStyle()}
          >
            <div className="cartoon-card bg-[#FFFDF5] p-4 text-center space-y-3 border-[3.5px] border-[#3D2314] shadow-[0_8px_0_#3D2314]">
              <div className="inline-flex items-center gap-1 cartoon-badge bg-[#FFCF33] px-3 py-0.5 text-xs font-extrabold text-[#3D2314]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>4/4 마지막 안내!</span>
              </div>
              <p className="font-display text-lg font-extrabold text-[#3D2314] leading-snug">
                {guide.line1}
                <br />
                {guide.line2}
              </p>
              <button
                type="button"
                onClick={() => {
                  playEvolutionFanfare();
                  completeTutorial();
                }}
                className="cartoon-btn w-full bg-gradient-to-b from-[#6EE7B7] to-[#4ADE80] text-[#2B2338] py-3 text-base font-extrabold flex items-center justify-center gap-1.5"
              >
                <span>🎉 시작하기!</span>
                {showBonusLabel && (
                  <span className="cartoon-badge bg-[#FFCF33] px-2 py-0.5 text-xs font-extrabold text-[#3D2314]">
                    +{TUTORIAL_COMPLETION_BONUS_STARS}별
                  </span>
                )}
              </button>
            </div>
          </div>
        </>
      ) : (
        /* 3) Step 1~3 단일 스포트라이트 모드: 4면 어두운 패널로 대상 버튼 클릭만 네이티브 통과 */
        <>
          {primaryRect ? (
            <>
              {/* 상단 어두운 패널 */}
              <div
                className="fixed left-0 right-0 top-0 bg-[#1A1328]/70 pointer-events-auto"
                style={{ height: Math.max(0, primaryRect.top) }}
              />
              {/* 하단 어두운 패널 */}
              <div
                className="fixed left-0 right-0 bottom-0 bg-[#1A1328]/70 pointer-events-auto"
                style={{
                  top: Math.min(viewport.h, primaryRect.top + primaryRect.height),
                }}
              />
              {/* 좌측 어두운 패널 */}
              <div
                className="fixed left-0 bg-[#1A1328]/70 pointer-events-auto"
                style={{
                  top: primaryRect.top,
                  height: primaryRect.height,
                  width: Math.max(0, primaryRect.left),
                }}
              />
              {/* 우측 어두운 패널 */}
              <div
                className="fixed right-0 bg-[#1A1328]/70 pointer-events-auto"
                style={{
                  top: primaryRect.top,
                  height: primaryRect.height,
                  left: Math.min(viewport.w, primaryRect.left + primaryRect.width),
                }}
              />

              {/* 밝은 황금 스포트라이트 테두리 */}
              <div
                className="fixed rounded-2xl border-[4px] border-[#FFE055] shadow-[0_0_0_5px_rgba(255,224,85,0.45)] pointer-events-none"
                style={{
                  left: primaryRect.left,
                  top: primaryRect.top,
                  width: primaryRect.width,
                  height: primaryRect.height,
                }}
              />

              {/* 움직이는 손가락 포인터 */}
              <div
                aria-hidden="true"
                className="fixed pointer-events-none z-[9610] text-3xl drop-shadow-[0_3px_2px_rgba(0,0,0,0.45)] animate-bounce"
                style={{
                  left: Math.min(
                    viewport.w - 40,
                    Math.max(12, primaryRect.left + primaryRect.width / 2 - 14),
                  ),
                  top:
                    primaryRect.top + primaryRect.height / 2 > viewport.h * 0.6
                      ? Math.max(8, primaryRect.top - 38)
                      : Math.min(viewport.h - 44, primaryRect.top + primaryRect.height + 4),
                }}
              >
                {primaryRect.top + primaryRect.height / 2 > viewport.h * 0.6
                  ? '👇'
                  : '👆'}
              </div>
            </>
          ) : (
            <div className="fixed inset-0 bg-[#1A1328]/60 pointer-events-none" />
          )}

          {/* 큰 글씨 최대 2줄 말풍선 */}
          <div
            className="pointer-events-auto fixed left-1/2 w-[min(330px,calc(100vw-28px))] z-[9600]"
            style={computeBubbleStyle()}
          >
            <div className="cartoon-card-sm bg-[#FFFDF5] px-4 py-3 text-center border-[3.5px] border-[#3D2314] shadow-[0_6px_0_#3D2314] space-y-1.5">
              <div className="inline-block cartoon-badge bg-[#FFCF33] px-2.5 py-0.5 text-[11px] font-extrabold text-[#3D2314]">
                {guide.stepNumber}/4 단계
              </div>
              <p className="font-display text-lg font-extrabold text-[#3D2314] leading-snug">
                {guide.line1}
                <br />
                {guide.line2}
              </p>
              {guide.showSkipStepButton && (
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    useGameStore.setState({ tutorialStep: 4, activeTab: 'room' });
                  }}
                  className="cartoon-btn mt-1 bg-[#E0F2FE] text-[#0369A1] px-3 py-1 text-xs font-extrabold"
                >
                  체험 중 · 다음 단계로 이동
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>,
    document.body,
  );
}
