import type { QuizQuestion } from '../types/quiz';
import { shuffleArray } from './quizzes';

export type MathExpandedLevel = 1 | 2 | 3 | 4;
export type MathDomain = 'calc' | 'clock' | 'shape' | 'fraction' | 'word';

export const MATH_EXPANDED_LEVEL_META: Record<
  MathExpandedLevel,
  { label: string; desc: string }
> = {
  1: { label: '1단계 · 유치원', desc: '그림 세기 · 크기 비교 · 10 이하 덧뺄셈 · 모양 · 정시 시계' },
  2: { label: '2단계 · 7세·초1', desc: '두 자릿수 · 시계 · 도형 · 1/2과 1/4 분수' },
  3: { label: '3단계 · 초2~3', desc: '곱셈 · 입체도형 · 분수·소수 · 문장제' },
  4: { label: '4단계 · 초4~6', desc: '혼합 연산 · 소수 덧뺄셈 · 복합 문장제' },
};

const PET_NAMES = ['코기', '트리케라', '치즈냥', '모찌', '구름이', '티라노', '스피노'];

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function uniqueNumChoices(answer: number, spread = 5, allowDecimal = false): string[] {
  const set = new Set<string>([allowDecimal ? answer.toFixed(1) : String(answer)]);
  let guard = 0;
  while (set.size < 4 && guard < 40) {
    guard++;
    const delta = randInt(-spread, spread);
    if (delta === 0) continue;
    const val = allowDecimal
      ? Math.max(0.1, Number((answer + delta * 0.1).toFixed(1)))
      : Math.max(0, answer + delta);
    set.add(allowDecimal ? val.toFixed(1) : String(val));
  }
  return shuffleArray([...set]);
}

function makeClockQuestion(level: MathExpandedLevel): QuizQuestion {
  const hour = randInt(1, 12);
  const minute =
    level === 1
      ? 0 // 유치원 1단계: 정시(1시, 2시...)만 출제
      : level === 2
        ? [0, 30][randInt(0, 1)]
        : level === 3
          ? [0, 15, 30, 45][randInt(0, 3)]
          : randInt(0, 11) * 5;
  const sig = `math_clock_${level}_${hour}_${minute}`;
  const formatTime = (h: number, m: number) =>
    m === 0 ? `${h}시` : `${h}시 ${m}분`;
  const answer = formatTime(hour, minute);
  const choicesSet = new Set<string>([answer]);
  let guard = 0;
  while (choicesSet.size < 4 && guard < 30) {
    guard++;
    const h2 = ((hour - 1 + randInt(-3, 3) + 12) % 12) + 1;
    const m2 =
      level === 1
        ? 0
        : level === 2
          ? [0, 30][randInt(0, 1)]
          : [0, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55][randInt(0, 10)];
    choicesSet.add(formatTime(h2, m2));
  }
  return {
    id: sig,
    subject: 'math',
    grade: level,
    tier: level === 1 ? 1 : 2,
    type: 'multiple',
    areaKey: 'math_clock',
    prompt: level === 1 ? '지금은 몇 시일까요?' : '시계가 가리키는 시각을 골라요',
    clockTime: { hour, minute },
    choices: shuffleArray([...choicesSet]),
    answer,
    explanation: `짧은 바늘이 ${hour}을 가리키니 ${answer}이에요!`,
  };
}

const SHAPES_BY_LEVEL: Record<
  MathExpandedLevel,
  {
    shape: 'triangle' | 'square' | 'rectangle' | 'circle' | 'pentagon' | 'cube' | 'cylinder' | 'cone';
    name: string;
    hint: string;
  }[]
> = {
  1: [
    { shape: 'circle', name: '동그라미', hint: '둥글둥글 공 같은 모양' },
    { shape: 'triangle', name: '세모', hint: '뾰족한 곳이 3개인 모양' },
    { shape: 'square', name: '네모', hint: '반듯한 변이 4개인 모양' },
  ],
  2: [
    { shape: 'triangle', name: '삼각형', hint: '변 3개 · 꼭짓점 3개' },
    { shape: 'square', name: '정사각형', hint: '변 4개 · 네 변 길이 같음' },
    { shape: 'pentagon', name: '오각형', hint: '변 5개 · 꼭짓점 5개' },
    { shape: 'circle', name: '원', hint: '꼭짓점이 0개인 둥근 도형' },
  ],
  3: [
    { shape: 'cube', name: '정육면체', hint: '정사각형 면 6개로 이루어진 입체도형' },
    { shape: 'cylinder', name: '원기둥', hint: '위아래가 둥근 원 모양 기둥' },
    { shape: 'cone', name: '원뿔', hint: '밑면이 원이고 꼭대기가 뾰족한 입체' },
    { shape: 'pentagon', name: '오각형', hint: '변이 5개인 평면도형' },
  ],
  4: [
    { shape: 'cube', name: '정육면체', hint: '면 6개 · 꼭짓점 8개 · 모서리 12개' },
    { shape: 'cylinder', name: '원기둥', hint: '둥근 밑면이 2개인 기둥' },
    { shape: 'cone', name: '원뿔', hint: '뾰족한 꼭짓점이 1개인 입체' },
    { shape: 'rectangle', name: '직사각형', hint: '직각이 4개인 평면도형' },
  ],
};

function makeShapeQuestion(level: MathExpandedLevel): QuizQuestion {
  const pool = SHAPES_BY_LEVEL[level];
  const picked = pool[randInt(0, pool.length - 1)];
  if (level === 1) {
    return {
      id: `math_shape_1_${picked.shape}`,
      subject: 'math',
      grade: 1,
      tier: 1,
      type: 'multiple',
      areaKey: 'math_shape',
      prompt: '이 모양의 이름은 무엇일까요?',
      mathVisual: { kind: 'shape', shape: picked.shape },
      choices: shuffleArray(['동그라미', '세모', '네모']),
      answer: picked.name,
      explanation: `${picked.name}는 ${picked.hint}이에요!`,
    };
  }
  const allNames = ['삼각형', '정사각형', '직사각형', '원', '오각형', '정육면체', '원기둥', '원뿔'];
  const distractors = shuffleArray(allNames.filter((n) => n !== picked.name)).slice(0, 3);
  return {
    id: `math_shape_${level}_${picked.shape}`,
    subject: 'math',
    grade: level,
    tier: 1,
    type: 'multiple',
    areaKey: 'math_shape',
    prompt: '그림 속 도형의 이름은 무엇일까요?',
    mathVisual: { kind: 'shape', shape: picked.shape },
    choices: shuffleArray([picked.name, ...distractors]),
    answer: picked.name,
    explanation: `${picked.name}은(는) ${picked.hint}이에요!`,
  };
}

/** 유치원 1단계 전용: 그림 개수 세기(1~10) */
function makeKindergartenCountQuestion(): QuizQuestion {
  const items = [
    { icon: '🍎', name: '사과' },
    { icon: '⭐', name: '별' },
    { icon: '🍓', name: '딸기' },
    { icon: '🍪', name: '쿠키' },
    { icon: '🐶', name: '강아지' },
  ];
  const picked = items[randInt(0, items.length - 1)];
  const count = randInt(1, 10);
  return {
    id: `math_k1_cnt_${picked.name}_${count}`,
    subject: 'math',
    grade: 1,
    tier: 1,
    type: 'multiple',
    areaKey: 'math_calc',
    prompt: `${picked.name}는 모두 몇 개일까요?`,
    visualCount: { icon: picked.icon, count, label: picked.name },
    choices: uniqueNumChoices(count, 3),
    answer: String(count),
    explanation: `하나씩 세어 보면 모두 ${count}개예요!`,
  };
}

/** 유치원 1단계 전용: 어느 숫자가 더 클까요? */
function makeKindergartenCompareQuestion(): QuizQuestion {
  const a = randInt(1, 10);
  let b = randInt(1, 10);
  while (b === a) b = randInt(1, 10);
  const bigger = Math.max(a, b);
  return {
    id: `math_k1_big_${a}_${b}`,
    subject: 'math',
    grade: 1,
    tier: 1,
    type: 'multiple',
    areaKey: 'math_calc',
    prompt: '어느 숫자가 더 클까요?',
    mathVisual: {
      kind: 'compare',
      leftLabel: String(a),
      rightLabel: String(b),
      leftValue: a,
      rightValue: b,
    },
    choices: [String(a), String(b)],
    answer: String(bigger),
    explanation: `${a}와 ${b} 중에서 ${bigger}이(가) 더 커요!`,
  };
}

/** 유치원 1단계 전용: 합이 10 이하인 쉬운 그림 덧셈·뺄셈 */
function makeKindergartenEasyAddSub(): QuizQuestion {
  const isPlus = randInt(0, 1) === 1;
  const emoji = ['🍎', '⭐', '🍓', '🍪'][randInt(0, 3)];
  if (isPlus) {
    const a = randInt(1, 5);
    const b = randInt(1, 10 - a);
    const ans = a + b;
    return {
      id: `math_k1_add_${a}_${b}`,
      subject: 'math',
      grade: 1,
      tier: 1,
      type: 'multiple',
      areaKey: 'math_calc',
      prompt: '모두 몇 개일까요?',
      subPrompt: `${emoji.repeat(a)}  +  ${emoji.repeat(b)}`,
      choices: uniqueNumChoices(ans, 3),
      answer: String(ans),
      explanation: `${a} + ${b} = ${ans}개예요!`,
    };
  }
  const a = randInt(3, 9);
  const b = randInt(1, a - 1);
  const ans = a - b;
  return {
    id: `math_k1_sub_${a}_${b}`,
    subject: 'math',
    grade: 1,
    tier: 1,
    type: 'multiple',
    areaKey: 'math_calc',
    prompt: '몇 개가 남았을까요?',
    subPrompt: `${a} − ${b} = ?`,
    choices: uniqueNumChoices(ans, 3),
    answer: String(ans),
    explanation: `${a}에서 ${b}를 빼면 ${ans}개가 남아요!`,
  };
}

function makeFractionOrDecimalQuestion(level: MathExpandedLevel): QuizQuestion {
  if (level <= 2) {
    const den = level === 1 ? [2, 4][randInt(0, 1)] : [3, 4, 6][randInt(0, 2)];
    const num = randInt(1, den - 1);
    const ans = `${num}/${den}`;
    const cands = new Set<string>([ans, `${den - num}/${den}`, `1/${den + 1}`, `${Math.min(den, num + 1)}/${den}`]);
    while (cands.size < 4) cands.add(`${randInt(1, 5)}/${randInt(2, 6)}`);
    return {
      id: `math_frac_${level}_${num}_${den}`,
      subject: 'math',
      grade: level,
      tier: 2,
      type: 'multiple',
      areaKey: 'math_fraction',
      prompt: '색칠된 부분은 전체의 얼마일까요?',
      mathVisual: { kind: 'fraction', numerator: num, denominator: den, shape: level === 1 ? 'pizza' : 'bar' },
      choices: shuffleArray([...cands].slice(0, 4)),
      answer: ans,
      explanation: `전체 ${den}조각 중 ${num}조각이 색칠되어 ${ans}이에요!`,
    };
  }

  if (level === 3) {
    const tenths = randInt(1, 9);
    const dec = (tenths / 10).toFixed(1);
    return {
      id: `math_dec_3_${tenths}`,
      subject: 'math',
      grade: 3,
      tier: 2,
      type: 'multiple',
      areaKey: 'math_fraction',
      prompt: `10칸 중 ${tenths}칸이 채워졌어요. 소수로 어떻게 쓸까요?`,
      mathVisual: { kind: 'decimal', tenths },
      choices: uniqueNumChoices(Number(dec), 4, true),
      answer: dec,
      explanation: `10분의 ${tenths}은 소수로 ${dec}이에요!`,
    };
  }

  // 4단계: 소수 한 자리 덧셈/뺄셈
  const a = randInt(12, 55) / 10;
  const b = randInt(3, 28) / 10;
  const isPlus = randInt(0, 1) === 1;
  const res = isPlus ? Number((a + b).toFixed(1)) : Number(Math.max(0.1, a - b).toFixed(1));
  const opStr = isPlus ? '+' : '-';
  const left = isPlus ? a : Math.max(a, b);
  const right = isPlus ? b : Math.min(a, b);
  const exact = isPlus ? Number((left + right).toFixed(1)) : Number((left - right).toFixed(1));
  void res;
  return {
    id: `math_dec_4_${Math.round(left * 10)}_${isPlus ? 'p' : 'm'}_${Math.round(right * 10)}`,
    subject: 'math',
    grade: 4,
    tier: 3,
    type: 'multiple',
    areaKey: 'math_fraction',
    prompt: '소수 계산의 정답을 고르세요',
    subPrompt: `${left.toFixed(1)} ${opStr} ${right.toFixed(1)} = ?`,
    choices: uniqueNumChoices(exact, 6, true),
    answer: exact.toFixed(1),
    explanation: `소수점 자리를 맞춰 계산하면 ${exact.toFixed(1)}이에요!`,
  };
}

function makeCompareOrCalcQuestion(level: MathExpandedLevel): QuizQuestion {
  // 50% 확률로 크기 비교 저울(>, =, <), 50% 확률로 수식 빈칸 완성
  if (randInt(0, 1) === 0) {
    const a = level === 1 ? randInt(2, 9) : level === 2 ? randInt(10, 40) : randInt(20, 80);
    const b = level === 1 ? randInt(1, 5) : randInt(5, 25);
    const leftVal = a + b;
    const offset = [-4, 0, 4][randInt(0, 2)];
    const rightVal = Math.max(1, leftVal + offset);
    const ans = leftVal > rightVal ? '>' : leftVal < rightVal ? '<' : '=';
    return {
      id: `math_cmp_${level}_${a}_${b}_${rightVal}`,
      subject: 'math',
      grade: level,
      tier: 1,
      type: 'multiple',
      areaKey: 'math_calc',
      prompt: '저울 가운데 들어갈 알맞은 기호는?',
      mathVisual: {
        kind: 'compare',
        leftLabel: `${a} + ${b}`,
        rightLabel: `${rightVal}`,
        leftValue: leftVal,
        rightValue: rightVal,
      },
      choices: ['>', '=', '<'],
      answer: ans,
      explanation: `왼쪽은 ${leftVal}, 오른쪽은 ${rightVal}이므로 '${ans}'가 맞아요!`,
    };
  }

  // 수식 빈칸 완성하기
  if (level <= 2) {
    const x = level === 1 ? randInt(1, 8) : randInt(6, 25);
    const y = level === 1 ? randInt(1, 9 - x + 2) : randInt(4, 20);
    const sum = x + y;
    return {
      id: `math_calc_blank_${level}_${x}_${y}`,
      subject: 'math',
      grade: level,
      tier: 1,
      type: 'multiple',
      areaKey: 'math_calc',
      prompt: '빈칸(□)에 알맞은 숫자는?',
      subPrompt: `${x} + □ = ${sum}`,
      choices: uniqueNumChoices(y, 4),
      answer: String(y),
      explanation: `${sum} - ${x} = ${y}이므로 빈칸은 ${y}이에요!`,
    };
  }

  // 3~4단계: 곱셈/혼합 연산 빈칸
  const m1 = randInt(3, 9);
  const m2 = randInt(2, 9);
  const add = level === 4 ? randInt(3, 15) : 0;
  const total = m1 * m2 + add;
  return {
    id: `math_calc_mix_${level}_${m1}_${m2}_${add}`,
    subject: 'math',
    grade: level,
    tier: 2,
    type: 'multiple',
    areaKey: 'math_calc',
    prompt: '식을 계산한 정답은 무엇일까요?',
    subPrompt: level === 4 ? `${m1} × ${m2} + ${add} = ?` : `${m1} × ${m2} = ?`,
    choices: uniqueNumChoices(total, 8),
    answer: String(total),
    explanation:
      level === 4
        ? `${m1} × ${m2} = ${m1 * m2}에 ${add}을 더하면 ${total}이에요!`
        : `${m1} × ${m2} = ${total}이에요!`,
  };
}

function makePetWordQuestion(level: MathExpandedLevel): QuizQuestion {
  const pet = PET_NAMES[randInt(0, PET_NAMES.length - 1)];
  const items = [
    { name: '별사탕', emoji: '⭐' },
    { name: '딸기', emoji: '🍓' },
    { name: '쿠키', emoji: '🍪' },
    { name: '도토리', emoji: '🌰' },
  ];
  const item = items[randInt(0, items.length - 1)];
  const isPlus = randInt(0, 1) === 1;
  const a = level === 1 ? randInt(3, 8) : level === 2 ? randInt(10, 24) : randInt(15, 45);
  const b = level === 1 ? randInt(1, Math.min(5, a - 1)) : randInt(4, Math.min(18, a - 2));
  const ans = isPlus ? a + b : a - b;
  const prompt = isPlus
    ? `${pet}가 ${item.name} ${a}개를 가지고 있었어요. 친구에게 ${b}개를 더 받으면 모두 몇 개일까요?`
    : `${pet}가 ${item.name} ${a}개 중에서 ${b}개를 맛있게 먹었어요. 몇 개가 남았을까요?`;

  return {
    id: `math_word_${level}_${pet}_${isPlus ? 'p' : 'm'}_${a}_${b}`,
    subject: 'math',
    grade: level,
    tier: 2,
    type: 'multiple',
    areaKey: 'math_word',
    prompt,
    mathVisual: {
      kind: 'pet_story',
      petName: pet,
      emoji: item.emoji,
      countA: a,
      countB: b,
      op: isPlus ? '+' : '-',
    },
    choices: uniqueNumChoices(ans, 5),
    answer: `${ans}개`,
    explanation: `${a} ${isPlus ? '+' : '-'} ${b} = ${ans}개예요!`,
  };
}

/**
 * 확장 수학 5대 영역 × 4단계 동적 세트 생성기
 * - 동적 시그니처 키로 recentQuestionIds 중복 차단
 * - 학부모 [집중 연습 켜기] 취약 영역 비중 상향 지원
 */
export function buildExpandedMathSet(
  level: MathExpandedLevel,
  recentIds: string[] = [],
  focusedAreas: string[] = [],
  count = 10,
): QuizQuestion[] {
  const recentSet = new Set(recentIds);
  const used = new Set<string>();
  const out: QuizQuestion[] = [];

  // 1단계(유치원): 분수·소수·긴 문장제 완전 제외! 그림 세기·크기 비교·10 이하 덧뺄셈·동그라미/세모/네모·정시 시계만 출제
  const areaGenerators: { areaKey: string; gen: () => QuizQuestion }[] =
    level === 1
      ? [
          { areaKey: 'math_calc', gen: () => makeKindergartenCountQuestion() },
          { areaKey: 'math_calc', gen: () => makeKindergartenCompareQuestion() },
          { areaKey: 'math_calc', gen: () => makeKindergartenEasyAddSub() },
          { areaKey: 'math_shape', gen: () => makeShapeQuestion(1) },
          { areaKey: 'math_clock', gen: () => makeClockQuestion(1) },
        ]
      : [
          { areaKey: 'math_calc', gen: () => makeCompareOrCalcQuestion(level) },
          { areaKey: 'math_clock', gen: () => makeClockQuestion(level) },
          { areaKey: 'math_shape', gen: () => makeShapeQuestion(level) },
          { areaKey: 'math_fraction', gen: () => makeFractionOrDecimalQuestion(level) },
          { areaKey: 'math_word', gen: () => makePetWordQuestion(level) },
        ];

  // 집중 연습 영역이 있으면 큐에 가중 슬롯 추가
  const weighted: (() => QuizQuestion)[] = [];
  for (const ag of areaGenerators) {
    weighted.push(ag.gen, ag.gen);
    if (focusedAreas.includes(ag.areaKey)) {
      weighted.push(ag.gen, ag.gen);
    }
  }

  let guard = 0;
  while (out.length < count && guard < 120) {
    guard++;
    const gen = weighted[guard % weighted.length];
    const q = gen();
    if (used.has(q.id)) continue;
    if (recentSet.has(q.id) && guard < 70) continue;
    // choices에도 '개' 단위 맞추기 (문장제)
    if (q.areaKey === 'math_word' && q.choices) {
      q.choices = q.choices.map((c) => (c.endsWith('개') ? c : `${c}개`));
    }
    used.add(q.id);
    out.push(q);
  }

  return shuffleArray(out);
}
