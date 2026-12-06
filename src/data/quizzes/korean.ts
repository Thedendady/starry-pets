import type { QuizQuestion, QuizTier } from '../../types/quiz';

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

function pickWrong<T>(pool: T[], correct: T, seed: number): [T, T, T] {
  const others = pool.filter((x) => x !== correct);
  return [
    others[(seed * 5 + 1) % others.length],
    others[(seed * 5 + 3) % others.length],
    others[(seed * 5 + 7) % others.length],
  ];
}

/** 1단계(유치원) 100문제: 자음+모음 조합(70: tier1), 첫소리 자음 찾기(20: tier2), 첫 글자 완성(10: tier3) */
function buildKoreanGrade1(): QuizQuestion[] {
  const cho = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const jung = [
    { j: 'ㅏ', idx: 0 },
    { j: 'ㅓ', idx: 4 },
    { j: 'ㅗ', idx: 8 },
    { j: 'ㅜ', idx: 13 },
    { j: 'ㅣ', idx: 20 },
  ];
  const choCodeIdx = [0, 2, 3, 5, 6, 7, 9, 11, 12, 14, 15, 16, 17, 18];

  const combine = (cIdx: number, vIdx: number) =>
    String.fromCharCode(0xac00 + choCodeIdx[cIdx] * 21 * 28 + jung[vIdx].idx * 28);

  const list: QuizQuestion[] = [];
  let seq = 1;

  // 70문제 (tier 1): 14자음 × 5기본모음 = 70개 조합!
  for (let c = 0; c < cho.length; c++) {
    for (let v = 0; v < jung.length; v++) {
      const ans = combine(c, v);
      const w1 = combine((c + 1) % cho.length, v);
      const w2 = combine((c + 2) % cho.length, v);
      const w3 = combine(c, (v + 1) % jung.length);
      list.push({
        id: `kor_1_${pad3(seq++)}`,
        subject: 'korean',
        grade: 1,
        tier: 1,
        type: 'multiple',
        prompt: `자음 ${cho[c]}과 모음 ${jung[v].j}가 만나면 어떤 글자가 될까요?`,
        subPrompt: `${cho[c]} + ${jung[v].j} = ?`,
        ttsText: ans,
        ttsLang: 'ko-KR',
        choices: [ans, w1, w2, w3],
        answer: ans,
        explanation: `${cho[c]} + ${jung[v].j} = "${ans}"이에요!`,
      });
    }
  }

  // 20문제 (tier 2): 그림 낱말 첫소리 자음 찾기
  const firstWords: [string, string, string][] = [
    ['사과', 'ㅅ', '🍎'], ['나비', 'ㄴ', '🦋'], ['토끼', 'ㅌ', '🐰'], ['포도', 'ㅍ', '🍇'], ['기차', 'ㄱ', '🚆'],
    ['하늘', 'ㅎ', '☁️'], ['모자', 'ㅁ', '👒'], ['바다', 'ㅂ', '🌊'], ['오리', 'ㅇ', '🦆'], ['두부', 'ㄷ', '🧈'],
    ['주스', 'ㅈ', '🧃'], ['치즈', 'ㅊ', '🧀'], ['코끼리', 'ㅋ', '🐘'], ['라디오', 'ㄹ', '📻'], ['거북이', 'ㄱ', '🐢'],
    ['나무', 'ㄴ', '🌳'], ['다리미', 'ㄷ', '🧺'], ['버스', 'ㅂ', '🚌'], ['시계', 'ㅅ', '⏰'], ['호랑이', 'ㅎ', '🐯'],
  ];
  firstWords.forEach(([word, ch, emoji], i) => {
    const [w1, w2, w3] = pickWrong(cho, ch, i + 2);
    list.push({
      id: `kor_1_${pad3(seq++)}`,
      subject: 'korean',
      grade: 1,
      tier: 2,
      type: 'multiple',
      prompt: `그림 낱말 "${word}"의 첫소리 자음은?`,
      subPrompt: `${emoji} ${word}`,
      ttsText: word,
      ttsLang: 'ko-KR',
      choices: [ch, w1, w2, w3],
      answer: ch,
      explanation: `${word}의 첫 글자 "${word[0]}"는 자음 ${ch}으로 시작해요.`,
    });
  });

  // 10문제 (tier 3): 첫 글자 맞추기
  const fillFirst: [string, string, string, [string, string, string]][] = [
    ['토끼', '토', '🐰', ['도', '코', '포']],
    ['오리', '오', '🦆', ['아', '어', '우']],
    ['사자', '사', '🦁', ['자', '차', '타']],
    ['나비', '나', '🦋', ['가', '다', '마']],
    ['포도', '포', '🍇', ['보', '모', '소']],
    ['기린', '기', '🦒', ['니', '디', '리']],
    ['하마', '하', '🦛', ['가', '바', '사']],
    ['구름', '구', '☁️', ['누', '두', '루']],
    ['바나나', '바', '🍌', ['파', '마', '사']],
    ['치마', '치', '👗', ['지', '키', '티']],
  ];
  fillFirst.forEach(([word, first, emoji, wrongs]) => {
    list.push({
      id: `kor_1_${pad3(seq++)}`,
      subject: 'korean',
      grade: 1,
      tier: 3,
      type: 'multiple',
      prompt: `그림 낱말의 빈칸에 들어갈 첫 글자는?`,
      subPrompt: `${emoji} _${word.slice(1)}`,
      ttsText: word,
      ttsLang: 'ko-KR',
      choices: [first, wrongs[0], wrongs[1], wrongs[2]],
      answer: first,
      explanation: `${word}은(는) "${first}"로 시작해요.`,
    });
  });

  return list;
}

/** 2단계(초1) 100문제: 그림 낱말, 받침 유무 구분, 받침 자음 찾기 */
function buildKoreanGrade2(): QuizQuestion[] {
  const picWords: [string, string][] = [
    ['바나나', '🍌'], ['연필', '✏️'], ['우산', '☂️'], ['수박', '🍉'], ['시계', '⏰'],
    ['비행기', '✈️'], ['김밥', '🍙'], ['강아지', '🐶'], ['고양이', '🐱'], ['딸기', '🍓'],
    ['사탕', '🍬'], ['가방', '🎒'], ['공책', '📒'], ['책상', '🪑'], ['침대', '🛏️'],
    ['거울', '🪞'], ['풍선', '🎈'], ['로봇', '🤖'], ['기차', '🚆'], ['자전거', '🚲'],
    ['자동차', '🚗'], ['소방차', '🚒'], ['별', '⭐'], ['달', '🌙'], ['해', '☀️'],
    ['구름', '☁️'], ['무지개', '🌈'], ['눈사람', '⛄'], ['꽃', '🌸'], ['나무', '🌳'],
    ['사자', '🦁'], ['호랑이', '🐯'], ['코끼리', '🐘'], ['펭귄', '🐧'], ['돌고래', '🐬'],
    ['빵', '🍞'], ['우유', '🥛'], ['케이크', '🎂'], ['피자', '🍕'], ['라면', '🍜'],
  ];
  const wordPool = picWords.map((w) => w[0]);
  const list: QuizQuestion[] = [];
  let seq = 1;

  // 40문제 (tier 1): 그림 낱말 고르기
  picWords.forEach(([word, emoji], i) => {
    const [w1, w2, w3] = pickWrong(wordPool, word, i + 3);
    list.push({
      id: `kor_2_${pad3(seq++)}`,
      subject: 'korean',
      grade: 2,
      tier: 1,
      type: 'multiple',
      prompt: '그림에 알맞은 낱말을 고르세요!',
      subPrompt: emoji,
      ttsText: word,
      ttsLang: 'ko-KR',
      choices: [word, w1, w2, w3],
      answer: word,
      explanation: `이 그림은 "${word}"이에요.`,
    });
  });

  // 30문제 (tier 1): 받침 자음 찾기
  const batchimItems: [string, string][] = [
    ['곰', 'ㅁ'], ['달', 'ㄹ'], ['산', 'ㄴ'], ['강', 'ㅇ'], ['밥', 'ㅂ'],
    ['책', 'ㄱ'], ['옷', 'ㅅ'], ['꽃', 'ㅊ'], ['별', 'ㄹ'], ['눈', 'ㄴ'],
    ['손', 'ㄴ'], ['발', 'ㄹ'], ['밤', 'ㅁ'], ['방', 'ㅇ'], ['국', 'ㄱ'],
    ['집', 'ㅂ'], ['빛', 'ㅊ'], ['숲', 'ㅍ'], ['부엌', 'ㅋ'], ['밭', 'ㅌ'],
    ['봄', 'ㅁ'], ['물', 'ㄹ'], ['문', 'ㄴ'], ['공', 'ㅇ'], ['입', 'ㅂ'],
    ['목', 'ㄱ'], ['빗', 'ㅅ'], ['낮', 'ㅈ'], ['앞', 'ㅍ'], ['끝', 'ㅌ'],
  ];
  const batchimPool = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ'];
  batchimItems.forEach(([char, bat], i) => {
    const [w1, w2, w3] = pickWrong(batchimPool, bat, i + 4);
    list.push({
      id: `kor_2_${pad3(seq++)}`,
      subject: 'korean',
      grade: 2,
      tier: 1,
      type: 'multiple',
      prompt: `"${char}" 글자의 받침 자음은 무엇일까요?`,
      subPrompt: `받침 찾기: ${char}`,
      ttsText: char,
      ttsLang: 'ko-KR',
      choices: [bat, w1, w2, w3],
      answer: bat,
      explanation: `"${char}"의 받침은 자음 ${bat}이에요.`,
    });
  });

  // 20문제 (tier 2): 받침 있는 낱말 찾기
  const noBat = ['오리', '나무', '모자', '바다', '사자', '나비', '포도', '구두', '가지', '비누'];
  const hasBat = ['수박', '연필', '가방', '공책', '시계탑', '별빛', '우산', '풍선', '김밥', '사탕', '책상', '침대', '거울', '로봇', '눈사람', '호랑이', '코끼리', '펭귄', '라면', '우유팩'];
  for (let i = 0; i < 20; i++) {
    const ans = hasBat[i];
    const w1 = noBat[i % noBat.length];
    const w2 = noBat[(i + 3) % noBat.length];
    const w3 = noBat[(i + 6) % noBat.length];
    list.push({
      id: `kor_2_${pad3(seq++)}`,
      subject: 'korean',
      grade: 2,
      tier: 2,
      type: 'multiple',
      prompt: '다음 중 받침이 들어간 낱말은 어느 것일까요?',
      subPrompt: '받침 있는 낱말 찾기',
      ttsText: ans,
      ttsLang: 'ko-KR',
      choices: [ans, w1, w2, w3],
      answer: ans,
      explanation: `"${ans}"에는 받침이 들어가 있어요.`,
    });
  }

  // 10문제 (tier 3): 같은 받침 짝꿍 찾기
  const sameBat: [string, string, string, [string, string, string]][] = [
    ['산', '눈', 'ㄴ', ['강', '달', '밤']],
    ['달', '별', 'ㄹ', ['산', '공', '집']],
    ['곰', '밤', 'ㅁ', ['손', '물', '책']],
    ['강', '방', 'ㅇ', ['문', '발', '입']],
    ['밥', '집', 'ㅂ', ['국', '눈', '달']],
    ['책', '국', 'ㄱ', ['밤', '방', '별']],
    ['옷', '빗', 'ㅅ', ['산', '강', '집']],
    ['꽃', '빛', 'ㅊ', ['밥', '물', '문']],
    ['숲', '앞', 'ㅍ', ['곰', '달', '국']],
    ['밭', '끝', 'ㅌ', ['손', '방', '집']],
  ];
  sameBat.forEach(([base, ans, bat, wrongs]) => {
    list.push({
      id: `kor_2_${pad3(seq++)}`,
      subject: 'korean',
      grade: 2,
      tier: 3,
      type: 'multiple',
      prompt: `"${base}"과(와) 같은 ${bat} 받침이 쓰인 글자는?`,
      subPrompt: `${base} (${bat} 받침)`,
      ttsText: `${base}, ${ans}`,
      ttsLang: 'ko-KR',
      choices: [ans, wrongs[0], wrongs[1], wrongs[2]],
      answer: ans,
      explanation: `"${base}"과 "${ans}" 모두 ${bat} 받침이 쓰였어요.`,
    });
  });

  return list;
}

/** 3단계(초2) 100문제: 기초 맞춤법·표준어·높임말 */
function buildKoreanGrade3(): QuizQuestion[] {
  const spellBank: [string, string, [string, string, string], string][] = [
    ['병이 회복되었을 때 바른 말은?', '나았어요', ['낳았어요', '낮았어요', '났았어요'], '병이 낫다 → 나았어요가 맞아요.'],
    ['신발을 반대로 신었을 때 바른 말은?', '거꾸로', ['꺼꾸로', '거구로', '꺼구로'], '"거꾸로"가 바른 표준어예요.'],
    ['"(   ) 풀어야 할까?"에 알맞은 말은?', '어떻게', ['어떡해', '어떻해', '어떡게'], '뒤의 동사를 꾸밀 때는 "어떻게"를 써요.'],
    ['"내일 소풍을 가기로 (   )."', '했어요', ['햇어요', '했서요', '헷어요'], '"했다 + 어요" → "했어요"예요.'],
    ['시간보다 앞서 왔을 때 바른 말은?', '일찍', ['일직', '일찍이', '일찍히'], '"일찍"이 바른 맞춤법이에요.'],
    ['"친구와 약속을 꼭 (   )."', '지킬게요', ['지킬께요', '지킬께오', '지길게요'], '받침 없는 말 뒤에는 "-ㄹ게요"를 써요.'],
    ['"비가 와서 옷이 (   )."', '젖었어요', ['젓었어요', '졌었어요', '젇었어요'], '물에 젖다는 ㅈ 받침 "젖었어요"예요.'],
    ['"퀴즈 정답을 모두 (   )!"', '맞혔어요', ['맞췄어요', '맛혔어요', '맞쳣어요'], '정답을 알아내는 것은 "맞혔어요"예요.'],
    ['날짜를 물을 때 바른 맞춤법은?', '며칠', ['몇일', '몃일', '몇칠'], '날짜는 언제나 "며칠"로 적어요.'],
    ['"설거지를 (   ) 도와드렸어요."', '깨끗이', ['깨끗히', '깨긑이', '깨긑히'], 'ㅅ 받침 뒤에는 "-이"를 붙여 "깨끗이"로 써요.'],
    ['"이 책은 정말 (   )."', '재밌어요', ['재미있서요', '제밌어요', '제미있어요'], '"재미있어요"의 준말은 "재밌어요"예요.'],
    ['"문을 꼭 (   ) 나가세요."', '닫고', ['닷고', '닻고', '달고'], '문을 닫다는 ㄷ 받침 "닫고"예요.'],
    ['오래간만에 만났을 때 바른 말은?', '오랜만에', ['오랫만에', '오렌만에', '오랜만애'], '"오랜만에"가 바른 준말이에요.'],
    ['"선생님 말씀을 잘 (   )."', '들었어요', ['듣었어요', '들었서요', '들엇어요'], 'ㄷ 불규칙 활용으로 "들었어요"가 돼요.'],
    ['"시간이 (   ) 지나갔어요."', '금세', ['금새', '금쇄', '금쎄'], '"금시에"의 준말은 "금세"예요.'],
    ['"동생에게 책을 (   )."', '빌려주었어요', ['빌어주었어요', '빌려줬서요', '빌러주었어요'], '남에게 주는 것은 "빌려주다"예요.'],
    ['"오늘 날씨가 정말 (   )."', '따뜻해요', ['따듯해요', '따뜻헤요', '따뜻해오'], '"따뜻해요"가 바른 표기예요.'],
    ['"할머니께 진지를 (   )."', '드렸어요', ['주었어요', '들였어요', '드렷어요'], '웃어른께는 높임말 "드렸어요"를 써요.'],
    ['"숙제를 (   ) 끝냈어요."', '벌써', ['벌서', '벌써서', '벋써'], '"벌써"가 바른 맞춤법이에요.'],
    ['"방 청소를 (   ) 했어요."', '말끔히', ['말끔이', '말금히', '말끔희'], '"말끔히"가 바른 표기예요.'],
    ['"내일 아침에 (   ) 만나요."', '꼭', ['곡', '꼮', '꼬옥'], '"꼭"이 바른 표기예요.'],
    ['"연필을 (   ) 깎았어요."', '뾰족하게', ['뾰죽하게', '뽀족하게', '뾰족하개'], '"뾰족하게"가 표준어예요.'],
    ['"강아지가 꼬리를 (   )."', '흔들었어요', ['흔들엇어요', '흔들었서요', '흔드렀어요'], '"흔들었어요"가 바른 표기예요.'],
    ['"감기 조심하고 건강 (   )."', '챙기세요', ['챙기새요', '챙기셔요', '쳉기세요'], '"챙기세요"가 바른 맞춤법이에요.'],
    ['"무거운 가방을 함께 (   )."', '들었어요', ['들엇어요', '들었서요', '드렀어요'], '"들었어요"가 바른 표기예요.'],
  ];

  const list: QuizQuestion[] = [];
  for (let i = 0; i < 100; i++) {
    const [prompt, ans, wrongs, exp] = spellBank[i % spellBank.length];
    const variant = Math.floor(i / spellBank.length);
    const tier: QuizTier = i < 70 ? 1 : i < 90 ? 2 : 3;
    const prefix =
      variant === 0
        ? ''
        : variant === 1
          ? '[맞춤법 확인] '
          : variant === 2
            ? '[바른 우리말] '
            : '[받아쓰기 도전] ';
    list.push({
      id: `kor_3_${pad3(i + 1)}`,
      subject: 'korean',
      grade: 3,
      tier,
      type: 'multiple',
      prompt: `${prefix}${prompt}`,
      choices: [ans, wrongs[0], wrongs[1], wrongs[2]],
      answer: ans,
      explanation: exp,
    });
  }
  return list;
}

/** 4단계(초3~4) 100문제: 유의어·반의어·관용어·속담 완성 (객관식 + 빈칸 입력) */
function buildKoreanGrade4(): QuizQuestion[] {
  const proverbs: [string, string, [string, string, string], string][] = [
    ['가는 말이 고와야 (   ) 말이 곱다.', '오는', ['가는', '높은', '큰'], '내가 곱게 말해야 상대도 곱게 말해요.'],
    ['천 리 길도 (   )부터.', '한 걸음', ['두 걸음', '첫 인사', '큰 가방'], '큰일도 작은 시작부터 차근차근 해야 해요.'],
    ['티끌 모아 (   ).', '태산', ['바다', '하늘', '우주'], '작은 것도 모이면 큰 산이 돼요.'],
    ['백지장도 (   ) 낫다.', '맞들면', ['접으면', '찢으면', '그리면'], '서로 협력하면 쉬운 일도 더 쉬워져요.'],
    ['세 살 버릇 (   )까지 간다.', '여든', ['열', '스물', '마흔'], '어릴 때 든 버릇은 오래가요.'],
    ['원숭이도 (   )에서 떨어진다.', '나무', ['바위', '구름', '지붕'], '익숙한 일도 실수할 때가 있어요.'],
    ['낮말은 새가 듣고 밤말은 (   )가 듣는다.', '쥐', ['개', '곰', '닭'], '언제나 말조심을 해야 해요.'],
    ['콩 심은 데 콩 나고 (   ) 심은 데 팥 난다.', '팥', ['콩', '쌀', '밤'], '원인에 따라 결과가 나타나요.'],
    ['우물 안 (   ).', '개구리', ['거북이', '송사리', '메뚜기'], '좁은 세상만 아는 사람을 비유해요.'],
    ['소 잃고 (   ) 고친다.', '외양간', ['대문', '지붕', '창문'], '이미 일이 잘못된 뒤에야 뒤늦게 고침을 뜻해요.'],
    ['시작이 (   )이다.', '반', ['끝', '전부', '하나'], '무슨 일이든 시작하면 이미 절반은 이룬 셈이에요.'],
    ['누워서 (   ) 먹기.', '떡', ['밥', '빵', '국'], '아주 쉽고 편하게 할 수 있는 일이에요.'],
    ['호랑이도 제 말 하면 (   ).', '온다', ['간다', '잔다', '운다'], '남 이야기를 하면 마침 그 사람이 나타날 때가 있어요.'],
    ['등잔 밑이 (   ).', '어둡다', ['밝다', '따뜻하다', '높다'], '가까이 있는 것을 오히려 잘 못 찾을 때 써요.'],
    ['고생 끝에 (   )이 온다.', '낙', ['비', '눈', '밤'], '어려움을 이겨 내면 즐거운 일이 찾아와요.'],
  ];

  const antonyms: [string, string][] = [
    ['부지런하다', '게으르다'], ['기쁘다', '슬프다'], ['크다', '작다'], ['높다', '낮다'], ['밝다', '어둡다'],
    ['빠르다', '느리다'], ['뜨겁다', '차갑다'], ['가볍다', '무겁다'], ['넓다', '좁다'], ['길다', '짧다'],
    ['많다', '적다'], ['쉽다', '어렵다'], ['가깝다', '멀다'], ['강하다', '약하다'], ['깨끗하다', '더럽다'],
    ['앞', '뒤'], ['위', '아래'], ['안', '밖'], ['낮', '밤'], ['시작', '끝'],
  ];
  const antPool = antonyms.map((a) => a[1]);

  const list: QuizQuestion[] = [];
  let seq = 1;

  // 70문제 (tier 1): 속담 객관식(30) + 반의어 객관식(40)
  for (let i = 0; i < 30; i++) {
    const [p, ans, wrongs, exp] = proverbs[i % proverbs.length];
    list.push({
      id: `kor_4_${pad3(seq++)}`,
      subject: 'korean',
      grade: 4,
      tier: 1,
      type: 'multiple',
      prompt: `속담 완성: "${p}"`,
      choices: [ans, wrongs[0], wrongs[1], wrongs[2]],
      answer: ans,
      explanation: exp,
    });
  }
  for (let i = 0; i < 40; i++) {
    const [word, opp] = antonyms[i % antonyms.length];
    const reverse = i >= 20;
    const qWord = reverse ? opp : word;
    const ans = reverse ? word : opp;
    const pool = reverse ? antonyms.map((a) => a[0]) : antPool;
    const [w1, w2, w3] = pickWrong(pool, ans, i + 5);
    list.push({
      id: `kor_4_${pad3(seq++)}`,
      subject: 'korean',
      grade: 4,
      tier: 1,
      type: 'multiple',
      prompt: `"${qWord}"와(과) 반대되는 뜻의 낱말은?`,
      subPrompt: `${qWord} ↔ ?`,
      choices: [ans, w1, w2, w3],
      answer: ans,
      explanation: `${qWord}의 반댓말은 "${ans}"예요.`,
    });
  }

  // 30문제 (20개 tier2, 10개 tier3): 속담·반의어 빈칸 단답 입력
  for (let i = 0; i < 15; i++) {
    const [p, ans, , exp] = proverbs[i];
    list.push({
      id: `kor_4_${pad3(seq++)}`,
      subject: 'korean',
      grade: 4,
      tier: 2,
      type: 'input',
      prompt: `속담 빈칸을 직접 입력하세요! "${p}"`,
      subPrompt: p,
      answer: ans,
      inputHint: `${ans.replace(/\s+/g, '').length}글자`,
      inputMode: 'text',
      explanation: exp,
    });
  }
  for (let i = 0; i < 15; i++) {
    const [word, opp] = antonyms[i];
    list.push({
      id: `kor_4_${pad3(seq++)}`,
      subject: 'korean',
      grade: 4,
      tier: i < 5 ? 2 : 3,
      type: 'input',
      prompt: `"${word}"의 반대말을 직접 입력하세요!`,
      subPrompt: `${word} ↔ ___`,
      answer: opp,
      inputHint: `${opp.length}글자`,
      inputMode: 'text',
      explanation: `${word}의 반댓말은 "${opp}"예요.`,
    });
  }

  return list;
}

/** 5단계(초5) 100문제: 사자성어·문해력·어순 조합 */
function buildKoreanGrade5(): QuizQuestion[] {
  const idioms: [string, string, string][] = [
    ['일석이조', '한 가지 일로 두 가지 이익을 얻음', '일석__'],
    ['유비무환', '미리 준비하면 근심이 없음', '유비__'],
    ['작심삼일', '결심이 사흘을 가지 못함', '작심__'],
    ['금상첨화', '좋은 일에 또 좋은 일이 더해짐', '금상__'],
    ['역지사지', '상대방의 처지에서 생각해 봄', '역지__'],
    ['동문서답', '묻는 말에 엉뚱한 대답을 함', '동문__'],
    ['일취월장', '실력이 날로 달로 쑥쑥 자람', '일취__'],
    ['동병상련', '같은 처지의 사람끼리 서로 불쌍히 여김', '동병__'],
    ['설상가상', '안 좋은 일이 겹쳐 일어남', '설상__'],
    ['자업자득', '자기가 저지른 일의 결과를 스스로 받음', '자업__'],
    ['우왕좌왕', '이리저리 갈피를 못 잡고 헤맴', '우왕__'],
    ['청출어람', '제자가 스승보다 더 나아짐', '청출__'],
    ['인과응보', '원인에 따라 마땅한 결과가 돌아옴', '인과__'],
    ['십시일반', '여럿이 조금씩 힘을 보태 한 사람을 도움', '십시__'],
    ['과유불급', '지나친 것은 모자람만 못함', '과유__'],
    ['백발백중', '쏘는 족족 모두 맞힘', '백발__'],
    ['대기만성', '큰 그릇은 늦게 이루어짐', '대기__'],
    ['동고동락', '괴로움과 즐거움을 함께 나눔', '동고__'],
    ['이심전심', '말하지 않아도 마음으로 서로 통함', '이심__'],
    ['새옹지마', '인생의 길흉화복은 예측하기 어려움', '새옹__'],
  ];
  const idiomNames = idioms.map((x) => x[0]);
  const idiomMeanings = idioms.map((x) => x[1]);

  const list: QuizQuestion[] = [];
  let seq = 1;

  // 70문제 (tier 1): 사자성어 뜻→성어(35) + 성어→뜻(35)
  for (let i = 0; i < 35; i++) {
    const [name, meaning] = idioms[i % idioms.length];
    const [w1, w2, w3] = pickWrong(idiomNames, name, i + 2);
    list.push({
      id: `kor_5_${pad3(seq++)}`,
      subject: 'korean',
      grade: 5,
      tier: 1,
      type: 'multiple',
      prompt: `다음 뜻에 알맞은 사자성어는? "${meaning}"`,
      choices: [name, w1, w2, w3],
      answer: name,
      explanation: `"${name}"은(는) ${meaning}을(를) 뜻해요.`,
    });
  }
  for (let i = 0; i < 35; i++) {
    const [name, meaning] = idioms[i % idioms.length];
    const [w1, w2, w3] = pickWrong(idiomMeanings, meaning, i + 7);
    list.push({
      id: `kor_5_${pad3(seq++)}`,
      subject: 'korean',
      grade: 5,
      tier: 1,
      type: 'multiple',
      prompt: `사자성어 "${name}"의 뜻으로 알맞은 것은?`,
      choices: [meaning, w1, w2, w3],
      answer: meaning,
      explanation: `${name}: ${meaning}.`,
    });
  }

  // 20문제 (tier 2): 사자성어 뒤 2글자 단답 입력
  idioms.forEach(([name, meaning, blank]) => {
    const tail = name.slice(2);
    list.push({
      id: `kor_5_${pad3(seq++)}`,
      subject: 'korean',
      grade: 5,
      tier: 2,
      type: 'input',
      prompt: `사자성어를 완성하세요! (${meaning})`,
      subPrompt: blank,
      answer: tail,
      acceptableAnswers: [name],
      inputHint: '뒤 2글자 입력',
      inputMode: 'text',
      explanation: `전체 사자성어는 "${name}"이에요.`,
    });
  });

  // 10문제 (tier 3): 어순 조합형
  const orders: [string[], string][] = [
    [['나는', '도서관에서', '책을', '읽었다'], '나는 도서관에서 책을 읽었다'],
    [['우리는', '지구를', '위해', '물을', '아껴', '써야 한다'], '우리는 지구를 위해 물을 아껴 써야 한다'],
    [['열심히', '공부해서', '내', '펫을', '키우자'], '열심히 공부해서 내 펫을 키우자'],
    [['친절한', '말이', '가장', '마음을', '열어 준다'], '친절한 말이 가장 마음을 열어 준다'],
    [['매일', '아침', '운동하면', '몸이', '튼튼해진다'], '매일 아침 운동하면 몸이 튼튼해진다'],
    [['친구와', '서로', '배려하며', '사이좋게', '지내자'], '친구와 서로 배려하며 사이좋게 지내자'],
    [['작은', '습관이', '모여', '큰', '꿈을', '이룬다'], '작은 습관이 모여 큰 꿈을 이룬다'],
    [['오늘', '배운', '내용을', '스스로', '복습해 보자'], '오늘 배운 내용을 스스로 복습해 보자'],
    [['밝은', '미소로', '먼저', '인사를', '건네 보자'], '밝은 미소로 먼저 인사를 건네 보자'],
    [['어려운', '문제도', '끝까지', '도전하면', '풀 수 있다'], '어려운 문제도 끝까지 도전하면 풀 수 있다'],
  ];
  orders.forEach(([words, ans]) => {
    list.push({
      id: `kor_5_${pad3(seq++)}`,
      subject: 'korean',
      grade: 5,
      tier: 3,
      type: 'order',
      prompt: '낱말 카드를 바른 순서로 눌러 자연스러운 문장을 만드세요!',
      orderWords: words,
      answer: ans,
      explanation: `바른 문장은 "${ans}"이에요.`,
    });
  });

  return list;
}

/** 6단계(초6) 100문제: 한자어 뜻풀이, 논설문·설명문·비유·토론 문해력 */
function buildKoreanGrade6(): QuizQuestion[] {
  const hanjaWords: [string, string][] = [
    ['배려', '상대를 도와주거나 보살펴 주려고 마음을 씀'],
    ['협력', '힘을 합하여 서로 도움'],
    ['성찰', '자기의 마음을 반성하고 살핌'],
    ['보존', '잘 보호하고 간수하여 남김'],
    ['갈등', '서로 의견이나 마음이 맞지 않아 부딪히는 상태'],
    ['근거', '주장을 뒷받침하는 이유나 자료'],
    ['토론', '찬성과 반대로 나뉘어 근거를 들어 설득하는 말하기'],
    ['토의', '공통의 문제를 해결하기 위해 함께 의견을 모으는 말하기'],
    ['비유', '어떤 대상을 다른 대상에 빗대어 생생하게 표현함'],
    ['맥락', '글이나 말이 이어지는 앞뒤의 흐름과 관계'],
    ['요약', '글의 중요한 내용만 간추려 정리함'],
    ['주장', '자기의 의견이나 생각을 굳게 내세움'],
    ['객관', '자기만의 생각이 아니라 사실에 근거해 바라봄'],
    ['주관', '개인의 생각이나 느낌을 중심으로 판단함'],
    ['비판', '사물의 옳고 그름을 따져 밝혀 평가함'],
    ['존중', '남의 인격이나 의견을 높여 귀중하게 대함'],
    ['책임', '맡아서 해야 할 임무나 의무'],
    ['신뢰', '굳게 믿고 의지함'],
    ['창의', '새롭고 독창적인 생각을 떠올림'],
    ['소통', '서로 뜻이 잘 통하여 오해가 없음'],
    ['관점', '사물이나 현상을 바라보는 태도나 방향'],
    ['핵심', '사물이나 글에서 가장 중심이 되는 부분'],
    ['설득', '상대편이 내 뜻을 받아들이도록 잘 타일러 이해시킴'],
    ['표현', '생각이나 느낌을 말·글·몸짓 등으로 드러냄'],
    ['공감', '남의 감정이나 생각에 자기도 그렇다고 느낌'],
  ];
  const wordPool = hanjaWords.map((h) => h[0]);
  const meaningPool = hanjaWords.map((h) => h[1]);

  const list: QuizQuestion[] = [];
  let seq = 1;

  // 70문제 (tier 1): 한자어 → 뜻(35) + 뜻 → 한자어(35)
  for (let i = 0; i < 35; i++) {
    const [word, meaning] = hanjaWords[i % hanjaWords.length];
    const [w1, w2, w3] = pickWrong(meaningPool, meaning, i + 3);
    list.push({
      id: `kor_6_${pad3(seq++)}`,
      subject: 'korean',
      grade: 6,
      tier: 1,
      type: 'multiple',
      prompt: `한자어 "${word}"의 뜻으로 가장 알맞은 것은?`,
      choices: [meaning, w1, w2, w3],
      answer: meaning,
      explanation: `${word}: ${meaning}.`,
    });
  }
  for (let i = 0; i < 35; i++) {
    const [word, meaning] = hanjaWords[i % hanjaWords.length];
    const [w1, w2, w3] = pickWrong(wordPool, word, i + 6);
    list.push({
      id: `kor_6_${pad3(seq++)}`,
      subject: 'korean',
      grade: 6,
      tier: 1,
      type: 'multiple',
      prompt: `다음 뜻에 해당하는 한자어는? "${meaning}"`,
      choices: [word, w1, w2, w3],
      answer: word,
      explanation: `"${word}"의 뜻이에요.`,
    });
  }

  // 30문제 (20개 tier2, 10개 tier3): 한자어·국어 개념 단답 입력
  for (let i = 0; i < 25; i++) {
    const [word, meaning] = hanjaWords[i];
    list.push({
      id: `kor_6_${pad3(seq++)}`,
      subject: 'korean',
      grade: 6,
      tier: i < 20 ? 2 : 3,
      type: 'input',
      prompt: `다음 뜻에 알맞은 2글자 한자어를 입력하세요!`,
      subPrompt: meaning,
      answer: word,
      inputHint: `${word.length}글자 한자어`,
      inputMode: 'text',
      explanation: `정답은 "${word}"예요.`,
    });
  }
  const extraQs: [string, string, string][] = [
    ['주장하는 글(논설문)의 첫 부분으로 주장을 제시하는 단계는? (2글자)', '서론', '논설문은 서론-본론-결론으로 구성돼요.'],
    ['주장하는 글에서 근거를 들어 자세히 설명하는 가운데 부분은? (2글자)', '본론', '본론에서 주장을 뒷받침하는 근거를 펼쳐요.'],
    ['주장하는 글의 마지막 요약·강조 부분은? (2글자)', '결론', '결론에서 주장을 정리하고 강조해요.'],
    ['정보를 알기 쉽게 풀어 알려 주는 글은 "(   )문"이에요.', '설명', '사실을 객관적으로 알려 주는 글은 설명문이에요.'],
    ['"~처럼, ~같이"를 써서 직접 빗대는 표현법은 "(   )법"이에요.', '직유', '~처럼, ~같이로 연결하는 비유를 직유법이라고 해요.'],
  ];
  extraQs.forEach(([prompt, ans, exp]) => {
    list.push({
      id: `kor_6_${pad3(seq++)}`,
      subject: 'korean',
      grade: 6,
      tier: 3,
      type: 'input',
      prompt,
      answer: ans,
      inputHint: `${ans.length}글자`,
      inputMode: 'text',
      explanation: exp,
    });
  });

  return list;
}

/** 한글 1~6단계 각 100문제 = 총 600문제 */
export const KOREAN_QUIZZES: QuizQuestion[] = [
  ...buildKoreanGrade1(),
  ...buildKoreanGrade2(),
  ...buildKoreanGrade3(),
  ...buildKoreanGrade4(),
  ...buildKoreanGrade5(),
  ...buildKoreanGrade6(),
];
