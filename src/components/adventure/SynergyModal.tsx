import { Sparkles } from 'lucide-react';
import {
  SYNERGY_TIER_META,
  type SynergyCardOffer,
} from '../../engine/types';
import { playClickSound } from '../../utils/sound';

interface SynergyModalProps {
  choices: SynergyCardOffer[];
  onSelect: (card: SynergyCardOffer) => void;
}

/** 일반 방 클리어 시 등급별(일반 / 희귀 / 레어) 시너지 카드 3택 1 선택 모달 */
export function SynergyModal({ choices, onSelect }: SynergyModalProps) {
  if (choices.length === 0) return null;

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#2B2338]/75 p-3.5"
      role="dialog"
      aria-modal="true"
    >
      <div className="cartoon-card w-full max-w-sm bg-[#FFFDF5] overflow-hidden animate-pop-in">
        <div className="bg-[#FFCE31] border-b-[3px] border-[#2B2338] px-4 py-3 text-center">
          <div className="flex items-center justify-center gap-1.5 text-[#2B2338]">
            <Sparkles className="w-5 h-5 stroke-[2.5]" />
            <h2 className="text-base font-extrabold">방 클리어! 시너지 카드 선택</h2>
          </div>
          <p className="text-[11px] font-bold text-[#5C4F73] mt-0.5">
            일반 · 희귀 · 레어 등급 카드를 골라 강해지세요!
          </p>
        </div>

        <div className="p-3 space-y-2.5">
          {choices.map((card) => {
            const tm = SYNERGY_TIER_META[card.tier];
            const isLegend = card.tier === 'legend';
            const isRare = card.tier === 'rare';
            return (
              <button
                key={`${card.id}-${card.tier}`}
                type="button"
                onClick={() => {
                  playClickSound();
                  onSelect(card);
                }}
                className={`w-full rounded-2xl p-3 flex items-center gap-3 text-left transition-transform active:translate-y-0.5 cursor-pointer border-[3px] border-b-[5px] relative overflow-hidden ${
                  isLegend
                    ? 'bg-gradient-to-r from-[#FEF3C7] via-[#F3E8FF] to-[#FCE7F3] shadow-[0_0_16px_rgba(168,85,247,0.45)]'
                    : isRare
                      ? 'bg-gradient-to-r from-[#EFF6FF] to-[#E0F2FE] shadow-[0_0_10px_rgba(59,130,246,0.28)]'
                      : 'bg-white'
                }`}
                style={{ borderColor: tm.borderColor }}
              >
                <div
                  className="w-12 h-12 rounded-2xl border-[2.5px] border-[#2B2338] shadow-[0_2px_0_#2B2338] flex items-center justify-center text-2xl shrink-0"
                  style={{ backgroundColor: card.color }}
                >
                  {card.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className="text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-[#2B2338] leading-none"
                      style={{
                        backgroundColor: tm.badgeBg,
                        color: tm.badgeText,
                      }}
                    >
                      {isLegend ? '✨ 레어' : isRare ? '💎 희귀' : '일반'}
                    </span>
                    <span className="text-sm font-extrabold text-[#2B2338] truncate">
                      {card.title}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#5C4F73] leading-snug mt-1">
                    {card.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
