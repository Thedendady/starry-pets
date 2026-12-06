import type { StudyGradeLevel } from '../../types/game';
import type {
  QuizClockTime,
  QuizQuestion,
  QuizTier,
  QuizVisualCount,
} from '../../types/quiz';

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

function makeChoices(correct: number, deltas: number[], suffix = ''): [string, string, string, string] {
  const set = new Set<number>([correct]);
  for (const d of deltas) {
    const v = correct + d;
    if (v > 0 && !set.has(v)) set.add(v);
    if (set.size === 4) break;
  }
  let extra = 1;
  while (set.size < 4) {
    if (!set.has(correct + extra)) set.add(correct + extra);
    extra++;
  }
  const arr = [...set].slice(0, 4).map((v) => `${v}${suffix}`);
  return [arr[0], arr[1], arr[2], arr[3]];
}

function gcd(a: number, b: number): number {
  let x = a;
  let y = b;
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function lcm(a: number, b: number): number {
  return (a * b) / gcd(a, b);
}

/** 1단계(유치원) 100문제: 10 이하 수 세기(70: tier1), 크기 비교(20: tier2), 전후·규칙 수(10: tier3) */
function buildMathGrade1(): QuizQuestion[] {
  const list: QuizQuestion[] = [];
  const icons = [
    { icon: '🍎', label: '사과', unit: '개' },
    { icon: '⭐', label: '별', unit: '개' },
    { icon: '🍓', label: '딸기', unit: '개' },
    { icon: '🐥', label: '병아리', unit: '마리' },
    { icon: '🌸', label: '꽃', unit: '송이' },
    { icon: '🍌', label: '바나나', unit: '개' },
    { icon: '🍬', label: '사탕', unit: '개' },
    { icon: '🐶', label: '강아지', unit: '마리' },
    { icon: '🎈', label: '풍선', unit: '개' },
    { icon: '🍪', label: '쿠키', unit: '개' },
  ];

  // Tier 1 (70문제): 1~10 수 세기 (visualCount, 한 줄 최대 5개 고정 줄바꿈)
  for (let i = 0; i < 70; i++) {
    const item = icons[i % icons.length];
    const count = (i % 10) + 1;
    const visualCount: QuizVisualCount = { icon: item.icon, count, label: item.label };
    list.push({
      id: `math_1_${pad3(i + 1)}`,
      subject: 'math',
      grade: 1,
      tier: 1,
      type: 'multiple',
      prompt: `${item.label}이(가) 모두 몇 ${item.unit}일까요?`,
      visualCount,
      choices: makeChoices(count, [1, -1, 2, -2, 3], item.unit),
      answer: `${count}${item.unit}`,
      explanation: `하나씩 천천히 세어 보면 모두 ${count}${item.unit}예요!`,
    });
  }

  // Tier 2 (20문제): 크기 비교 (가장 큰 수 / 가장 작은 수)
  for (let i = 0; i < 20; i++) {
    const askLargest = i % 2 === 0;
    const base = (i % 6) + 1;
    const nums = [base, base + 1, base + 3, Math.min(10, base + 4)];
    const ans = askLargest ? Math.max(...nums) : Math.min(...nums);
    list.push({
      id: `math_1_${pad3(71 + i)}`,
      subject: 'math',
      grade: 1,
      tier: 2,
      type: 'multiple',
      prompt: askLargest ? '다음 중 가장 큰 숫자는 무엇일까요?' : '다음 중 가장 작은 숫자는 무엇일까요?',
      subPrompt: '숫자 크기 비교',
      choices: [String(nums[0]), String(nums[1]), String(nums[2]), String(nums[3])],
      answer: String(ans),
      explanation: `${nums.join(', ')} 중에서 ${askLargest ? '가장 큰' : '가장 작은'} 수는 ${ans}이에요.`,
    });
  }

  // Tier 3 (10문제): 1 큰 수 / 1 작은 수 / 사이 수
  for (let i = 0; i < 10; i++) {
    const mode = i % 3;
    const n = (i % 7) + 2;
    if (mode === 0) {
      list.push({
        id: `math_1_${pad3(91 + i)}`,
        subject: 'math',
        grade: 1,
        tier: 3,
        type: 'multiple',
        prompt: `${n}보다 1 더 큰 수는 무엇일까요?`,
        subPrompt: `${n} + 1 = ?`,
        choices: makeChoices(n + 1, [-1, 1, 2, -2]),
        answer: String(n + 1),
        explanation: `${n} 다음 숫자는 ${n + 1}이에요.`,
      });
    } else if (mode === 1) {
      list.push({
        id: `math_1_${pad3(91 + i)}`,
        subject: 'math',
        grade: 1,
        tier: 3,
        type: 'multiple',
        prompt: `${n + 1}보다 1 더 작은 수는 무엇일까요?`,
        subPrompt: `${n + 1} - 1 = ?`,
        choices: makeChoices(n, [1, -1, 2, 3]),
        answer: String(n),
        explanation: `${n + 1} 바로 앞 숫자는 ${n}이에요.`,
      });
    } else {
      list.push({
        id: `math_1_${pad3(91 + i)}`,
        subject: 'math',
        grade: 1,
        tier: 3,
        type: 'multiple',
        prompt: `${n - 1}과 ${n + 1} 사이에 있는 숫자는?`,
        subPrompt: `${n - 1}, ( ? ), ${n + 1}`,
        choices: makeChoices(n, [-1, 1, 2, 3]),
        answer: String(n),
        explanation: `${n - 1}, ${n}, ${n + 1} 순서이므로 ${n}이에요.`,
      });
    }
  }
  return list;
}

/** 2단계(초1) 100문제: 받아올림/내림 없는 덧셈·뺄셈 (70: tier1, 20: tier2, 10: tier3) */
function buildMathGrade2(): QuizQuestion[] {
  const list: QuizQuestion[] = [];

  // Tier 1 (70문제): 한 자리 + 한 자리 / 두 자리 ± 한 자리 (받아올림·내림 없음)
  for (let i = 0; i < 70; i++) {
    const isAdd = i % 2 === 0;
    const tens = Math.floor(i / 14) * 10; // 0, 10, 20, 30, 40
    if (isAdd) {
      const a1 = (i % 5) + 1;
      const b1 = ((i * 3) % (9 - a1)) + 1;
      const a = tens + a1;
      const ans = a + b1;
      list.push({
        id: `math_2_${pad3(i + 1)}`,
        subject: 'math',
        grade: 2,
        tier: 1,
        type: 'multiple',
        prompt: `${a} + ${b1} = ?`,
        choices: makeChoices(ans, [1, -1, 2, 10]),
        answer: String(ans),
        explanation: `${a}에 ${b1}을(를) 더하면 ${ans}이에요.`,
      });
    } else {
      const a1 = (i % 5) + 4; // 4~8
      const b1 = (i % (a1 - 1)) + 1;
      const a = tens + a1;
      const ans = a - b1;
      list.push({
        id: `math_2_${pad3(i + 1)}`,
        subject: 'math',
        grade: 2,
        tier: 1,
        type: 'multiple',
        prompt: `${a} - ${b1} = ?`,
        choices: makeChoices(ans, [1, -1, 2, 3]),
        answer: String(ans),
        explanation: `${a}에서 ${b1}을(를) 빼면 ${ans}이에요.`,
      });
    }
  }

  // Tier 2 (20문제): 두 자리 ± 두 자리 (받아올림·내림 없음)
  for (let i = 0; i < 20; i++) {
    const isAdd = i % 2 === 0;
    if (isAdd) {
      const t1 = (i % 4) + 1;
      const t2 = ((i + 1) % 4) + 1;
      const o1 = (i % 4) + 1;
      const o2 = ((i + 2) % (9 - o1)) + 1;
      const a = t1 * 10 + o1;
      const b = t2 * 10 + o2;
      const ans = a + b;
      list.push({
        id: `math_2_${pad3(71 + i)}`,
        subject: 'math',
        grade: 2,
        tier: 2,
        type: 'multiple',
        prompt: `${a} + ${b} = ?`,
        choices: makeChoices(ans, [1, -1, 10, -10]),
        answer: String(ans),
        explanation: `십의 자리 ${t1}+${t2}=${t1 + t2}, 일의 자리 ${o1}+${o2}=${o1 + o2} → ${ans}이에요.`,
      });
    } else {
      const t1 = (i % 4) + 5; // 5~8
      const t2 = (i % 3) + 1; // 1~3
      const o1 = (i % 4) + 5; // 5~8
      const o2 = (i % 4) + 1; // 1~4
      const a = t1 * 10 + o1;
      const b = t2 * 10 + o2;
      const ans = a - b;
      list.push({
        id: `math_2_${pad3(71 + i)}`,
        subject: 'math',
        grade: 2,
        tier: 2,
        type: 'multiple',
        prompt: `${a} - ${b} = ?`,
        choices: makeChoices(ans, [1, -1, 10, -10]),
        answer: String(ans),
        explanation: `십의 자리 ${t1}-${t2}=${t1 - t2}, 일의 자리 ${o1}-${o2}=${o1 - o2} → ${ans}이에요.`,
      });
    }
  }

  // Tier 3 (10문제): 문장제 응용
  const wordTemplates = [
    { item: '사탕', unit: '개' },
    { item: '연필', unit: '자루' },
    { item: '스티커', unit: '장' },
    { item: '구슬', unit: '개' },
    { item: '책', unit: '권' },
  ];
  for (let i = 0; i < 10; i++) {
    const wt = wordTemplates[i % wordTemplates.length];
    const isAdd = i % 2 === 0;
    const a = 21 + (i % 4) * 11;
    const b = 12 + (i % 3) * 2;
    const ans = isAdd ? a + b : a - b;
    list.push({
      id: `math_2_${pad3(91 + i)}`,
      subject: 'math',
      grade: 2,
      tier: 3,
      type: 'multiple',
      prompt: isAdd
        ? `${wt.item} ${a}${wt.unit}에 ${b}${wt.unit}을(를) 더 모았어요. 모두 몇 ${wt.unit}일까요?`
        : `${wt.item} ${a}${wt.unit} 중 ${b}${wt.unit}을(를) 친구에게 주었어요. 몇 ${wt.unit} 남았나요?`,
      choices: makeChoices(ans, [1, -1, 2, 10], wt.unit),
      answer: `${ans}${wt.unit}`,
      explanation: `${a} ${isAdd ? '+' : '-'} ${b} = ${ans}${wt.unit}예요.`,
    });
  }

  return list;
}

/** 3단계(초2) 100문제: 구구단(60: tier1) + 아날로그 시계(20: tier1/2) + 평면도형·시간 응용(20: tier2/3) */
function buildMathGrade3(): QuizQuestion[] {
  const list: QuizQuestion[] = [];
  let seq = 1;

  // 1) 구구단 2~9단 (60문제, tier 1)
  for (let i = 0; i < 60; i++) {
    const a = (i % 8) + 2; // 2~9
    const b = ((Math.floor(i / 8) + i) % 8) + 2; // 2~9
    const ans = a * b;
    list.push({
      id: `math_3_${pad3(seq++)}`,
      subject: 'math',
      grade: 3,
      tier: 1,
      type: 'multiple',
      prompt: `${a} × ${b} = ?`,
      choices: makeChoices(ans, [a, -a, b, 2]),
      answer: String(ans),
      explanation: `구구단 ${a}단! ${a} × ${b} = ${ans}이에요.`,
    });
  }

  // 2) 아날로그 시계 보기 20문제 (10문제 tier 1, 10문제 tier 2)
  const clockMinutes = [0, 30, 15, 45, 10, 20, 40, 50, 5, 25];
  for (let i = 0; i < 20; i++) {
    const hour = (i % 12) + 1;
    const minute = clockMinutes[i % clockMinutes.length];
    const clockTime: QuizClockTime = { hour, minute };
    const fmt = (h: number, m: number) => `${h}시 ${String(m).padStart(2, '0')}분`;
    const ans = fmt(hour, minute);
    const wrong1 = fmt((hour % 12) + 1, minute);
    const wrong2 = fmt(hour, (minute + 15) % 60);
    const wrong3 = fmt(hour === 1 ? 12 : hour - 1, (minute + 30) % 60);
    list.push({
      id: `math_3_${pad3(seq++)}`,
      subject: 'math',
      grade: 3,
      tier: i < 10 ? 1 : 2,
      type: 'multiple',
      prompt: '시계가 가리키는 시각은 몇 시 몇 분일까요?',
      clockTime,
      choices: [ans, wrong1, wrong2, wrong3],
      answer: ans,
      explanation: `짧은 바늘은 ${hour}시, 긴 바늘은 ${minute}분을 가리켜 ${ans}이에요.`,
    });
  }

  // 3) 평면도형 & 시간 개념 (10문제 tier 2)
  const shapeQs: [string, [string, string, string, string], string, string][] = [
    ['변이 3개이고 꼭짓점이 3개인 도형은?', ['삼각형', '사각형', '원', '오각형'], '삼각형', '삼각형은 변 3개, 꼭짓점 3개예요.'],
    ['네 변의 길이가 모두 같고 네 각이 직각인 도형은?', ['정사각형', '삼각형', '원', '오각형'], '정사각형', '정사각형은 네 변이 같고 네 각이 직각이에요.'],
    ['꼭짓점이 하나도 없고 둥근 도형은?', ['원', '삼각형', '사각형', '육각형'], '원', '원은 곧은 변과 꼭짓점이 없어요.'],
    ['변이 5개인 평면도형은 무엇일까요?', ['오각형', '사각형', '육각형', '삼각형'], '오각형', '변이 5개이면 오각형이에요.'],
    ['변이 6개인 평면도형은 무엇일까요?', ['육각형', '오각형', '사각형', '원'], '육각형', '변이 6개이면 육각형이에요.'],
    ['1시간은 모두 몇 분일까요?', ['60분', '30분', '50분', '100분'], '60분', '1시간 = 60분이에요.'],
    ['하루는 모두 몇 시간일까요?', ['24시간', '12시간', '20시간', '30시간'], '24시간', '하루는 오전 12시간 + 오후 12시간 = 24시간이에요.'],
    ['1m(미터)는 몇 cm(센티미터)일까요?', ['100cm', '10cm', '50cm', '1000cm'], '100cm', '1m = 100cm예요.'],
    ['사각형의 꼭짓점은 모두 몇 개일까요?', ['4개', '3개', '5개', '6개'], '4개', '사각형은 변 4개, 꼭짓점 4개예요.'],
    ['1시간 30분은 모두 몇 분일까요?', ['90분', '80분', '100분', '130분'], '90분', '60분 + 30분 = 90분이에요.'],
  ];
  for (const [prompt, choices, answer, explanation] of shapeQs) {
    list.push({
      id: `math_3_${pad3(seq++)}`,
      subject: 'math',
      grade: 3,
      tier: 2,
      type: 'multiple',
      prompt,
      choices,
      answer,
      explanation,
    });
  }

  // 4) 구구단 문장제 심화 (10문제 tier 3)
  for (let i = 0; i < 10; i++) {
    const a = (i % 7) + 3;
    const b = ((i + 2) % 6) + 4;
    const extra = (i % 4) + 2;
    const ans = a * b + extra;
    list.push({
      id: `math_3_${pad3(seq++)}`,
      subject: 'math',
      grade: 3,
      tier: 3,
      type: 'multiple',
      prompt: `한 상자에 별이 ${a}개씩 ${b}상자가 있고, 낱개로 ${extra}개 더 있어요. 모두 몇 개일까요?`,
      choices: makeChoices(ans, [a, -a, 2, -2], '개'),
      answer: `${ans}개`,
      explanation: `${a} × ${b} = ${a * b}개에 ${extra}개를 더하면 ${ans}개예요.`,
    });
  }

  return list;
}

/** 4단계(초3~4) 100문제: 곱셈·나눗셈·분수 (70: tier1, 20: tier2, 10: tier3 단답 입력 포함) */
function buildMathGrade4(): QuizQuestion[] {
  const list: QuizQuestion[] = [];
  let seq = 1;

  // Tier 1 (70문제): 곱셈(2자리×1자리), 나눗셈, 동분모 분수 덧뺄셈
  for (let i = 0; i < 30; i++) {
    const a = 12 + (i % 25);
    const b = (i % 7) + 2;
    const ans = a * b;
    list.push({
      id: `math_4_${pad3(seq++)}`,
      subject: 'math',
      grade: 4,
      tier: 1,
      type: 'multiple',
      prompt: `${a} × ${b} = ?`,
      choices: makeChoices(ans, [b, -b, 10, -10]),
      answer: String(ans),
      explanation: `${a} × ${b} = ${ans}이에요.`,
    });
  }
  for (let i = 0; i < 25; i++) {
    const div = (i % 7) + 3; // 3~9
    const quot = (i % 12) + 4; // 4~15
    const total = div * quot;
    list.push({
      id: `math_4_${pad3(seq++)}`,
      subject: 'math',
      grade: 4,
      tier: 1,
      type: 'multiple',
      prompt: `${total} ÷ ${div} = ?`,
      choices: makeChoices(quot, [1, -1, 2, -2]),
      answer: String(quot),
      explanation: `${div} × ${quot} = ${total}이므로 몫은 ${quot}이에요.`,
    });
  }
  for (let i = 0; i < 15; i++) {
    const den = (i % 5) + 5; // 5~9
    const n1 = (i % 3) + 1;
    const n2 = ((i + 1) % (den - n1 - 1)) + 1;
    const ans = `${n1 + n2}/${den}`;
    list.push({
      id: `math_4_${pad3(seq++)}`,
      subject: 'math',
      grade: 4,
      tier: 1,
      type: 'multiple',
      prompt: `${n1}/${den} + ${n2}/${den} = ?`,
      choices: [ans, `${n1 + n2}/${den * 2}`, `${Math.max(1, n1 + n2 - 1)}/${den}`, `${n1 + n2 + 1}/${den}`],
      answer: ans,
      explanation: `분모가 같을 때는 분자끼리 더해 ${ans}이(가) 돼요.`,
    });
  }

  // Tier 2 (20문제): 숫자 단답 입력형 곱셈·나눗셈
  for (let i = 0; i < 20; i++) {
    const isMul = i % 2 === 0;
    if (isMul) {
      const a = 14 + i;
      const b = (i % 6) + 3;
      const ans = a * b;
      list.push({
        id: `math_4_${pad3(seq++)}`,
        subject: 'math',
        grade: 4,
        tier: 2,
        type: 'input',
        prompt: `${a} × ${b}의 값을 숫자로 입력하세요!`,
        answer: String(ans),
        inputHint: `${String(ans).length}자리 숫자`,
        inputMode: 'numeric',
        explanation: `${a} × ${b} = ${ans}이에요.`,
      });
    } else {
      const div = (i % 6) + 4;
      const quot = 11 + (i % 9);
      const total = div * quot;
      list.push({
        id: `math_4_${pad3(seq++)}`,
        subject: 'math',
        grade: 4,
        tier: 2,
        type: 'input',
        prompt: `${total} ÷ ${div}의 몫을 숫자로 입력하세요!`,
        answer: String(quot),
        inputHint: `${String(quot).length}자리 숫자`,
        inputMode: 'numeric',
        explanation: `${div} × ${quot} = ${total}이므로 몫은 ${quot}이에요.`,
      });
    }
  }

  // Tier 3 (10문제): 각도·나눗셈 문장제 심화
  for (let i = 0; i < 10; i++) {
    const ang1 = 40 + (i % 5) * 10;
    const ang2 = 50 + (i % 3) * 10;
    const ans = 180 - ang1 - ang2;
    list.push({
      id: `math_4_${pad3(seq++)}`,
      subject: 'math',
      grade: 4,
      tier: 3,
      type: 'input',
      prompt: `삼각형의 두 각이 ${ang1}°, ${ang2}°일 때 나머지 한 각은 몇 도일까요? (숫자만 입력)`,
      answer: String(ans),
      inputHint: `${String(ans).length}자리 숫자`,
      inputMode: 'numeric',
      explanation: `삼각형 세 각의 합은 180°이므로 180 - ${ang1} - ${ang2} = ${ans}°예요.`,
    });
  }

  return list;
}

/** 5단계(초5) 100문제: 약수·배수·최대공약수·최소공배수·분수·혼합계산 */
function buildMathGrade5(): QuizQuestion[] {
  const list: QuizQuestion[] = [];
  let seq = 1;

  // Tier 1 (70문제): 최대공약수, 최소공배수, 배수 판별, 사각형 둘레/넓이
  for (let i = 0; i < 25; i++) {
    const g = (i % 7) + 2;
    const a = g * ((i % 3) + 2);
    const b = g * ((i % 3) + 3);
    const ans = gcd(a, b);
    list.push({
      id: `math_5_${pad3(seq++)}`,
      subject: 'math',
      grade: 5,
      tier: 1,
      type: 'multiple',
      prompt: `${a}와 ${b}의 최대공약수는 무엇일까요?`,
      choices: makeChoices(ans, [1, 2, -1, 3]),
      answer: String(ans),
      explanation: `${a}와 ${b}을(를) 모두 나누는 가장 큰 수는 ${ans}이에요.`,
    });
  }
  for (let i = 0; i < 25; i++) {
    const a = (i % 6) + 3;
    const b = ((i + 2) % 6) + 4;
    const ans = lcm(a, b);
    list.push({
      id: `math_5_${pad3(seq++)}`,
      subject: 'math',
      grade: 5,
      tier: 1,
      type: 'multiple',
      prompt: `${a}과 ${b}의 최소공배수는 무엇일까요?`,
      choices: makeChoices(ans, [a, b, -a, 6]),
      answer: String(ans),
      explanation: `${a}와 ${b}의 공배수 중 가장 작은 수는 ${ans}이에요.`,
    });
  }
  for (let i = 0; i < 20; i++) {
    const w = (i % 8) + 4;
    const h = ((i + 3) % 7) + 3;
    const isPerim = i % 2 === 0;
    const ans = isPerim ? (w + h) * 2 : w * h;
    const unit = isPerim ? 'cm' : 'cm²';
    list.push({
      id: `math_5_${pad3(seq++)}`,
      subject: 'math',
      grade: 5,
      tier: 1,
      type: 'multiple',
      prompt: isPerim
        ? `가로 ${w}cm, 세로 ${h}cm인 직사각형의 둘레는?`
        : `가로 ${w}cm, 세로 ${h}cm인 직사각형의 넓이는?`,
      choices: makeChoices(ans, [2, -2, w, 4], unit),
      answer: `${ans}${unit}`,
      explanation: isPerim
        ? `(${w} + ${h}) × 2 = ${ans}cm예요.`
        : `${w} × ${h} = ${ans}cm²예요.`,
    });
  }

  // Tier 2 (20문제): 단답 입력형 혼합계산 & 분수 곱셈
  for (let i = 0; i < 20; i++) {
    const a = (i % 6) + 2;
    const b = ((i + 1) % 6) + 3;
    const c = (i % 9) + 4;
    const ans = a * b + c;
    list.push({
      id: `math_5_${pad3(seq++)}`,
      subject: 'math',
      grade: 5,
      tier: 2,
      type: 'input',
      prompt: `혼합 계산: ${c} + ${a} × ${b} = ?`,
      answer: String(ans),
      inputHint: `${String(ans).length}자리 숫자`,
      inputMode: 'numeric',
      explanation: `곱셈 먼저 계산! ${a} × ${b} = ${a * b}, 여기에 ${c}을(를) 더해 ${ans}이에요.`,
    });
  }

  // Tier 3 (10문제): 약수 개수 / 분수 응용 심화
  const divisorTargets = [12, 16, 18, 20, 24, 28, 30, 32, 36, 40];
  for (let i = 0; i < 10; i++) {
    const n = divisorTargets[i];
    let cnt = 0;
    for (let d = 1; d <= n; d++) if (n % d === 0) cnt++;
    list.push({
      id: `math_5_${pad3(seq++)}`,
      subject: 'math',
      grade: 5,
      tier: 3,
      type: 'input',
      prompt: `${n}의 약수는 모두 몇 개일까요? (숫자만 입력)`,
      answer: String(cnt),
      inputHint: `${String(cnt).length}자리 숫자`,
      inputMode: 'numeric',
      explanation: `${n}을(를) 나누어떨어지게 하는 자연수는 모두 ${cnt}개예요.`,
    });
  }

  return list;
}

/** 6단계(초6) 100문제: 비와 비율·백분율·삼각형/원 넓이·부피·비례식 */
function buildMathGrade6(): QuizQuestion[] {
  const list: QuizQuestion[] = [];
  let seq = 1;

  // Tier 1 (70문제): 백분율, 삼각형 넓이, 직육면체 부피
  for (let i = 0; i < 25; i++) {
    const base = ((i % 9) + 1) * 100;
    const pct = ((i % 8) + 1) * 10;
    const ans = (base * pct) / 100;
    list.push({
      id: `math_6_${pad3(seq++)}`,
      subject: 'math',
      grade: 6,
      tier: 1,
      type: 'multiple',
      prompt: `${base}의 ${pct}%는 얼마일까요?`,
      choices: makeChoices(ans, [10, -10, 20, 30]),
      answer: String(ans),
      explanation: `${base} × ${pct / 100} = ${ans}이에요.`,
    });
  }
  for (let i = 0; i < 25; i++) {
    const b = ((i % 7) + 3) * 2;
    const h = (i % 7) + 4;
    const ans = (b * h) / 2;
    list.push({
      id: `math_6_${pad3(seq++)}`,
      subject: 'math',
      grade: 6,
      tier: 1,
      type: 'multiple',
      prompt: `밑변 ${b}cm, 높이 ${h}cm인 삼각형의 넓이는?`,
      choices: makeChoices(ans, [b, -h, 4, 6], 'cm²'),
      answer: `${ans}cm²`,
      explanation: `삼각형 넓이 = ${b} × ${h} ÷ 2 = ${ans}cm²예요.`,
    });
  }
  for (let i = 0; i < 20; i++) {
    const a = (i % 5) + 2;
    const b = ((i + 1) % 5) + 2;
    const c = ((i + 2) % 5) + 2;
    const ans = a * b * c;
    list.push({
      id: `math_6_${pad3(seq++)}`,
      subject: 'math',
      grade: 6,
      tier: 1,
      type: 'multiple',
      prompt: `가로 ${a}cm, 세로 ${b}cm, 높이 ${c}cm 직육면체의 부피는?`,
      choices: makeChoices(ans, [a * b, -a, 6, 12], 'cm³'),
      answer: `${ans}cm³`,
      explanation: `부피 = ${a} × ${b} × ${c} = ${ans}cm³예요.`,
    });
  }

  // Tier 2 (20문제): 비례식 단답 입력
  for (let i = 0; i < 20; i++) {
    const a = (i % 5) + 2;
    const b = ((i + 2) % 6) + 3;
    const mult = (i % 4) + 2;
    const ans = b * mult;
    list.push({
      id: `math_6_${pad3(seq++)}`,
      subject: 'math',
      grade: 6,
      tier: 2,
      type: 'input',
      prompt: `비례식 ${a} : ${b} = ${a * mult} : □ 에서 □에 알맞은 수는?`,
      answer: String(ans),
      inputHint: `${String(ans).length}자리 숫자`,
      inputMode: 'numeric',
      explanation: `전항이 ${mult}배 되었으므로 후항도 ${b} × ${mult} = ${ans}이에요.`,
    });
  }

  // Tier 3 (10문제): 원의 넓이·사다리꼴 넓이 심화
  for (let i = 0; i < 10; i++) {
    const top = (i % 5) + 4;
    const bot = top + ((i % 4) + 2) * 2;
    const h = (i % 5) + 4;
    const ans = ((top + bot) * h) / 2;
    list.push({
      id: `math_6_${pad3(seq++)}`,
      subject: 'math',
      grade: 6,
      tier: 3,
      type: 'input',
      prompt: `윗변 ${top}cm, 아랫변 ${bot}cm, 높이 ${h}cm 사다리꼴의 넓이는 몇 cm²? (숫자만)`,
      answer: String(ans),
      inputHint: `${String(ans).length}자리 숫자`,
      inputMode: 'numeric',
      explanation: `(${top} + ${bot}) × ${h} ÷ 2 = ${ans}cm²예요.`,
    });
  }

  return list;
}

/** 수학 1~6단계 각 100문제 = 총 600문제 */
export const MATH_QUIZZES: QuizQuestion[] = [
  ...buildMathGrade1(),
  ...buildMathGrade2(),
  ...buildMathGrade3(),
  ...buildMathGrade4(),
  ...buildMathGrade5(),
  ...buildMathGrade6(),
];

export const MATH_QUIZ_COUNT_BY_GRADE: Record<StudyGradeLevel, number> = {
  1: 100,
  2: 100,
  3: 100,
  4: 100,
  5: 100,
  6: 100,
};
export type _MathTierCheck = QuizTier;
