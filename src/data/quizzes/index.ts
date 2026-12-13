import type { StudyGradeLevel, StudySubject } from '../../types/game';
import type { QuizQuestion, QuizTier } from '../../types/quiz';
import { ENGLISH_QUIZZES } from './english';
import { KOREAN_QUIZZES } from './korean';
import { MATH_QUIZZES } from './math';
import { getPhonicsQuestionById } from '../englishPhonics';
import { getKoreanExpandedQuestionById } from '../koreanExpanded';
import { inferAreaKeyFromQuestion } from '../studyAreas';

export const QUIZ_BANK: Record<StudySubject, QuizQuestion[]> = {
  english: ENGLISH_QUIZZES,
  math: MATH_QUIZZES,
  korean: KOREAN_QUIZZES,
};

const QUIZ_BY_ID: Map<string, QuizQuestion> = new Map(
  [...ENGLISH_QUIZZES, ...MATH_QUIZZES, ...KOREAN_QUIZZES].map((q) => [q.id, q]),
);

/** 문제 ID로 원본 퀴즈 객체 O(1) 조회 (이어하기 및 망각 곡선 복습 복원용) */
export function getQuestionById(id: string): QuizQuestion | undefined {
  return (
    QUIZ_BY_ID.get(id) ??
    getPhonicsQuestionById(id) ??
    getKoreanExpandedQuestionById(id)
  );
}

/** Fisher-Yates 셔플 */
export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface BuildQuizSetOptions {
  /** 최근 푼 문제 고유 키 큐 (최대 60개, 새 세트에서 직전 출제 제외) */
  recentQuestionIds?: string[];
  /** 복습/오답 대상 문제 ID 목록 (20% 슬롯 우선 배정) */
  dueWrongIds?: string[];
  /** 학부모 [집중 연습 켜기] 취약 영역 키 목록 */
  focusedWeakAreas?: string[];
}

/** 특정 tier에서 최근 출제를 제외한 미풀이 문제를 최우선으로 추출 */
function pickByTierPrioritizingUnsolved(
  pool: QuizQuestion[],
  tier: QuizTier,
  count: number,
  solvedIds: Record<string, true>,
  usedIds: Set<string>,
  recentSet: Set<string>,
): QuizQuestion[] {
  const tierPool = pool.filter((q) => q.tier === tier && !usedIds.has(q.id));
  const freshUnsolved = shuffleArray(
    tierPool.filter((q) => !solvedIds[q.id] && !recentSet.has(q.id)),
  );
  const freshSolved = shuffleArray(
    tierPool.filter((q) => Boolean(solvedIds[q.id]) && !recentSet.has(q.id)),
  );
  const recentFallback = shuffleArray(tierPool.filter((q) => recentSet.has(q.id)));
  const ordered = [...freshUnsolved, ...freshSolved, ...recentFallback].slice(0, count);
  for (const q of ordered) usedIds.add(q.id);
  return ordered;
}

/**
 * V14 10문제 세트 출제 로직 (중복 출제 방지 + 70% 신규 / 20% 오답·복습 / 10% 오래전 맞힌 문제)
 * - 하위 호환 유지: options 없이 호출 시 기존과 동일하게 동작
 */
export function buildQuizSet(
  subject: StudySubject,
  grade: StudyGradeLevel,
  solvedIds: Record<string, true> = {},
  count = 10,
  options: BuildQuizSetOptions = {},
): QuizQuestion[] {
  const pool = QUIZ_BANK[subject].filter((q) => q.grade === grade);
  const recentSet = new Set(options.recentQuestionIds ?? []);
  const dueWrongSet = new Set(options.dueWrongIds ?? []);
  const focusedSet = new Set(options.focusedWeakAreas ?? []);
  const usedIds = new Set<string>();
  const picked: QuizQuestion[] = [];

  // 1) 복습/오답 슬롯 (최대 20% = 2문제)
  const reviewTarget = Math.round(count * 0.2);
  const reviewCandidates = shuffleArray(
    pool.filter((q) => dueWrongSet.has(q.id) && !recentSet.has(q.id)),
  );
  for (const q of reviewCandidates.slice(0, reviewTarget)) {
    usedIds.add(q.id);
    picked.push(q);
  }

  // 2) 오래전 맞힌 문제 복습 슬롯 (최대 10% = 1문제)
  const oldSolvedTarget = Math.max(0, Math.round(count * 0.1));
  const oldSolvedPool = shuffleArray(
    pool.filter((q) => Boolean(solvedIds[q.id]) && !recentSet.has(q.id) && !usedIds.has(q.id)),
  );
  for (const q of oldSolvedPool.slice(0, oldSolvedTarget)) {
    usedIds.add(q.id);
    picked.push(q);
  }

  // 3) 학부모 집중 연습 영역 우선 가중 (해당 과목 집중 영역이 켜진 경우)
  if (focusedSet.size > 0) {
    const focusedPool = shuffleArray(
      pool.filter(
        (q) =>
          !usedIds.has(q.id) &&
          !recentSet.has(q.id) &&
          focusedSet.has(inferAreaKeyFromQuestion(q.id, q.subject, q.areaKey)),
      ),
    );
    for (const q of focusedPool.slice(0, Math.min(3, count - picked.length))) {
      usedIds.add(q.id);
      picked.push(q);
    }
  }

  // 4) 미출제 신규 문제 중심 7:2:1 세부 난이도 채우기
  const remain = Math.max(0, count - picked.length);
  const t1Count = Math.round(remain * 0.7);
  const t2Count = Math.round(remain * 0.2);
  const t3Count = Math.max(0, remain - t1Count - t2Count);

  picked.push(
    ...pickByTierPrioritizingUnsolved(pool, 1, t1Count, solvedIds, usedIds, recentSet),
    ...pickByTierPrioritizingUnsolved(pool, 2, t2Count, solvedIds, usedIds, recentSet),
    ...pickByTierPrioritizingUnsolved(pool, 3, t3Count, solvedIds, usedIds, recentSet),
  );

  // 5) 부족분 보충
  if (picked.length < count) {
    const rest = pool.filter((q) => !usedIds.has(q.id));
    const freshRest = shuffleArray(rest.filter((q) => !recentSet.has(q.id)));
    const fallbackRest = shuffleArray(rest.filter((q) => recentSet.has(q.id)));
    picked.push(...[...freshRest, ...fallbackRest].slice(0, count - picked.length));
  }

  return shuffleArray(picked).map((q) => ({
    ...q,
    choices: q.choices ? shuffleArray(q.choices) : undefined,
    orderWords: q.orderWords ? shuffleArray(q.orderWords) : undefined,
  }));
}

/** 특정 과목·단계에서 풀이 완료한 고유 문제 수 조회 */
export function countUniqueSolvedInStage(
  subject: StudySubject,
  grade: StudyGradeLevel,
  solvedIds: Record<string, true>,
): number {
  const prefix =
    subject === 'english'
      ? `eng_${grade}_`
      : subject === 'math'
        ? `math_${grade}_`
        : `kor_${grade}_`;
  return Object.keys(solvedIds).filter((id) => id.startsWith(prefix)).length;
}
