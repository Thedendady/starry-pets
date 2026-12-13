import { CheckCircle2, XCircle } from 'lucide-react';
import type { QuizQuestion } from '../../types/quiz';
import { MathQuestionVisual } from './MathVisuals';
import { AnalogClockSvg, VisualCountGrid } from './QuizVisuals';

interface QuizMultipleProps {
  question: QuizQuestion;
  selectedChoice: string | null;
  isLocked: boolean;
  onSelect: (choice: string) => void;
}

/**
 * 객관식 문제 UI (6~7세 큰 글씨 개편)
 * - 채점 전: 4개 보기 색상과 강조 수준을 동일한 중립 크림 톤으로 통일 (색 힌트 차단)
 * - 긴 한글 문장·영어 보기: 자동으로 1열 전환 + 줄바꿈
 * - 채점 후에만 초록(정답)/빨강(오답) + 체크/X 아이콘 표시
 */
export function QuizMultiple({
  question,
  selectedChoice,
  isLocked,
  onSelect,
}: QuizMultipleProps) {
  const choices = question.choices ?? [];
  const maxChoiceLen = choices.reduce((m, c) => Math.max(m, c.length), 0);
  const useSingleColumn = maxChoiceLen >= 8 || choices.length === 3;

  return (
    <div className="space-y-3">
      {question.visualCount && <VisualCountGrid visual={question.visualCount} />}
      {question.clockTime && <AnalogClockSvg time={question.clockTime} />}
      {question.mathVisual && <MathQuestionVisual visual={question.mathVisual} />}

      <div className={useSingleColumn ? 'grid grid-cols-1 gap-2.5' : 'grid grid-cols-2 gap-2.5'}>
        {choices.map((choice, idx) => {
          const isSelected = selectedChoice === choice;
          const isAnswer = choice === question.answer;

          // 채점 전에는 모든 보기가 동일한 중립 크림 톤
          let bgClass = 'bg-[#FFFDF7] text-[#2B180E] hover:bg-[#FFF6DE]';
          if (isLocked) {
            if (isAnswer) {
              bgClass = 'bg-[#7AF0A4] text-[#14532D] border-[#15803D]';
            } else if (isSelected && !isAnswer) {
              bgClass = 'bg-[#FECDD3] text-[#881337] border-[#BE123C]';
            } else {
              bgClass = 'bg-[#F3EFE6] text-[#7D6E60] opacity-75';
            }
          }

          return (
            <button
              key={`${question.id}-choice-${idx}`}
              type="button"
              disabled={isLocked}
              onClick={() => onSelect(choice)}
              className={`quiz-tile-btn min-h-[64px] px-4 py-3 flex items-center justify-center gap-2 text-center text-[20px] font-extrabold leading-snug break-keep ${bgClass}`}
            >
              {isLocked && isAnswer && (
                <CheckCircle2 className="w-6 h-6 shrink-0 text-[#14532D] stroke-[2.8]" />
              )}
              {isLocked && isSelected && !isAnswer && (
                <XCircle className="w-6 h-6 shrink-0 text-[#881337] stroke-[2.8]" />
              )}
              <span>{choice}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
