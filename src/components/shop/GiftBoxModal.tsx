import { useFloatingToast } from '../layout/FloatingToast';
import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import { Check, Gift, Sparkles, X } from 'lucide-react';
import {
  GIFT_BOX_DUPLICATE_REFUND,
  GIFT_BOX_PRICE,
  useGameStore,
} from '../../store/useGameStore';
import type { GiftBoxResult } from '../../types/game';
import { playClickSound, playGiftBoxOpenSound } from '../../utils/sound';
import { DecorIllustration } from '../room/DecorIllustration';

interface GiftBoxModalProps {
  isOpen: boolean;
  result: GiftBoxResult | null;
  onClose: () => void;
  onOpenAnother: () => void;
}

/** 랜덤 꾸미기 선물 상자 개봉 연출 모달 */
export function GiftBoxModal({
  isOpen,
  result,
  onClose,
  onOpenAnother,
}: GiftBoxModalProps) {
  const stars = useGameStore((s) => s.stars);
  const equipDecorItem = useGameStore((s) => s.equipDecorItem);

  const [phase, setPhase] = useState<'shaking' | 'revealed'>('shaking');
  const isOpeningRef = useRef(false);
  const { show, toast } = useFloatingToast();
  const [equippedNow, setEquippedNow] = useState(false);

  useEffect(() => {
    if (!isOpen || !result?.success) {
      isOpeningRef.current = false;
      return;
    }
    isOpeningRef.current = true;
    setPhase('shaking');
    setEquippedNow(false);
    playGiftBoxOpenSound();

    const timer = window.setTimeout(() => {
      isOpeningRef.current = false;
      setPhase('revealed');
      show(result.isDuplicate ? `중복 아이템 · +${result.refund ?? GIFT_BOX_DUPLICATE_REFUND}별 환급!` : `새 아이템 · ${result.item?.name} 획득!`);
    }, 850);

    return () => window.clearTimeout(timer);
  }, [isOpen, result]);

  if (!isOpen || !result?.item) return null;

  const wonItem = result.item;
  const canOpenAgain = stars >= GIFT_BOX_PRICE;
  const isOpenAnotherDisabled = !canOpenAgain || phase === 'shaking';

  const handleOpenAnotherClick = () => {
    if (isOpenAnotherDisabled || isOpeningRef.current) return;
    isOpeningRef.current = true;
    setPhase('shaking');
    onOpenAnother();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#2B2338]/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gift-box-modal-title"
    >
      {toast}
      <div className="cartoon-card w-full max-w-sm h-[min(28rem,90dvh)] flex flex-col bg-[#FFFDF5] overflow-hidden text-center animate-pop-in">
        {/* 헤더 */}
        <div className="shrink-0 min-h-14 flex items-center justify-between bg-[#FF6B9D] border-b-[3px] border-[#2B2338] px-4 py-3 text-[#FFFDF5]">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 stroke-[2.5]" />
            <h2 id="gift-box-modal-title" className="text-base font-extrabold">
              {phase === 'shaking' ? '두근두근! 선물 상자 개봉 중...' : '선물 상자 개봉 완료!'}
            </h2>
          </div>
          {phase === 'revealed' && (
            <button
              type="button"
              onClick={() => {
                playClickSound();
                onClose();
              }}
              aria-label="닫기"
              className="cartoon-btn w-8 h-8 flex items-center justify-center bg-[#FFFDF5] text-[#2B2338]"
            >
              <X className="w-4 h-4 stroke-[3]" />
            </button>
          )}
        </div>

        {/* 본문 */}
        <div className="p-5 flex-1 min-h-0 overflow-y-auto flex flex-col items-center space-y-3.5">
          {phase === 'shaking' ? (
            <div className="py-7 flex flex-col items-center space-y-4">
              <div className="w-32 h-32 rounded-3xl bg-[#FFF6DF] border-[3.5px] border-[#3D2314] border-b-[6px] flex items-center justify-center p-3 animate-gift-shake">
                <img
                  src="/assets/items/gift_box.png"
                  alt="선물 상자"
                  className="w-full h-full object-contain"
                />
              </div>
              <p className="text-sm font-extrabold text-[#3D2314]">
                무엇이 나올까요...?
              </p>
            </div>
          ) : (
            <>
              {/* 희귀/중복 배지 */}
              <div className="flex items-center gap-1.5 flex-wrap justify-center">
                {wonItem.giftBoxExclusive && (
                  <span className="cartoon-badge bg-[#A78BFA] text-[#FFFDF5] px-3 py-0.5 text-xs font-extrabold flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    선물 상자 전용 희귀!
                  </span>
                )}
                {result.isDuplicate ? (
                  <span className="cartoon-badge bg-[#FFF3B0] text-[#B45309] px-3 py-0.5 text-xs font-extrabold">
                    이미 보유 중 · +{result.refund ?? GIFT_BOX_DUPLICATE_REFUND}별 환급!
                  </span>
                ) : (
                  <span className="cartoon-badge bg-[#4ADE80] text-[#2B2338] px-3 py-0.5 text-xs font-extrabold">
                    NEW! 새 아이템 획득!
                  </span>
                )}
              </div>

              {/* 획득 아이템 미리보기 */}
              <div className="w-36 h-28 rounded-2xl bg-[#FFF8E7] border-[3px] border-[#2B2338] shadow-[0_4px_0_#2B2338] p-3 flex items-center justify-center animate-pop-in">
                <DecorIllustration item={wonItem} className="w-full h-full" />
              </div>

              <div>
                <h3 className="text-lg font-extrabold text-[#2B2338]">{wonItem.name}</h3>
                <p className="text-xs font-bold text-[#6B5E80] mt-0.5">
                  {wonItem.description}
                </p>
              </div>

              {result.isDuplicate && (
                <div className="cartoon-card-sm bg-[#FFF3B0] px-3 py-2 text-xs font-extrabold text-[#92400E] flex items-center gap-1.5">
                  <img
                    src="/assets/items/star_coin.png"
                    alt="별"
                    className="w-5 h-5 object-contain"
                  />
                  <span>
                    중복 아이템이라 학습 별 {GIFT_BOX_DUPLICATE_REFUND}개가 자동 환급되었어요!
                  </span>
                </div>
              )}

              {/* 액션 버튼 */}
              <div className="w-full space-y-2 pt-1">
                {!result.isDuplicate && (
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
                        : 'bg-[#4CC9F0] text-[#2B2338]'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    {equippedNow ? '방/펫에 바로 장착했어요!' : '지금 바로 장착하기'}
                  </button>
                )}


              </div>
            </>
          )}
        </div>
        <div className="shrink-0 grid grid-cols-2 gap-2 px-5 pb-4">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              onClose();
            }}
            className="cartoon-btn bg-[#FFF8E7] text-[#2B2338] py-2.5 text-xs font-extrabold"
          >
            닫기
          </button>
          <button
            type="button"
            disabled={isOpenAnotherDisabled}
            onClick={handleOpenAnotherClick}
            className={`cartoon-btn py-2.5 text-xs font-extrabold flex items-center justify-center gap-1 ${
              !isOpenAnotherDisabled
                ? 'bg-[#FFCE31] text-[#2B2338]'
                : 'bg-[#E5DFD0] text-[#8E83A3] cursor-not-allowed'
            }`}
          >
            <img
              src="/assets/items/star_coin.png"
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
