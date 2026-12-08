import type { StudyGradeLevel, StudySubject } from '../../types/game';
import type { QuizQuestion, QuizTier } from '../../types/quiz';
import { ENGLISH_QUIZZES } from './english';
import { KOREAN_QUIZZES } from './korean';
import { MATH_QUIZZES } from './math';

export const QUIZ_BANK: Record<StudySubject, QuizQuestion[]> = {
  english: ENGLISH_QUIZZES,
  math: MATH_QUIZZES,
  korean: KOREAN_QUIZZES,
};

const QUIZ_BY_ID: Map<string, QuizQuestion> = new Map(
  [...ENGLISH_QUIZZES, ...MATH_QUIZZES, ...KOREAN_QUIZZES].map((q) => [q.id, q]),
);

/** 문제 ID로 원본 퀴즈 객체 O(1) 조회 (이어하기 및 다음 날 오답 복습 복원용) */
export function getQuestionById(id: string): QuizQuestion | undefined {
  return QUIZ_BY_ID.get(id);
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

/** 특정 tier에서 미풀이 문제를 최우선으로 count개 추출 */
function pickByTierPrioritizingUnsolved(
  pool: QuizQuestion[],
  tier: QuizTier,
  count: number,
  solvedIds: Record<string, true>,
  usedIds: Set<string>,
): QuizQuestion[] {
  const tierPool = pool.filter((q) => q.tier === tier && !usedIds.has(q.id));
  const unsolved = shuffleArray(tierPool.filter((q) => !solvedIds[q.id]));
  const solved = shuffleArray(tierPool.filter((q) => Boolean(solvedIds[q.id])));
  const ordered = [...unsolved, ...solved].slice(0, count);
  for (const q of ordered) usedIds.add(q.id);
  return ordered;
}

/**
 * V5 10문제 세트 출제 로직
 * - 단계 내 세부 난이도 7:2:1 혼합 출제 (tier 1 기초 7문제 + tier 2 응용 2문제 + tier 3 심화 1문제)
 * - 각 세부 등급 내에서 아직 안 푼 고유 문제를 최우선으로 출제
 * - 객관식 보기 및 순서 조합 조각 매번 자동 셔플
 */
export function buildQuizSet(
  subject: StudySubject,
  grade: StudyGradeLevel,
  solvedIds: Record<string, true> = {},
  count = 10,
): QuizQuestion[] {
  const pool = QUIZ_BANK[subject].filter((q) => q.grade === grade);
  const usedIds = new Set<string>();

  const t1Count = Math.round(count * 0.7); // 7
  const t2Count = Math.round(count * 0.2); // 2
  const t3Count = Math.max(0, count - t1Count - t2Count); // 1

  const picked: QuizQuestion[] = [
    ...pickByTierPrioritizingUnsolved(pool, 1, t1Count, solvedIds, usedIds),
    ...pickByTierPrioritizingUnsolved(pool, 2, t2Count, solvedIds, usedIds),
    ...pickByTierPrioritizingUnsolved(pool, 3, t3Count, solvedIds, usedIds),
  ];

  // 혹시 특정 tier가 부족하면 남은 풀에서 미풀이 우선 보충
  if (picked.length < count) {
    const rest = pool.filter((q) => !usedIds.has(q.id));
    const unsolvedRest = shuffleArray(rest.filter((q) => !solvedIds[q.id]));
    const solvedRest = shuffleArray(rest.filter((q) => Boolean(solvedIds[q.id])));
    picked.push(...[...unsolvedRest, ...solvedRest].slice(0, count - picked.length));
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
