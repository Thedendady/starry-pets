import { useEffect, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { QuizQuestion } from '../../types/quiz';
import { playClickSound } from '../../utils/sound';

interface QuizOrderProps {
  question: QuizQuestion;
  isLocked: boolean;
  onSubmit: (userSentence: string, isCorrect: boolean) => void;
}

interface WordToken {
  idx: number;
  text: string;
}

/** 초등 4~6학년 단어 순서 조합형 전용 UI */
export function QuizOrder({ question, isLocked, onSubmit }: QuizOrderProps) {
  const words = question.orderWords ?? [];
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);

  useEffect(() => {
    setSelectedIndices([]);
  }, [question.id]);

  const tokens: WordToken[] = words.map((text, idx) => ({ idx, text }));
  const selectedTokens = selectedIndices
    .map((i) => tokens[i])
    .filter((t): t is WordToken => Boolean(t));

  const handlePickWord = (idx: number) => {
    if (isLocked || selectedIndices.includes(idx)) return;
    playClickSound();
    setSelectedIndices((prev) => [...prev, idx]);
  };

  const handleRemoveWord = (idx: number) => {
    if (isLocked) return;
    playClickSound();
    setSelectedIndices((prev) => prev.filter((item) => item !== idx));
  };

  const handleReset = () => {
    if (isLocked) return;
    playClickSound();
    setSelectedIndices([]);
  };

  const handleConfirm = () => {
    if (isLocked || selectedTokens.length !== words.length) return;
    const sentence = selectedTokens.map((t) => t.text).join(' ').trim();
    const isCorrect =
      sentence.toLowerCase() === question.answer.trim().toLowerCase();
    onSubmit(sentence, isCorrect);
  };

  return (
    <div className="space-y-3">
      {/* 위쪽 문장 조합 슬롯 */}
      <div className="cartoon-card-sm bg-[#FFF8E7] p-3 min-h-[76px] flex flex-wrap items-center gap-1.5">
        {selectedTokens.length === 0 ? (
          <span className="text-xs font-bold text-[#8E83A3] mx-auto">
            아래 단어 카드를 순서대로 터치해서 문장을 완성하세요!
          </span>
        ) : (
          selectedTokens.map((token) => (
            <button
              key={`picked-${token.idx}`}
              type="button"
              disabled={isLocked}
              onClick={() => handleRemoveWord(token.idx)}
              className="cartoon-btn bg-[#FFCF33] text-[#3D2314] px-3 py-1.5 text-sm font-extrabold"
            >
              {token.text}
            </button>
          ))
        )}
      </div>

      {/* 아래쪽 흩어진 단어 카드 풀 */}
      <div className="flex flex-wrap justify-center gap-2 py-1">
        {tokens.map((token) => {
          const isUsed = selectedIndices.includes(token.idx);
          return (
            <button
              key={`pool-${token.idx}`}
              type="button"
              disabled={isLocked || isUsed}
              onClick={() => handlePickWord(token.idx)}
              className={`cartoon-btn px-3.5 py-2 text-sm font-extrabold transition-opacity ${
                isUsed
                  ? 'bg-[#E5DFD0] text-transparent border-dashed shadow-none opacity-40 cursor-default'
                  : 'bg-[#FFFDF7] text-[#3D2314] hover:bg-[#E0F7FA]'
              }`}
            >
              {token.text}
            </button>
          );
        })}
      </div>

      {/* 다시 담기 & 정답 확인 버튼 */}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={isLocked || selectedTokens.length === 0}
          onClick={handleReset}
          className="cartoon-btn px-3.5 py-2.5 bg-[#FFFDF7] text-[#6B4630] text-xs font-extrabold flex items-center gap-1 disabled:opacity-50"
        >
          <RotateCcw className="w-4 h-4 stroke-[2.5]" />
          다시
        </button>
        <button
          type="button"
          disabled={isLocked || selectedTokens.length !== words.length}
          onClick={handleConfirm}
          className={`cartoon-btn flex-1 py-2.5 text-sm font-extrabold flex items-center justify-center gap-1.5 ${
            !isLocked && selectedTokens.length === words.length
              ? 'bg-[#52E082] text-[#3D2314]'
              : 'bg-[#E5DFD0] text-[#9A7E6A] cursor-not-allowed'
          }`}
        >
          <Check className="w-4 h-4 stroke-[3]" />
          문장 확인하기
        </button>
      </div>
    </div>
  );
}
