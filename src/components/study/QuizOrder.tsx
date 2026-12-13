import { useEffect, useState } from 'react';
import { Check, Lightbulb, RotateCcw } from 'lucide-react';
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

/** 단어 순서 조합 & 영어 스펠링 알파벳 조립 공용 UI (큰 글씨 · 48px+ 터치) */
export function QuizOrder({ question, isLocked, onSubmit }: QuizOrderProps) {
  const words = question.orderWords ?? [];
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [hintLevel, setHintLevel] = useState(0);
  const [showMeaningHint, setShowMeaningHint] = useState(false);

  const isSpelling = question.englishMeta?.mode === 'spelling';

  useEffect(() => {
    setSelectedIndices([]);
    setHintLevel(0);
    setShowMeaningHint(false);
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

  const answerLetters = question.englishMeta?.word.split('') ?? [];

  return (
    <div className="space-y-3">
      {/* 스펠링 맞추기 전용 힌트 버튼 ([글자 힌트] · [뜻 보기]) */}
      {isSpelling && question.englishMeta && (
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            disabled={isLocked}
            onClick={() => {
              playClickSound();
              setHintLevel((v) => Math.min(answerLetters.length, v + 1));
            }}
            className="game-btn game-btn-secondary px-3 text-[16px] gap-1"
          >
            <Lightbulb className="w-4 h-4 text-[#D97706]" />
            글자 힌트
          </button>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setShowMeaningHint((v) => !v);
            }}
            className="game-btn game-btn-secondary px-3 text-[16px]"
          >
            {showMeaningHint ? `뜻: ${question.englishMeta.meaningKo}` : '뜻 보기'}
          </button>
          {hintLevel > 0 && (
            <span className="px-3 py-1 rounded-xl bg-[#FEF3C7] border border-[#3D2314] text-[18px] font-extrabold font-num text-[#92400E]">
              {answerLetters
                .map((ch, idx) => (idx < hintLevel ? ch : '_'))
                .join(' ')}
            </span>
          )}
        </div>
      )}

      {/* 조합 슬롯 */}
      <div className="kid-panel bg-[#FFF8E7] p-3.5 min-h-[82px] flex flex-wrap items-center justify-center gap-2">
        {selectedTokens.length === 0 ? (
          <span className="text-[17px] font-bold text-[#6B4630] text-center">
            {isSpelling
              ? '아래 알파벳을 순서대로 눌러 단어를 완성하세요'
              : '아래 낱말 카드를 순서대로 눌러 문장을 완성하세요'}
          </span>
        ) : (
          selectedTokens.map((token) => (
            <button
              key={`picked-${token.idx}`}
              type="button"
              disabled={isLocked}
              onClick={() => handleRemoveWord(token.idx)}
              className="game-btn game-btn-gold px-4 text-[22px] font-num"
            >
              {token.text}
            </button>
          ))
        )}
      </div>

      {/* 카드 풀 */}
      <div className="flex flex-wrap justify-center gap-2 py-1">
        {tokens.map((token) => {
          const isUsed = selectedIndices.includes(token.idx);
          return (
            <button
              key={`pool-${token.idx}`}
              type="button"
              disabled={isLocked || isUsed}
              onClick={() => handlePickWord(token.idx)}
              className={`game-btn px-4 text-[22px] font-num ${
                isUsed
                  ? 'bg-[#E5DFD0] text-transparent border-dashed opacity-35'
                  : 'game-btn-secondary'
              }`}
            >
              {token.text}
            </button>
          );
        })}
      </div>

      {/* 다시 담기 & 확인 버튼 */}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={isLocked || selectedTokens.length === 0}
          onClick={handleReset}
          className="game-btn game-btn-secondary px-4 text-[18px] gap-1"
        >
          <RotateCcw className="w-5 h-5" />
          다시
        </button>
        <button
          type="button"
          disabled={isLocked || selectedTokens.length !== words.length}
          onClick={handleConfirm}
          className={`game-btn flex-1 text-[19px] gap-1.5 ${
            !isLocked && selectedTokens.length === words.length
              ? 'game-btn-mint'
              : 'bg-[#E5DFD0] text-[#5C4F73]'
          }`}
        >
          <Check className="w-5 h-5 stroke-[3]" />
          정답 확인
        </button>
      </div>
    </div>
  );
}
