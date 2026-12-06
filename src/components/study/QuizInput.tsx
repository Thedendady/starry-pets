import { useEffect, useRef, useState } from 'react';
import { Check, Lightbulb } from 'lucide-react';
import type { QuizQuestion } from '../../types/quiz';

interface QuizInputProps {
  question: QuizQuestion;
  isLocked: boolean;
  onSubmit: (userAnswer: string, isCorrect: boolean) => void;
}

/** 초등 4~6학년 빈칸 철자/단답 입력형 전용 UI */
export function QuizInput({ question, isLocked, onSubmit }: QuizInputProps) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValue('');
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [question.id]);

  const checkCorrect = (raw: string): boolean => {
    const normalized = raw.trim().toLowerCase();
    if (!normalized) return false;

    const candidates = [
      question.answer,
      ...(question.acceptableAnswers ?? []),
    ].map((a) => a.trim().toLowerCase());

    return candidates.includes(normalized);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked || !value.trim()) return;
    onSubmit(value.trim(), checkCorrect(value));
  };

  const charCount = question.answer.replace(/\s+/g, '').length;

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* 글자 수 & 힌트 박스 */}
      <div className="cartoon-card-sm bg-[#FFF8E7] p-3 space-y-2">
        <div className="flex items-center justify-between text-xs font-extrabold text-[#5C4F73]">
          <span className="flex items-center gap-1">
            <Lightbulb className="w-4 h-4 text-[#FF924C] stroke-[2.5]" />
            힌트: {question.inputHint ?? `${charCount}글자 입력`}
          </span>
          <span className="cartoon-badge bg-[#FFFDF5] px-2 py-0.5 text-[11px] text-[#2B2338]">
            {charCount}글자
          </span>
        </div>

        {/* 글자 수 미리보기 슬롯 */}
        <div className="flex items-center justify-center gap-1.5 flex-wrap pt-0.5">
          {Array.from({ length: Math.min(charCount, 10) }).map((_, idx) => {
            const ch = value.trim()[idx];
            return (
              <div
                key={idx}
                className="w-8 h-9 rounded-xl bg-[#FFFDF7] border-[2.5px] border-[#3D2314] border-b-[4px] flex items-center justify-center font-num text-sm font-extrabold text-[#3D2314]"
              >
                {ch ?? ''}
              </div>
            );
          })}
        </div>
      </div>

      {/* 입력창 + 확인 버튼 */}
      <div className="flex gap-2">
        <input
          ref={inputRef}
          type="text"
          inputMode={question.inputMode === 'numeric' ? 'decimal' : 'text'}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          disabled={isLocked}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={
            question.inputMode === 'numeric'
              ? '숫자를 입력하세요'
              : '정답을 입력하세요'
          }
          className="flex-1 min-w-0 bg-[#FFFDF7] border-[3px] border-[#3D2314] border-b-[5px] rounded-2xl px-3.5 py-3 text-base font-extrabold text-[#3D2314] placeholder:text-[#A88F7B] focus:outline-none focus:ring-4 focus:ring-[#4CC9F0]/40 disabled:bg-[#F3EFE6]"
        />
        <button
          type="submit"
          disabled={isLocked || !value.trim()}
          className={`cartoon-btn px-4 py-3 text-sm font-extrabold flex items-center gap-1 shrink-0 ${
            !isLocked && value.trim()
              ? 'bg-[#52E082] text-[#3D2314]'
              : 'bg-[#E5DFD0] text-[#9A7E6A] cursor-not-allowed'
          }`}
        >
          <Check className="w-4 h-4 stroke-[3]" />
          확인
        </button>
      </div>
    </form>
  );
}
