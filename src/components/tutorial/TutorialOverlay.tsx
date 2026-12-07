import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpCircle, Sparkles } from 'lucide-react';
import {
  FOOD_CATALOG,
  TUTORIAL_COMPLETION_BONUS_STARS,
  TUTORIAL_WELCOME_DECOR,
  TUTORIAL_WELCOME_GEAR_TEMPLATE,
  useGameStore,
  type TutorialStep,
} from '../../store/useGameStore';
import {
  WELCOME_GEAR_ID,
  createDefaultWelcomeGear,
} from '../../data/gears';
import { playClickSound, playEvolutionFanfare } from '../../utils/sound';

interface SpotlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface GuideConfig {
  stepNumber: TutorialStep;
  selectors: string[];
  line1: string;
  line2: string;
  /** 퀴즈 풀이 중처럼 전체 화면 터치가 필요한 경우 어두운 차단막 없이 상단 가이드 배너만 표시 */
  nonBlocking?: boolean;
  /** Step 5 장착 완료 후 강화 안내 확인 카드 모드 */
  showUpgradeConfirmCard?: boolean;
  /** Step 6 완료 보상 카드 모드 */
  showFinishCard?: boolean;
  /** 리플레이 모드에서 먹이/별이 없어 Step 3 진행 불가 시 보조 건너뛰기 허용 */
  showSkipStep3Button?: boolean;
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
 * 6~7세 어린이를 위한 6단계 스포트라이트 체험형 튜토리얼 오버레이
 * - 어두운 반투명 배경 위 대상 버튼만 밝게 강조(Spotlight)
 * - 움직이는 손가락 포인터 + 큰 글씨 2줄 말풍선 + 우측 상단 '건너뛰기'
 */
export function TutorialOverlay() {
  const tutorialActive = useGameStore((s) => s.tutorialActive);
  const showStarterPicker = useGameStore((s) => s.showStarterPicker);
  const tutorialStep = useGameStore((s) => s.tutorialStep);
  const tutorialQuizAnswered = useGameStore((s) => s.tutorialQuizAnswered);
  const tutorialGearEquipped = useGameStore((s) => s.tutorialGearEquipped);
  const tutorialGearEnhanced = useGameStore((s) => s.tutorialGearEnhanced);
  const tutorialGearEnhanceResult = useGameStore((s) => s.tutorialGearEnhanceResult);
  const tutorialReplayMode = useGameStore((s) => s.tutorialReplayMode);
  const tutorialRewardClaimed = useGameStore((s) => s.tutorialRewardClaimed);
  const activeTab = useGameStore((s) => s.activeTab);
  const stars = useGameStore((s) => s.stars);
  const foodInventory = useGameStore((s) => s.foodInventory);
  const confirmTutorialUpgradeGuide = useGameStore(
    (s) => s.confirmTutorialUpgradeGuide,
  );
  const completeTutorial = useGameStore((s) => s.completeTutorial);
  const skipTutorial = useGameStore((s) => s.skipTutorial);

  const [rects, setRects] = useState<SpotlightRect[]>([]);
  const [domTick, setDomTick] = useState(0);
  const [bubbleHeight, setBubbleHeight] = useState(144);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const lastScrolledSelectorRef = useRef<string>('');
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));

  const isVisible = tutorialActive && !showStarterPicker;

  // 현재 탭·DOM 상태에 따라 6단계별 정확한 강조 대상 결정
  const computeGuide = (): GuideConfig => {
    const hasAnyFood =
      foodInventory.normalSnack > 0 || foodInventory.specialMeal > 0;

    // Step 1: 방 안 아기 펫 교감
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

    // Step 2: 학습 탭 -> 퀴즈 1문제 정답 -> 내 방 복귀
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
      return {
        stepNumber: 2,
        selectors: [],
        line1: '퀴즈 1문제를 맞혀봐!',
        line2: '정답을 고르면 다음으로 넘어가!',
        nonBlocking: true,
      };
    }

    // Step 3: 상점 먹이 구매 및 아기 펫 급여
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
          line2: '아기 펫이 먹고 선물을 줘!',
        };
      }

      if (activeTab !== 'shop') {
        return {
          stepNumber: 3,
          selectors: ['[data-tutorial="nav-shop"]'],
          line1: '이제 상점으로 가볼까?',
          line2: '아기 펫 간식을 사러 가자!',
          showSkipStep3Button: tutorialReplayMode && !canBuySnack,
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
          showSkipStep3Button: tutorialReplayMode && !canBuySnack,
        };
      }

      return {
        stepNumber: 3,
        selectors: ['[data-tutorial="shop-buy-snack"]'],
        line1: '일반 간식을 눌러서 사자!',
        line2: '아기 펫에게 줄 간식이야!',
        showSkipStep3Button: tutorialReplayMode && !canBuySnack,
      };
    }

    // Step 4: 방 꾸미기 버튼 -> 서랍 열기 -> 환영 선물 방 아이템 배치
    if (tutorialStep === 4) {
      if (activeTab !== 'room') {
        return {
          stepNumber: 4,
          selectors: ['[data-tutorial="nav-room"]'],
          line1: '내 방으로 돌아가자!',
          line2: '선물 받은 소품을 꾸며볼까?',
        };
      }
      const hasWelcomeDecorBtn =
        typeof document !== 'undefined' &&
        Boolean(document.querySelector('[data-tutorial="deco-welcome-item"]'));
      if (hasWelcomeDecorBtn) {
        return {
          stepNumber: 4,
          selectors: ['[data-tutorial="deco-welcome-item"]'],
          line1: `${TUTORIAL_WELCOME_DECOR.name}을 눌러봐!`,
          line2: '내 방에 예쁘게 꾸며주자!',
        };
      }
      return {
        stepNumber: 4,
        selectors: ['[data-tutorial="room-deco-btn"]'],
        line1: '방 꾸미기 선물을 받았어!',
        line2: '방 꾸미기 버튼을 눌러봐!',
      };
    }

    // Step 5: 모험 탭 -> 장비 장착 -> 첫 강화(+1) 직접 체험 -> 강화 안내 카드 확인
    if (tutorialStep === 5) {
      if (tutorialGearEnhanced) {
        return {
          stepNumber: 5,
          selectors: [],
          line1: '장비를 강화하면 모험에서',
          line2: '몬스터를 더 쉽게 이길 수 있어요!',
          showUpgradeConfirmCard: true,
        };
      }
      if (activeTab !== 'adventure') {
        return {
          stepNumber: 5,
          selectors: ['[data-tutorial="nav-adventure"]'],
          line1: '이제 모험 탭으로 가볼까?',
          line2: '선물 장비를 입혀주자!',
        };
      }
      if (tutorialGearEquipped) {
        const hasEnhanceBtn =
          typeof document !== 'undefined' &&
          Boolean(document.querySelector('[data-tutorial="adv-enhance-welcome-gear"]'));
        if (hasEnhanceBtn) {
          return {
            stepNumber: 5,
            selectors: ['[data-tutorial="adv-enhance-welcome-gear"]'],
            line1: '장착 완료! 이제 강화 버튼!',
            line2: '+1 강화를 한 번 눌러봐!',
          };
        }
        return {
          stepNumber: 5,
          selectors: ['[data-tutorial="adv-tab-gear"]'],
          line1: '장비 탭을 열어봐!',
          line2: '장착한 장비를 강화해 보자!',
        };
      }
      const hasEquipBtn =
        typeof document !== 'undefined' &&
        Boolean(document.querySelector('[data-tutorial="adv-equip-welcome-gear"]'));
      if (hasEquipBtn) {
        return {
          stepNumber: 5,
          selectors: ['[data-tutorial="adv-equip-welcome-gear"]'],
          line1: `${TUTORIAL_WELCOME_GEAR_TEMPLATE.name} 장착!`,
          line2: '장착 버튼을 톡 눌러봐!',
        };
      }
      return {
        stepNumber: 5,
        selectors: ['[data-tutorial="adv-tab-gear"]'],
        line1: '장비 탭을 눌러봐!',
        line2: '선물 받은 장비가 들어있어!',
      };
    }

    // Step 6: 튜토리얼 완료 축하 및 보너스 100별 지급
    return {
      stepNumber: 6,
      selectors: [],
      line1: '튜토리얼 완료! 정말 멋져요!',
      line2: '이제 아기 펫과 신나게 놀아볼까?',
      showFinishCard: true,
    };
  };

  const guide = computeGuide();
  const selectorKey = guide.selectors.join('|');

  // 대상 요소 위치 실시간 추적 (펫 이동, 서랍 열림, 탭 전환, lazy 로딩 완료 대응)
  useEffect(() => {
    if (!isVisible) return;

    const update = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      const firstSel = guide.selectors[0];
      if (
        firstSel &&
        lastScrolledSelectorRef.current !== firstSel &&
        (firstSel.includes('deco-welcome-item') ||
          firstSel.includes('adv-equip-welcome-gear') ||
          firstSel.includes('adv-enhance-welcome-gear') ||
          firstSel.includes('room-feed'))
      ) {
        const el = document.querySelector<HTMLElement>(firstSel);
        if (el) {
          lastScrolledSelectorRef.current = firstSel;
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      const measured = guide.selectors
        .map((sel) => measureRect(sel, sel.includes('room-pet') ? 10 : 6))
        .filter((r): r is SpotlightRect => r !== null);
      setRects(measured);
      if (bubbleRef.current) {
        const h = Math.ceil(bubbleRef.current.getBoundingClientRect().height);
        if (h > 0) setBubbleHeight(h);
      }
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
  }, [
    isVisible,
    selectorKey,
    activeTab,
    tutorialStep,
    tutorialQuizAnswered,
    tutorialGearEquipped,
    tutorialGearEnhanced,
    foodInventory.normalSnack,
    foodInventory.specialMeal,
  ]);

  void domTick;

  if (!isVisible) return null;

  const primaryRect = rects[0] ?? null;
  const showBonusLabel = !tutorialRewardClaimed && !tutorialReplayMode;

  const handleSkipStep3InReplay = () => {
    playClickSound();
    const st = useGameStore.getState();
    const decorId = TUTORIAL_WELCOME_DECOR.id;
    const nextOwnedDecorIds = st.ownedDecorIds.includes(decorId)
      ? st.ownedDecorIds
      : [...st.ownedDecorIds, decorId];
    const existingGear = st.equipmentInventory.find(
      (g) =>
        g.id === WELCOME_GEAR_ID ||
        (g.templateId === TUTORIAL_WELCOME_GEAR_TEMPLATE.templateId &&
          g.rarity === 'common'),
    );
    const welcomeGear = existingGear ?? createDefaultWelcomeGear();
    const nextEquipmentInventory = existingGear
      ? st.equipmentInventory
      : [welcomeGear, ...st.equipmentInventory].slice(0, 200);

    useGameStore.setState({
      ownedDecorIds: nextOwnedDecorIds,
      equipmentInventory: nextEquipmentInventory,
      tutorialWelcomeGearId: welcomeGear.id,
      tutorialStep: 4,
      activeTab: 'room',
    });
  };

  // 말풍선 카드 위치 계산: 가로 중앙(좌우 최소 16px) + 세로 상하 16px 안전 여백 clamp
  const computeBubbleStyle = (): React.CSSProperties => {
    const SAFE_EDGE = 16;
    const POINTER_GAP = 46;
    const baseHorizontal: React.CSSProperties = {
      left: '50%',
      width: 'min(calc(100vw - 32px), 360px)',
      maxWidth: 'calc(100vw - 32px)',
      boxSizing: 'border-box',
    };

    if (guide.showUpgradeConfirmCard || guide.showFinishCard) {
      return {
        ...baseHorizontal,
        top: '50%',
        transform: 'translate(-50%, -50%)',
        maxHeight: 'calc(100dvh - 32px)',
      };
    }

    const minTop = SAFE_EDGE;
    const maxTop = Math.max(minTop, viewport.h - bubbleHeight - SAFE_EDGE);
    const clampTop = (val: number) => Math.round(Math.max(minTop, Math.min(val, maxTop)));

    if (!primaryRect) {
      return {
        ...baseHorizontal,
        top: `${clampTop(64)}px`,
        transform: 'translateX(-50%)',
      };
    }

    const targetCenterY = primaryRect.top + primaryRect.height / 2;
    const isTargetLowerHalf = targetCenterY > viewport.h * 0.52;

    if (isTargetLowerHalf) {
      // 강조 대상이 화면 하단(하단 탭바·하단 버튼 등)이면 강조 영역 위쪽에 배치
      const aboveTop = primaryRect.top - POINTER_GAP - bubbleHeight;
      return {
        ...baseHorizontal,
        top: `${clampTop(aboveTop)}px`,
        transform: 'translateX(-50%)',
      };
    }

    // 강조 대상이 화면 상단·중앙이면 강조 영역 아래쪽에 배치 (공간 부족 시 위쪽 폴백)
    const belowTop = primaryRect.top + primaryRect.height + POINTER_GAP;
    const desiredTop =
      belowTop + bubbleHeight + SAFE_EDGE <= viewport.h
        ? belowTop
        : primaryRect.top - POINTER_GAP - bubbleHeight;

    return {
      ...baseHorizontal,
      top: `${clampTop(desiredTop)}px`,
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

      {/* 1) 퀴즈 풀이 중 비차단 모드 */}
      {guide.nonBlocking ? (
        <div
          className="pointer-events-none fixed z-[9600]"
          style={{
            left: '50%',
            top: 'max(52px, calc(env(safe-area-inset-top) + 44px))',
            transform: 'translateX(-50%)',
            width: 'min(calc(100vw - 32px), 360px)',
            maxWidth: 'calc(100vw - 32px)',
          }}
        >
          <div className="cartoon-card-sm bg-[#FFFDF5] px-4 py-2.5 text-center shadow-xl border-[3px] border-[#3D2314]">
            <div className="inline-block cartoon-badge bg-[#FFCF33] px-2.5 py-0.5 text-[10px] font-extrabold text-[#3D2314] mb-1">
              {guide.stepNumber}/6 단계
            </div>
            <p className="font-display text-base font-extrabold text-[#3D2314] leading-snug break-keep">
              {guide.line1}
              <br />
              {guide.line2}
            </p>
          </div>
        </div>
      ) : guide.showUpgradeConfirmCard || guide.showFinishCard ? (
        /* 2) Step 5 강화 안내 카드 & Step 6 완료 보상 카드 (SVG 스포트라이트 + 중앙 카드) */
        <>
          <svg
            className="fixed inset-0 w-full h-full pointer-events-auto"
            width={viewport.w}
            height={viewport.h}
            aria-hidden="true"
          >
            <defs>
              <mask id="tutorial-card-spotlight-mask">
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
              fill="rgba(26, 19, 40, 0.74)"
              mask="url(#tutorial-card-spotlight-mask)"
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

          {/* 위치 래퍼(translate)와 애니메이션 래퍼(animate-pop-in)를 분리해 transform 덮어쓰기 방지 */}
          <div
            ref={bubbleRef}
            className="pointer-events-auto fixed z-[9600]"
            style={computeBubbleStyle()}
          >
            <div
              className="cartoon-card bg-[#FFFDF5] p-4 text-center space-y-3 border-[3.5px] border-[#3D2314] shadow-[0_8px_0_#3D2314] animate-pop-in overflow-y-auto"
              style={{ maxHeight: 'calc(100dvh - 32px)' }}
            >
              <div className="inline-flex items-center gap-1 cartoon-badge bg-[#FFCF33] px-3 py-0.5 text-xs font-extrabold text-[#3D2314]">
                {guide.showUpgradeConfirmCard ? (
                  <>
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    <span>
                      5/6 단계 · +{tutorialGearEnhanceResult?.nextLevel ?? 1} 강화 성공!
                    </span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>6/6 마지막 축하 선물!</span>
                  </>
                )}
              </div>

              {guide.showUpgradeConfirmCard && tutorialGearEnhanceResult && (
                <div className="cartoon-card-sm bg-[#FFF8E7] px-3 py-2 text-xs font-extrabold text-[#3D2314]">
                  ✨ {tutorialGearEnhanceResult.gearName} +{tutorialGearEnhanceResult.nextLevel} 달성!
                  <span className="block text-[#15803D] mt-0.5">
                    공격력 +{tutorialGearEnhanceResult.atkGain} · 체력 +{tutorialGearEnhanceResult.hpGain} 상승!
                  </span>
                </div>
              )}

              <p className="font-display text-base sm:text-lg font-extrabold text-[#3D2314] leading-snug break-keep">
                {guide.line1}
                <br />
                {guide.line2}
              </p>

              {guide.showUpgradeConfirmCard ? (
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    confirmTutorialUpgradeGuide();
                  }}
                  className="cartoon-btn w-full bg-[#FFCF33] text-[#3D2314] py-3 text-base font-extrabold"
                >
                  확인했어요! 다음으로 👉
                </button>
              ) : (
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
              )}
            </div>
          </div>
        </>
      ) : (
        /* 3) Step 1~5 단일 스포트라이트 모드: 4면 어두운 패널로 대상 버튼 클릭만 네이티브 통과 */
        <>
          {primaryRect ? (
            <>
              <div
                className="fixed left-0 right-0 top-0 bg-[#1A1328]/70 pointer-events-auto"
                style={{ height: Math.max(0, primaryRect.top) }}
              />
              <div
                className="fixed left-0 right-0 bottom-0 bg-[#1A1328]/70 pointer-events-auto"
                style={{
                  top: Math.min(viewport.h, primaryRect.top + primaryRect.height),
                }}
              />
              <div
                className="fixed left-0 bg-[#1A1328]/70 pointer-events-auto"
                style={{
                  top: primaryRect.top,
                  height: primaryRect.height,
                  width: Math.max(0, primaryRect.left),
                }}
              />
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
                    viewport.w - 48,
                    Math.max(16, primaryRect.left + primaryRect.width / 2 - 16),
                  ),
                  top:
                    primaryRect.top + primaryRect.height / 2 > viewport.h * 0.52
                      ? Math.max(16, primaryRect.top - 40)
                      : Math.min(viewport.h - 48, primaryRect.top + primaryRect.height + 6),
                }}
              >
                {primaryRect.top + primaryRect.height / 2 > viewport.h * 0.52
                  ? '👇'
                  : '👆'}
              </div>
            </>
          ) : (
            <div className="fixed inset-0 bg-[#1A1328]/60 pointer-events-none" />
          )}

          {/* 큰 글씨 최대 2줄 말풍선 (항상 화면 중앙 정렬 + 좌우/상하 최소 16px 안전 여백) */}
          <div
            ref={bubbleRef}
            className="pointer-events-auto fixed z-[9600]"
            style={computeBubbleStyle()}
          >
            <div className="cartoon-card-sm bg-[#FFFDF5] px-4 py-3 text-center border-[3.5px] border-[#3D2314] shadow-[0_6px_0_#3D2314] space-y-1.5">
              <div className="inline-block cartoon-badge bg-[#FFCF33] px-2.5 py-0.5 text-[11px] font-extrabold text-[#3D2314]">
                {guide.stepNumber}/6 단계
              </div>
              <p className="font-display text-base sm:text-lg font-extrabold text-[#3D2314] leading-snug break-keep">
                {guide.line1}
                <br />
                {guide.line2}
              </p>
              {guide.showSkipStep3Button && (
                <button
                  type="button"
                  onClick={handleSkipStep3InReplay}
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
