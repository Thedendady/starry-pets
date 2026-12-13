import type { StudyGradeLevel, StudySubject } from './game';

/** 퀴즈 문제 유형 */
export type QuizType = 'multiple' | 'input' | 'order';

/** 수학 1단계 수 세기 시각 아이콘 정보 */
export interface QuizVisualCount {
  icon: string;
  count: number;
  label?: string;
}

/** 수학 3단계 아날로그 시계 정보 */
export interface QuizClockTime {
  hour: number;
  minute: number;
}

/** 단계 내 세부 난이도 등급 (1=기초/하, 2=응용/중, 3=심화/상) */
export type QuizTier = 1 | 2 | 3;

/** 공통 퀴즈 문제 인터페이스 */
export interface QuizQuestion {
  id: string;
  subject: StudySubject;
  grade: StudyGradeLevel;
  /** 단계 내 세부 난이도 (7:2:1 혼합 출제 기준) */
  tier: QuizTier;
  type: QuizType;
  /** 메인 질문 텍스트 */
  prompt: string;
  /** 보조 제시문, 이모지 힌트 또는 예문 */
  subPrompt?: string;
  /** TTS로 읽어줄 텍스트 */
  ttsText?: string;
  /** 영어는 재도전 중에도 제출 전 대본만 허용한다. */
  englishAudio?: { before: string | null; after: string; pronunciation?: string };
  /** TTS 언어 */
  ttsLang?: 'en-US' | 'ko-KR';
  /** 객관식 보기 (4개) */
  choices?: string[];
  /** 정답 문자열 (order 유형은 공백으로 이어진 완성 문장) */
  answer: string;
  /** 단답 입력형 추가 허용 정답 */
  acceptableAnswers?: string[];
  /** 입력형 힌트 */
  inputHint?: string;
  /** 모바일 가상 키보드 타입 */
  inputMode?: 'text' | 'numeric';
  /** 단어 순서 조합형 조각 목록 */
  orderWords?: string[];
  /** 수학 1단계 수 세기 아이콘 */
  visualCount?: QuizVisualCount;
  /** 수학 3단계 아날로그 시계 */
  clockTime?: QuizClockTime;
  /** 확장 영역 키 (부모 주간 리포트 취약 영역 집계 및 집중 연습용) */
  areaKey?: string;
  /** 확장 SVG 시각 자료 (도형·분수·소수·비교 저울·문장제) */
  mathVisual?:
    | { kind: 'shape'; shape: 'triangle' | 'square' | 'rectangle' | 'circle' | 'pentagon' | 'cube' | 'cylinder' | 'cone' }
    | { kind: 'fraction'; numerator: number; denominator: number; shape?: 'pizza' | 'bar' }
    | { kind: 'decimal'; tenths: number; label?: string }
    | { kind: 'compare'; leftLabel: string; rightLabel: string; leftValue: number; rightValue: number }
    | { kind: 'pet_story'; petName: string; emoji: string; countA: number; countB: number; op: '+' | '-' };
  /** 영어 파닉스/스펠링 확장 메타 */
  englishMeta?: {
    mode: 'definition' | 'blank' | 'meaning' | 'spelling';
    word: string;
    phonicsChunks?: string[];
    emoji?: string;
    meaningKo: string;
    definitionEn: string;
    exampleEn: string;
    exampleKo: string;
  };
  /** 오답 시 즉시 표시되는 짧은 해설 */
  explanation: string;
}

/** 학년 단계 메타 정보 */
export const STUDY_GRADE_LABELS: Record<
  StudyGradeLevel,
  { short: string; full: string }
> = {
  1: { short: '1단계', full: '1단계 · 유치원' },
  2: { short: '2단계', full: '2단계 · 초등 1학년' },
  3: { short: '3단계', full: '3단계 · 초등 2학년' },
  4: { short: '4단계', full: '4단계 · 초등 3~4학년' },
  5: { short: '5단계', full: '5단계 · 초등 5학년' },
  6: { short: '6단계', full: '6단계 · 초등 6학년' },
};
