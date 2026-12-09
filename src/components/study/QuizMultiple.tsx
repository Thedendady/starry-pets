import { CheckCircle2, XCircle } from 'lucide-react';
import type { QuizQuestion } from '../../types/quiz';
import { AnalogClockSvg, VisualCountGrid } from './QuizVisuals';

interface QuizMultipleProps {
  question: QuizQuestion;
  selectedChoice: string | null;
  isLocked: boolean;
  onSelect: (choice: string) => void;
}

/** 객관식 문제 전용 UI (2x2 대형 2D 카툰 보기 버튼 + 수 세기/아날로그 시계 지원) */
export function QuizMultiple({
  question,
  selectedChoice,
  isLocked,
  onSelect,
}: QuizMultipleProps) {
  const choices = question.choices ?? [];

  return (
    <div className="space-y-3">
      {/* 수학 1단계 수 세기 (한 줄 최대 5개 고정 줄바꿈) */}
      {question.visualCount && <VisualCountGrid visual={question.visualCount} />}

      {/* 수학 3단계 아날로그 시계 */}
      {question.clockTime && <AnalogClockSvg time={question.clockTime} />}

      {/* 2x2 대형 카툰 보기 버튼 */}
      <div className="grid grid-cols-2 gap-2.5">
        {choices.map((choice, idx) => {
          const isSelected = selectedChoice === choice;
          const isAnswer = choice === question.answer;

          let bgClass =
            'bg-gradient-to-b from-[#FFFDF9] to-[#FFF3D6] text-[#2B180E] hover:from-[#FFF8D6] hover:to-[#FFE899]';
          if (isLocked) {
            if (isAnswer) {
              bgClass = 'bg-gradient-to-b from-[#7AF0A4] to-[#48DB7D] text-[#14532D]';
            } else if (isSelected && !isAnswer) {
              bgClass = 'bg-gradient-to-b from-[#FECDD3] to-[#FDA4AF] text-[#881337]';
            } else {
              bgClass = 'bg-[#F3EFE6] text-[#9A7E6A] opacity-75';
            }
          }

          return (
            <button
              key={`${question.id}-choice-${idx}`}
              type="button"
              disabled={isLocked}
              onClick={() => onSelect(choice)}
              className={`quiz-tile-btn min-h-[68px] p-3 flex items-center justify-center gap-1.5 text-center text-sm sm:text-base font-extrabold leading-snug break-keep ${bgClass}`}
            >
              {isLocked && isAnswer && (
                <CheckCircle2 className="w-5 h-5 shrink-0 text-[#14532D] stroke-[2.8]" />
              )}
              {isLocked && isSelected && !isAnswer && (
                <XCircle className="w-5 h-5 shrink-0 text-[#881337] stroke-[2.8]" />
              )}
              <span>{choice}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
