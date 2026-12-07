import { useEffect, useRef, useState } from 'react';
import { Check, Delete, Lightbulb } from 'lucide-react';
import type { QuizQuestion } from '../../types/quiz';
import { playClickSound } from '../../utils/sound';

interface QuizInputProps {
  question: QuizQuestion;
  isLocked: boolean;
  isKeyboardOpen?: boolean;
  onSubmit: (userAnswer: string, isCorrect: boolean) => void;
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'DEL', '0', 'OK'] as const;

/**
 * 초등 빈칸 철자/단답 입력형 UI
 * - 숫자 입력 문제: input readOnly + 앱 내장 숫자 키패드 (OS 가상 키보드 차단, 1화면 100% 표시)
 * - 영어/한글 주관식: 포커스 시 scrollIntoView 보정 + OS 키보드 활성 시 초압축 레이아웃
 */
export function QuizInput({
  question,
  isLocked,
  isKeyboardOpen = false,
  onSubmit,
}: QuizInputProps) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const isNumericOnly =
    question.inputMode === 'numeric' ||
    /^-?\d+(\.\d+)?$/.test(question.answer.trim());

  useEffect(() => {
    setValue('');
    if (!isNumericOnly) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
      return () => window.clearTimeout(timer);
    }
  }, [question.id, isNumericOnly]);

  const checkCorrect = (raw: string): boolean => {
    const normalized = raw.trim().toLowerCase();
    if (!normalized) return false;

    const candidates = [
      question.answer,
      ...(question.acceptableAnswers ?? []),
    ].map((a) => a.trim().toLowerCase());

    return candidates.includes(normalized);
  };

  const submitNow = (rawVal: string) => {
    if (isLocked || !rawVal.trim()) return;
    onSubmit(rawVal.trim(), checkCorrect(rawVal));
  };

  // 데스크톱 사용자를 위한 숫자 키패드 키보드 단축키 지원
  useEffect(() => {
    if (!isNumericOnly || isLocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        setValue((prev) => (prev.length < 10 ? prev + e.key : prev));
      } else if (e.key === 'Backspace') {
        setValue((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter') {
        setValue((prev) => {
          if (prev.trim()) submitNow(prev);
          return prev;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNumericOnly, isLocked, question.id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitNow(value);
  };

  const handleKeypadPress = (key: (typeof KEYPAD_KEYS)[number]) => {
    if (isLocked) return;
    playClickSound();
    if (key === 'DEL') {
      setValue((prev) => prev.slice(0, -1));
    } else if (key === 'OK') {
      submitNow(value);
    } else {
      setValue((prev) => (prev.length < 10 ? prev + key : prev));
    }
  };

  const charCount = question.answer.replace(/\s+/g, '').length;

  return (
    <form onSubmit={handleSubmit} className={isKeyboardOpen ? 'space-y-1.5' : 'space-y-2.5'}>
      {/* 글자 수 & 힌트 박스 (키보드 열림 시 초압축) */}
      <div
        className={`cartoon-card-sm bg-[#FFF8E7] ${
          isKeyboardOpen ? 'px-2.5 py-1.5 space-y-1' : 'p-2.5 space-y-1.5'
        }`}
      >
        <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5C4F73]">
          <span className="flex items-center gap-1 truncate">
            <Lightbulb className="w-3.5 h-3.5 text-[#FF924C] stroke-[2.5] shrink-0" />
            <span className="truncate">
              힌트: {question.inputHint ?? `${charCount}글자 입력`}
            </span>
          </span>
          <span className="cartoon-badge bg-[#FFFDF5] px-2 py-0.5 text-[10px] text-[#2B2338] shrink-0">
            {charCount}글자
          </span>
        </div>

        {/* 글자 수 미리보기 슬롯 (키보드 열림 시 숨겨 공간 확보) */}
        {!isKeyboardOpen && (
          <div className="flex items-center justify-center gap-1 flex-wrap">
            {Array.from({ length: Math.min(charCount, 10) }).map((_, idx) => {
              const ch = value.trim()[idx];
              return (
                <div
                  key={idx}
                  className="w-7 h-8 rounded-xl bg-[#FFFDF7] border-2 border-[#3D2314] border-b-[3px] flex items-center justify-center font-num text-sm font-extrabold text-[#3D2314]"
                >
                  {ch ?? ''}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 입력창 + 제출 버튼 */}
      <div className="flex gap-2">
        <input
          ref={inputRef}
          type="text"
          readOnly={isNumericOnly}
          inputMode={isNumericOnly ? 'none' : 'text'}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          disabled={isLocked}
          value={value}
          onFocus={() => {
            if (!isNumericOnly) {
              window.setTimeout(() => {
                inputRef.current?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'center',
                });
              }, 150);
            }
          }}
          onChange={(e) => {
            if (!isNumericOnly) setValue(e.target.value);
          }}
          placeholder={
            isNumericOnly ? '아래 숫자 패드로 입력하세요' : '정답을 입력하세요'
          }
          className={`flex-1 min-w-0 bg-[#FFFDF7] border-[3px] border-[#3D2314] border-b-[4px] rounded-2xl px-3 font-extrabold text-[#3D2314] placeholder:text-[#A88F7B] focus:outline-none focus:ring-4 focus:ring-[#4CC9F0]/40 disabled:bg-[#F3EFE6] ${
            isKeyboardOpen ? 'py-2 text-sm' : 'py-2.5 text-base'
          } ${isNumericOnly ? 'text-center font-num tracking-widest' : ''}`}
        />
        {!isNumericOnly && (
          <button
            type="submit"
            disabled={isLocked || !value.trim()}
            className={`cartoon-btn px-4 text-sm font-extrabold flex items-center gap-1 shrink-0 ${
              isKeyboardOpen ? 'py-2' : 'py-2.5'
            } ${
              !isLocked && value.trim()
                ? 'bg-[#52E082] text-[#3D2314]'
                : 'bg-[#E5DFD0] text-[#9A7E6A] cursor-not-allowed'
            }`}
          >
            <Check className="w-4 h-4 stroke-[3]" />
            확인
          </button>
        )}
      </div>

      {/* 숫자 문제 전용 앱 내장 숫자 키패드 (OS 가상 키보드 불필요, 1화면 100% 표시) */}
      {isNumericOnly && !isLocked && (
        <div className="grid grid-cols-3 gap-1.5 pt-0.5">
          {KEYPAD_KEYS.map((key) => {
            const isOk = key === 'OK';
            const isDel = key === 'DEL';
            const disabled = isOk && !value.trim();
            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => handleKeypadPress(key)}
                className={`cartoon-btn py-2.5 text-base font-extrabold font-num flex items-center justify-center gap-1 ${
                  isOk
                    ? disabled
                      ? 'bg-[#E5DFD0] text-[#9A7E6A] cursor-not-allowed'
                      : 'bg-[#52E082] text-[#3D2314]'
                    : isDel
                      ? 'bg-[#FFE4E6] text-[#BE123C]'
                      : 'bg-[#FFFDF7] text-[#3D2314]'
                }`}
              >
                {isDel ? (
                  <>
                    <Delete className="w-4 h-4 stroke-[2.6]" />
                    <span className="text-xs">지우기</span>
                  </>
                ) : isOk ? (
                  <>
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span className="text-xs">확인</span>
                  </>
                ) : (
                  key
                )}
              </button>
            );
          })}
        </div>
      )}
    </form>
  );
}
