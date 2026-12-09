import { useFloatingToast } from '../layout/FloatingToast';
import { createPortal } from 'react-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, FastForward, Gift, Home, Sparkles, Star, X } from 'lucide-react';
import { DECOR_CATEGORY_META } from '../../data/decorations';
import {
  GIFT_BOX_DUPLICATE_REFUND,
  GIFT_BOX_PRICE,
  useGameStore,
} from '../../store/useGameStore';
import type { GiftBoxResult } from '../../types/game';
import { playClickSound, playGiftBoxOpenSound } from '../../utils/sound';
import { DecorIllustration } from '../room/DecorIllustration';

type GiftRevealPhase = 'shaking' | 'untying' | 'opening' | 'revealed';

interface GiftBoxModalProps {
  isOpen: boolean;
  openSeq?: number;
  result: GiftBoxResult | null;
  onRevealReady?: () => void;
  onClose: () => void;
  onOpenAnother: () => void;
}

const PHASE_STEP_LABEL: Record<Exclude<GiftRevealPhase, 'revealed'>, { step: number; text: string }> = {
  shaking: { step: 1, text: '상자가 두근두근 흔들려요!' },
  untying: { step: 2, text: '리본이 스르르 풀리고 있어요!' },
  opening: { step: 3, text: '뚜껑이 짠! 반짝이며 열려요!' },
};

/** 랜덤 꾸미기 선물 상자 개봉 연출 모달 (4단계: 흔들림 -> 리본 풀림 -> 뚜껑 열림 -> 결과) */
export function GiftBoxModal({
  isOpen,
  openSeq = 0,
  result,
  onRevealReady,
  onClose,
  onOpenAnother,
}: GiftBoxModalProps) {
  const stars = useGameStore((s) => s.stars);
  const equipDecorItem = useGameStore((s) => s.equipDecorItem);
  const setActiveTab = useGameStore((s) => s.setActiveTab);

  const [phase, setPhase] = useState<GiftRevealPhase>('shaking');
  const isOpeningRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const revealedSeqRef = useRef<number>(-1);
  const onRevealReadyRef = useRef(onRevealReady);
  onRevealReadyRef.current = onRevealReady;

  const { show, toast } = useFloatingToast();
  const showRef = useRef(show);
  showRef.current = show;
  const [equippedNow, setEquippedNow] = useState(false);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const revealResultNow = useCallback(
    (targetSeq: number, targetResult: GiftBoxResult) => {
      clearTimers();
      isOpeningRef.current = false;
      setPhase('revealed');
      if (revealedSeqRef.current !== targetSeq) {
        revealedSeqRef.current = targetSeq;
        onRevealReadyRef.current?.();
        const refundAmt = targetResult.refund ?? GIFT_BOX_DUPLICATE_REFUND;
        showRef.current(
          targetResult.isDuplicate
            ? `중복 아이템 · +${refundAmt}별 환급 완료!`
            : `새 아이템 · ${targetResult.item?.name} 획득!`,
        );
      }
    },
    [clearTimers],
  );

  useEffect(() => {
    if (!isOpen || !result?.success) {
      clearTimers();
      isOpeningRef.current = false;
      return;
    }

    clearTimers();
    isOpeningRef.current = true;
    setEquippedNow(false);
    playGiftBoxOpenSound();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      revealResultNow(openSeq, result);
      return;
    }

    setPhase('shaking');
    // 1단계 흔들림(420ms) -> 2단계 리본 풀림(380ms) -> 3단계 뚜껑 열림(380ms) -> 4단계 결과 (총 ~1.18초)
    const t1 = window.setTimeout(() => setPhase('untying'), 420);
    const t2 = window.setTimeout(() => setPhase('opening'), 800);
    const t3 = window.setTimeout(() => revealResultNow(openSeq, result), 1180);
    timersRef.current = [t1, t2, t3];

    return () => {
      clearTimers();
    };
  }, [isOpen, result, openSeq, clearTimers, revealResultNow]);

  if (!isOpen || !result?.item) return null;

  const wonItem = result.item;
  const refundAmount = result.refund ?? GIFT_BOX_DUPLICATE_REFUND;
  const categoryLabel =
    DECOR_CATEGORY_META.find((c) => c.id === wonItem.category)?.label ?? '꾸미기';
  const isRoomItem = wonItem.category !== 'accessory';
  const canOpenAgain = stars >= GIFT_BOX_PRICE;
  const isAnimating = phase !== 'revealed';
  const isOpenAnotherDisabled = !canOpenAgain || isAnimating;

  const handleSkipAnimation = () => {
    if (!isAnimating) return;
    playClickSound();
    revealResultNow(openSeq, result);
  };

  const handleCloseClick = () => {
    clearTimers();
    isOpeningRef.current = false;
    playClickSound();
    onClose();
  };

  const handleOpenAnotherClick = () => {
    if (isOpenAnotherDisabled || isOpeningRef.current) return;
    clearTimers();
    isOpeningRef.current = true;
    setPhase('shaking');
    onOpenAnother();
  };

  const handlePlaceInRoomNow = () => {
    playClickSound();
    equipDecorItem(wonItem.id);
    setEquippedNow(true);
    clearTimers();
    onClose();
    setActiveTab('room');
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#2B2338]/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gift-box-modal-title"
    >
      {toast}
      <div className="cartoon-card w-full max-w-sm max-h-[90dvh] flex flex-col bg-[#FFFDF5] overflow-hidden text-center animate-pop-in">
        {/* 헤더 */}
        <div className="shrink-0 min-h-14 flex items-center justify-between bg-[#FF6B9D] border-b-[3px] border-[#3D2314] px-4 py-3 text-[#FFFDF5]">
          <div className="flex items-center gap-2 min-w-0">
            <Gift className="w-5 h-5 stroke-[2.5] shrink-0" />
            <h2 id="gift-box-modal-title" className="text-base font-extrabold truncate">
              {isAnimating ? '두근두근! 선물 상자 개봉 중...' : '선물 상자 개봉 완료!'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCloseClick}
            aria-label="닫기"
            className="cartoon-btn w-8 h-8 flex items-center justify-center bg-[#FFFDF5] text-[#3D2314] shrink-0"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* 본문 */}
        <div className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center space-y-3">
          {isAnimating ? (
            <div className="py-4 flex flex-col items-center space-y-4 w-full">
              {/* 4단계 진행 점 표시 */}
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {[1, 2, 3, 4].map((step) => {
                  const activeStep = PHASE_STEP_LABEL[phase].step;
                  return (
                    <span
                      key={step}
                      className={`h-2 rounded-full border border-[#3D2314] transition-all duration-200 ${
                        step === activeStep
                          ? 'w-6 bg-[#FF6B9D]'
                          : step < activeStep
                            ? 'w-2.5 bg-[#FFCF33]'
                            : 'w-2.5 bg-[#EFE3CC]'
                      }`}
                    />
                  );
                })}
              </div>

              {/* 상자 스테이지 (흔들림 -> 리본 풀림 -> 뚜껑 열림) */}
              <div className="relative w-36 h-36 flex items-center justify-center">
                {/* 뚜껑 열림 단계의 황금빛 아우라 & 별빛 폭죽 */}
                {phase === 'opening' && (
                  <>
                    <div
                      className="pointer-events-none absolute inset-[-10px] rounded-full animate-aura-pulse"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(255,214,68,0.68) 0%, rgba(255,107,157,0.28) 52%, transparent 75%)',
                      }}
                    />
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      {[
                        { bx: '-52px', by: '-36px' },
                        { bx: '-24px', by: '-54px' },
                        { bx: '24px', by: '-54px' },
                        { bx: '52px', by: '-36px' },
                      ].map((pt, idx) => (
                        <Star
                          key={idx}
                          className="w-5 h-5 fill-[#FFCF33] text-[#3D2314] stroke-[2.2] absolute animate-star-burst"
                          style={{ '--bx': pt.bx, '--by': pt.by } as React.CSSProperties}
                        />
                      ))}
                    </div>
                  </>
                )}

                <div
                  className={`relative w-32 h-32 rounded-3xl bg-[#FFF6DF] border-[3.5px] border-[#3D2314] border-b-[6px] flex items-center justify-center p-3 ${
                    phase === 'shaking'
                      ? 'animate-gift-shake'
                      : phase === 'opening'
                        ? 'animate-lid-pop bg-[#FFF3B0]'
                        : ''
                  }`}
                >
                  <img
                    src="/assets/items/gift_box.webp"
                    alt="선물 상자"
                    className="w-full h-full object-contain pointer-events-none select-none"
                  />

                  {/* 2단계: 리본이 스르르 풀려 올라가는 오버레이 */}
                  {phase === 'untying' && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 flex items-center gap-0.5 animate-ribbon-untie"
                    >
                      <span className="px-2 py-0.5 rounded-full bg-[#FF6B9D] border-2 border-[#3D2314] text-[10px] font-extrabold text-[#FFFDF7] shadow-sm">
                        🎀 스르르~
                      </span>
                    </div>
                  )}

                  {/* 3단계: 뚜껑 팝 강조 */}
                  {phase === 'opening' && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2"
                    >
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FFCF33] border-2 border-[#3D2314] text-[10px] font-extrabold text-[#3D2314] shadow-sm">
                        ✨ 짠!
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <p className="text-sm font-extrabold text-[#3D2314]">
                {PHASE_STEP_LABEL[phase].text}
              </p>

              {/* 연출 건너뛰기 버튼 */}
              <button
                type="button"
                onClick={handleSkipAnimation}
                className="cartoon-btn bg-[#FFF8E7] text-[#5C3A21] px-3.5 py-1.5 text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <FastForward className="w-3.5 h-3.5 stroke-[2.6]" />
                <span>연출 건너뛰기</span>
              </button>
            </div>
          ) : (
            <>
              {/* 새 아이템 / 중복·환급 배지 */}
              <div className="flex items-center gap-1.5 flex-wrap justify-center">
                {wonItem.giftBoxExclusive && (
                  <span className="cartoon-badge bg-[#A78BFA] text-[#FFFDF5] px-2.5 py-0.5 text-[11px] font-extrabold flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    선물 상자 전용 희귀
                  </span>
                )}
                <span className="cartoon-badge bg-[#FFF8E7] text-[#5C3A21] px-2.5 py-0.5 text-[11px] font-extrabold">
                  {categoryLabel}
                </span>
                {result.isDuplicate ? (
                  <span className="cartoon-badge bg-[#FFF3B0] text-[#92400E] px-2.5 py-0.5 text-[11px] font-extrabold">
                    중복 · +{refundAmount}별 환급
                  </span>
                ) : (
                  <span className="cartoon-badge bg-[#52E082] text-[#3D2314] px-2.5 py-0.5 text-[11px] font-extrabold">
                    NEW! 새 아이템
                  </span>
                )}
              </div>

              {/* 획득 아이템 미리보기 */}
              <div className="relative">
                {!result.isDuplicate && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-2 rounded-3xl opacity-75"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(255,214,68,0.42) 0%, transparent 72%)',
                    }}
                  />
                )}
                <div
                  className={`relative w-36 h-28 rounded-2xl border-[3px] border-[#3D2314] shadow-[0_4px_0_#3D2314] p-3 flex items-center justify-center animate-pop-in ${
                    result.isDuplicate ? 'bg-[#F8F3E8]' : 'bg-[#FFF8E7]'
                  }`}
                >
                  <DecorIllustration item={wonItem} className="w-full h-full" />
                </div>
              </div>

              <div>
                <h3 className="text-lg font-extrabold text-[#3D2314] leading-tight">
                  {wonItem.name}
                </h3>
                <p className="text-xs font-bold text-[#6B4630] mt-1 leading-snug">
                  {wonItem.description}
                </p>
              </div>

              {result.isDuplicate ? (
                <div className="cartoon-card-sm w-full bg-[#FFF3B0] px-3 py-2.5 text-xs font-extrabold text-[#92400E] flex items-center justify-center gap-2">
                  <img
                    src="/assets/items/star_coin.webp"
                    alt="별"
                    className="w-5 h-5 object-contain shrink-0"
                  />
                  <span className="text-left leading-snug">
                    이미 가진 아이템이라 <strong className="text-[#3D2314]">+{refundAmount}별</strong>이
                    자동 환급되었어요!
                  </span>
                </div>
              ) : (
                <div className="w-full space-y-2 pt-0.5">
                  {isRoomItem ? (
                    <>
                      <button
                        type="button"
                        onClick={handlePlaceInRoomNow}
                        className="cartoon-btn w-full py-2.5 text-sm font-extrabold bg-[#52E082] text-[#3D2314] flex items-center justify-center gap-1.5"
                      >
                        <Home className="w-4 h-4 stroke-[2.8]" />
                        <span>바로 내 방에 놓기</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playClickSound();
                          equipDecorItem(wonItem.id);
                          setEquippedNow(true);
                        }}
                        disabled={equippedNow}
                        className={`cartoon-btn w-full py-2 text-xs font-extrabold flex items-center justify-center gap-1.5 ${
                          equippedNow
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#4CC9F0] text-[#3D2314]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>
                          {equippedNow ? '내 방에 배치해 두었어요!' : '상점에 머물며 방에 장착만 하기'}
                        </span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound();
                        equipDecorItem(wonItem.id);
                        setEquippedNow(true);
                      }}
                      disabled={equippedNow}
                      className={`cartoon-btn w-full py-2.5 text-sm font-extrabold flex items-center justify-center gap-1.5 ${
                        equippedNow
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#4CC9F0] text-[#3D2314]'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                      {equippedNow ? '방/펫에 바로 장착했어요!' : '지금 바로 장착하기'}
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* 하단 고정 액션 바 */}
        <div className="shrink-0 grid grid-cols-2 gap-2 px-4 sm:px-5 pb-4 pt-2 border-t-2 border-[#EFE3CC] bg-[#FFFDF5]">
          <button
            type="button"
            onClick={handleCloseClick}
            className="cartoon-btn bg-[#FFF8E7] text-[#3D2314] py-2.5 text-xs font-extrabold"
          >
            닫기
          </button>
          <button
            type="button"
            disabled={isOpenAnotherDisabled}
            onClick={handleOpenAnotherClick}
            className={`cartoon-btn py-2.5 text-xs font-extrabold flex items-center justify-center gap-1 ${
              !isOpenAnotherDisabled
                ? 'bg-[#FFCE31] text-[#3D2314]'
                : 'bg-[#E5DFD0] text-[#8E83A3] cursor-not-allowed'
            }`}
          >
            <img
              src="/assets/items/star_coin.webp"
              alt="별"
              className="w-4 h-4 object-contain"
            />
            한 번 더 ({GIFT_BOX_PRICE}별)
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
