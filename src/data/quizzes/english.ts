import type { QuizQuestion, QuizTier } from '../../types/quiz';

function audio(after: string, before: string | null = null, pronunciation?: string) {
  return { ttsText: after, englishAudio: { before, after, pronunciation } };
}

function pad3(n: number): string {
  return String(n).padStart(3, '0');
}

function pickWrong<T>(pool: T[], correct: T, seed: number): [T, T, T] {
  const others = pool.filter((x) => x !== correct);
  const res: T[] = [];
  for (let k = 0; k < 3; k++) {
    res.push(others[(seed * 7 + k * 5) % others.length]);
  }
  return [res[0], res[1], res[2]];
}

/** 1단계(유치원) 100문제: 알파벳 26자 파닉스·대소문자·첫 글자 매칭 (70: tier1, 20: tier2, 10: tier3) */
function buildEnglishGrade1(): QuizQuestion[] {
  const alphabet: [string, string, string, string][] = [
    ['A', 'a', 'Apple', '🍎'], ['B', 'b', 'Ball', '⚽'], ['C', 'c', 'Cat', '🐱'],
    ['D', 'd', 'Dog', '🐶'], ['E', 'e', 'Egg', '🥚'], ['F', 'f', 'Fish', '🐟'],
    ['G', 'g', 'Grape', '🍇'], ['H', 'h', 'Hat', '👒'], ['I', 'i', 'Igloo', '🧊'],
    ['J', 'j', 'Juice', '🧃'], ['K', 'k', 'Kite', '🪁'], ['L', 'l', 'Lion', '🦁'],
    ['M', 'm', 'Moon', '🌙'], ['N', 'n', 'Nest', '🪺'], ['O', 'o', 'Orange', '🍊'],
    ['P', 'p', 'Pig', '🐷'], ['Q', 'q', 'Queen', '👑'], ['R', 'r', 'Rabbit', '🐰'],
    ['S', 's', 'Sun', '☀️'], ['T', 't', 'Tiger', '🐯'], ['U', 'u', 'Umbrella', '☂️'],
    ['V', 'v', 'Violin', '🎻'], ['W', 'w', 'Whale', '🐳'], ['X', 'x', 'Xylophone', '🎹'],
    ['Y', 'y', 'Yo-yo', '🪀'], ['Z', 'z', 'Zebra', '🦓'],
  ];
  const uppers = alphabet.map((a) => a[0]);
  const lowers = alphabet.map((a) => a[1]);
  const list: QuizQuestion[] = [];
  let seq = 1;

  // 1) 첫 글자 대문자 찾기 (26문제, tier 1)
  alphabet.forEach(([up, , word, emoji], i) => {
    const [w1, w2, w3] = pickWrong(uppers, up, i + 1);
    list.push({
      id: `eng_1_${pad3(seq++)}`,
      subject: 'english',
      grade: 1,
      tier: 1,
      type: 'multiple',
      prompt: '소리를 듣고 첫 글자 알파벳을 고르세요!',
      subPrompt: `${emoji} _${word.slice(1)}`,
      ...audio(`${up}, ${word}`, word),
      ttsLang: 'en-US',
      choices: [up, w1, w2, w3],
      answer: up,
      explanation: `${word}은(는) 알파벳 ${up}로 시작해요.`,
    });
  });

  // 2) 대문자 -> 소문자 짝꿍 찾기 (26문제, tier 1)
  alphabet.forEach(([up, low, word, emoji], i) => {
    const [w1, w2, w3] = pickWrong(lowers, low, i + 3);
    list.push({
      id: `eng_1_${pad3(seq++)}`,
      subject: 'english',
      grade: 1,
      tier: 1,
      type: 'multiple',
      prompt: `대문자 ${up}와 짝꿍인 소문자는?`,
      subPrompt: `${emoji} ${up} ↔ ?`,
      ...audio(`${up}, ${word}`),
      ttsLang: 'en-US',
      choices: [low, w1, w2, w3],
      answer: low,
      explanation: `대문자 ${up}의 소문자는 ${low}예요.`,
    });
  });

  // 3) 소문자 -> 대문자 짝꿍 찾기 (18문제, tier 1)
  for (let i = 0; i < 18; i++) {
    const [up, low, word, emoji] = alphabet[i];
    const [w1, w2, w3] = pickWrong(uppers, up, i + 7);
    list.push({
      id: `eng_1_${pad3(seq++)}`,
      subject: 'english',
      grade: 1,
      tier: 1,
      type: 'multiple',
      prompt: `소문자 ${low}의 대문자 짝꿍은?`,
      subPrompt: `${emoji} ${low} ↔ ?`,
      ...audio(word),
      ttsLang: 'en-US',
      choices: [up, w1, w2, w3],
      answer: up,
      explanation: `소문자 ${low}의 대문자는 ${up}이에요.`,
    });
  }

  // 4) 파닉스 단어 듣기 매칭 (20문제, tier 2)
  const words = alphabet.map((a) => a[2]);
  for (let i = 0; i < 20; i++) {
    const [, , word, emoji] = alphabet[i];
    const [w1, w2, w3] = pickWrong(words, word, i + 11);
    list.push({
      id: `eng_1_${pad3(seq++)}`,
      subject: 'english',
      grade: 1,
      tier: 2,
      type: 'multiple',
      prompt: '발음을 잘 듣고 알맞은 영어 단어를 고르세요!',
      subPrompt: `${emoji} 듣고 고르기`,
      ...audio(word, word),
      ttsLang: 'en-US',
      choices: [word, w1, w2, w3],
      answer: word,
      explanation: `들린 단어는 ${word}예요.`,
    });
  }

  // 5) 알파벳 순서 심화 (10문제, tier 3)
  for (let i = 0; i < 10; i++) {
    const idx = i * 2 + 1;
    const prev = alphabet[idx - 1][0];
    const ans = alphabet[idx][0];
    const next = alphabet[idx + 1][0];
    const [w1, w2, w3] = pickWrong(uppers, ans, i + 19);
    list.push({
      id: `eng_1_${pad3(seq++)}`,
      subject: 'english',
      grade: 1,
      tier: 3,
      type: 'multiple',
      prompt: `알파벳 순서에서 ${prev}와 ${next} 사이에 들어갈 글자는?`,
      subPrompt: `${prev} - ( ? ) - ${next}`,
      ...audio(`${prev}, ${ans}, ${next}`),
      ttsLang: 'en-US',
      choices: [ans, w1, w2, w3],
      answer: ans,
      explanation: `알파벳 순서는 ${prev} - ${ans} - ${next}이에요.`,
    });
  }

  return list;
}

/** 2단계(초1) 100문제: 기초 영단어 50개 × 양방향(영어→뜻, 그림/뜻→영어) */
function buildEnglishGrade2(): QuizQuestion[] {
  const vocab: [string, string, string][] = [
    ['apple', '사과', '🍎'], ['banana', '바나나', '🍌'], ['grape', '포도', '🍇'], ['peach', '복숭아', '🍑'], ['strawberry', '딸기', '🍓'],
    ['dog', '강아지', '🐶'], ['cat', '고양이', '🐱'], ['rabbit', '토끼', '🐰'], ['bear', '곰', '🐻'], ['bird', '새', '🐦'],
    ['red', '빨간색', '❤️'], ['blue', '파란색', '💙'], ['yellow', '노란색', '💛'], ['green', '초록색', '💚'], ['pink', '분홍색', '🩷'],
    ['book', '책', '📖'], ['desk', '책상', '🪑'], ['bag', '가방', '🎒'], ['pencil', '연필', '✏️'], ['clock', '시계', '⏰'],
    ['milk', '우유', '🥛'], ['water', '물', '💧'], ['juice', '주스', '🧃'], ['bread', '빵', '🍞'], ['cake', '케이크', '🎂'],
    ['star', '별', '⭐'], ['moon', '달', '🌙'], ['sun', '해', '☀️'], ['cloud', '구름', '☁️'], ['rain', '비', '🌧️'],
    ['car', '자동차', '🚗'], ['bus', '버스', '🚌'], ['train', '기차', '🚆'], ['bike', '자전거', '🚲'], ['ship', '배', '🚢'],
    ['happy', '행복한', '😊'], ['sad', '슬픈', '😢'], ['big', '크다', '🐘'], ['small', '작다', '🐁'], ['fast', '빠르다', '⚡'],
    ['hand', '손', '✋'], ['eye', '눈', '👀'], ['nose', '코', '👃'], ['mouth', '입', '👄'], ['ear', '귀', '👂'],
    ['flower', '꽃', '🌸'], ['tree', '나무', '🌳'], ['home', '집', '🏠'], ['school', '학교', '🏫'], ['friend', '친구', '🤝'],
  ];
  const enPool = vocab.map((v) => v[0]);
  const koPool = vocab.map((v) => v[1]);
  const list: QuizQuestion[] = [];
  let seq = 1;

  // 50문제: 그림+한글 뜻 보고 영어 단어 고르기 (tier 1)
  vocab.forEach(([en, ko, emoji], i) => {
    const [w1, w2, w3] = pickWrong(enPool, en, i + 2);
    list.push({
      id: `eng_2_${pad3(seq++)}`,
      subject: 'english',
      grade: 2,
      tier: 1,
      type: 'multiple',
      prompt: '그림과 뜻에 알맞은 영어 단어는?',
      subPrompt: `${emoji} ${ko}`,
      ...audio(en),
      ttsLang: 'en-US',
      choices: [en, w1, w2, w3],
      answer: en,
      explanation: `${en}은(는) "${ko}"라는 뜻이에요.`,
    });
  });

  // 50문제: 영어 단어 듣고 한글 뜻 고르기 (20개 tier1, 20개 tier2, 10개 tier3)
  vocab.forEach(([en, ko, emoji], i) => {
    const tier: QuizTier = i < 20 ? 1 : i < 40 ? 2 : 3;
    const [w1, w2, w3] = pickWrong(koPool, ko, i + 5);
    list.push({
      id: `eng_2_${pad3(seq++)}`,
      subject: 'english',
      grade: 2,
      tier,
      type: 'multiple',
      prompt: '소리를 듣고 알맞은 우리말 뜻을 고르세요!',
      subPrompt: `${emoji} ${en}`,
      ...audio(en, en),
      ttsLang: 'en-US',
      choices: [ko, w1, w2, w3],
      answer: ko,
      explanation: `${en}의 뜻은 "${ko}"예요.`,
    });
  });

  return list;
}

/** 3단계(초2) 100문제: 기초 생활 회화 50표현 × 양방향(뜻 찾기 + 영어 표현 고르기) */
function buildEnglishGrade3(): QuizQuestion[] {
  const phrases: [string, string][] = [
    ['Good morning!', '좋은 아침이에요!'], ['Good afternoon!', '안녕하세요! (오후)'], ['Good evening!', '안녕하세요! (저녁)'], ['Good night!', '잘 자요!'], ['Thank you!', '고마워요!'],
    ['You are welcome.', '천만에요.'], ['I am sorry.', '미안해요.'], ['Excuse me.', '실례합니다.'], ['Here you are.', '여기 있어요.'], ['Nice to meet you.', '만나서 반가워요.'],
    ['See you later!', '나중에 또 만나요!'], ['How are you?', '잘 지내나요?'], ['I am fine, thank you.', '잘 지내요, 고마워요.'], ['What is this?', '이것은 무엇인가요?'], ['It is a book.', '그것은 책이에요.'],
    ['My name is Corgi.', '내 이름은 코기예요.'], ['Let us play together!', '같이 놀자!'], ['It is sunny today.', '오늘 날씨가 맑아요.'], ['It is raining now.', '지금 비가 오고 있어요.'], ['It is cold outside.', '밖이 추워요.'],
    ['I like pizza.', '나는 피자를 좋아해요.'], ['I like apples.', '나는 사과를 좋아해요.'], ['I love my pet.', '나는 내 펫을 사랑해요.'], ['I am hungry.', '배가 고파요.'], ['I am thirsty.', '목이 말라요.'],
    ['I am happy today.', '나는 오늘 행복해요.'], ['I am ready!', '준비됐어요!'], ['Good job!', '참 잘했어요!'], ['Be careful!', '조심해요!'], ['Open the door, please.', '문을 열어 주세요.'],
    ['Close the window, please.', '창문을 닫아 주세요.'], ['Sit down, please.', '자리에 앉아 주세요.'], ['Stand up, please.', '일어나 주세요.'], ['Listen carefully.', '잘 들어 보세요.'], ['Look at the sky.', '하늘을 보세요.'],
    ['Can you swim?', '수영할 수 있나요?'], ['Yes, I can.', '네, 할 수 있어요.'], ['No, I cannot.', '아니요, 할 수 없어요.'], ['Do you like music?', '음악을 좋아하나요?'], ['Yes, I do.', '네, 좋아해요.'],
    ['Happy birthday!', '생일 축하해요!'], ['Have a nice day!', '좋은 하루 보내세요!'], ['Wait a minute.', '잠깐만 기다려요.'], ['Follow me!', '나를 따라와요!'], ['Wash your hands.', '손을 씻어요.'],
    ['Brush your teeth.', '이를 닦아요.'], ['Time for bed.', '잘 시간이에요.'], ['Come here, please.', '이리로 와요.'], ['Help me, please.', '도와주세요.'], ['I can do it!', '나는 할 수 있어요!'],
  ];
  const enPool = phrases.map((p) => p[0]);
  const koPool = phrases.map((p) => p[1]);
  const list: QuizQuestion[] = [];
  let seq = 1;

  // 50문제: 듣고 뜻 고르기 (tier 1)
  phrases.forEach(([en, ko], i) => {
    const [w1, w2, w3] = pickWrong(koPool, ko, i + 1);
    list.push({
      id: `eng_3_${pad3(seq++)}`,
      subject: 'english',
      grade: 3,
      tier: 1,
      type: 'multiple',
      prompt: '영어 음성을 듣고 알맞은 뜻을 고르세요!',
      subPrompt: `🔊 "${en}"`,
      ...audio(en, en),
      ttsLang: 'en-US',
      choices: [ko, w1, w2, w3],
      answer: ko,
      explanation: `"${en}"은(는) "${ko}"라는 뜻이에요.`,
    });
  });

  // 50문제: 우리말 상황에 맞는 영어 표현 고르기 (20: tier1, 20: tier2, 10: tier3)
  phrases.forEach(([en, ko], i) => {
    const tier: QuizTier = i < 20 ? 1 : i < 40 ? 2 : 3;
    const [w1, w2, w3] = pickWrong(enPool, en, i + 4);
    list.push({
      id: `eng_3_${pad3(seq++)}`,
      subject: 'english',
      grade: 3,
      tier,
      type: 'multiple',
      prompt: `"${ko}"를 영어로 바르게 말한 것은?`,
      subPrompt: '생활 회화 표현',
      ...audio(en),
      ttsLang: 'en-US',
      choices: [en, w1, w2, w3],
      answer: en,
      explanation: `"${ko}"는 영어로 "${en}"이에요.`,
    });
  });

  return list;
}

/** 4단계(초3~4) 100문제: 필수 영단어·단문 독해 + 빈칸 철자 입력형 */
function buildEnglishGrade4(): QuizQuestion[] {
  const words: [string, string, string][] = [
    ['library', '도서관', 'I read books at the library.'], ['hospital', '병원', 'She works at a hospital.'], ['bakery', '빵집', 'We buy bread at the bakery.'], ['museum', '박물관', 'Let us visit the museum.'], ['market', '시장', 'My mom goes to the market.'],
    ['spring', '봄', 'Flowers bloom in spring.'], ['summer', '여름', 'It is hot in summer.'], ['autumn', '가을', 'Leaves fall in autumn.'], ['winter', '겨울', 'It snows in winter.'], ['weather', '날씨', 'How is the weather today?'],
    ['Monday', '월요일', 'School starts on Monday.'], ['Tuesday', '화요일', 'I have art on Tuesday.'], ['Wednesday', '수요일', 'We play soccer on Wednesday.'], ['Thursday', '목요일', 'I study music on Thursday.'], ['Friday', '금요일', 'Friday is my favorite day.'],
    ['Saturday', '토요일', 'I go hiking on Saturday.'], ['Sunday', '일요일', 'We rest on Sunday.'], ['breakfast', '아침 식사', 'I eat breakfast at eight.'], ['lunch', '점심 식사', 'Lunch is delicious today.'], ['dinner', '저녁 식사', 'We have dinner together.'],
    ['teacher', '선생님', 'My teacher is very kind.'], ['doctor', '의사', 'I want to be a doctor.'], ['singer', '가수', 'She is a famous singer.'], ['pilot', '조종사', 'A pilot flies an airplane.'], ['cook', '요리사', 'My dad is a great cook.'],
    ['soccer', '축구', 'He plays soccer well.'], ['baseball', '야구', 'They watch baseball on TV.'], ['piano', '피아노', 'She plays the piano.'], ['violin', '바이올린', 'He practices the violin.'], ['drawing', '그림 그리기', 'I enjoy drawing animals.'],
    ['kitchen', '부엌', 'Mom is in the kitchen.'], ['bedroom', '침실', 'My bed is in the bedroom.'], ['garden', '정원', 'Roses grow in the garden.'], ['window', '창문', 'Please open the window.'], ['mirror', '거울', 'I look in the mirror.'],
    ['jacket', '재킷', 'Put on your warm jacket.'], ['sweater', '스웨터', 'This sweater is soft.'], ['shoes', '신발', 'Tie your shoes tightly.'], ['umbrella', '우산', 'Take your umbrella today.'], ['glasses', '안경', 'He wears round glasses.'],
    ['puppy', '강아지', 'She has a cute puppy.'], ['kitten', '아기 고양이', 'The kitten is sleeping.'], ['giraffe', '기린', 'A giraffe has a long neck.'], ['dolphin', '돌고래', 'Dolphins swim very fast.'], ['penguin', '펭귄', 'Penguins live in cold places.'],
    ['happy', '행복한', 'I am very happy today.'], ['strong', '힘이 센', 'The lion is very strong.'], ['pretty', '예쁜', 'Look at the pretty flower.'], ['clean', '깨끗한', 'Keep your room clean.'], ['bright', '밝은', 'The star is very bright.'],
  ];
  const enPool = words.map((w) => w[0]);
  const koPool = words.map((w) => w[1]);
  const list: QuizQuestion[] = [];
  let seq = 1;

  // 70문제 (tier 1): 객관식 영단어 뜻 & 빈칸 채우기
  for (let i = 0; i < 70; i++) {
    const [en, ko, sent] = words[i % words.length];
    if (i < 40) {
      const [w1, w2, w3] = pickWrong(koPool, ko, i + 2);
      list.push({
        id: `eng_4_${pad3(seq++)}`,
        subject: 'english',
        grade: 4,
        tier: 1,
        type: 'multiple',
        prompt: `"${en}"의 뜻으로 알맞은 것은?`,
        subPrompt: sent,
        ...audio(sent, sent),
        ttsLang: 'en-US',
        choices: [ko, w1, w2, w3],
        answer: ko,
        explanation: `${en}은(는) "${ko}"라는 뜻이에요.`,
      });
    } else {
      const blankSent = sent.replace(new RegExp(en, 'i'), '_____');
      const [w1, w2, w3] = pickWrong(enPool, en, i + 6);
      list.push({
        id: `eng_4_${pad3(seq++)}`,
        subject: 'english',
        grade: 4,
        tier: 1,
        type: 'multiple',
        prompt: `빈칸에 알맞은 영어 단어는? (${ko})`,
        subPrompt: blankSent,
        ...audio(sent),
        ttsLang: 'en-US',
        choices: [en, w1, w2, w3],
        answer: en,
        explanation: `빈칸에는 "${ko}"를 뜻하는 ${en}이(가) 들어가요.`,
      });
    }
  }

  // 30문제 (20개 tier2, 10개 tier3): 철자 직접 입력형
  const spellWords = words.filter(([en]) => en.length <= 7).slice(0, 30);
  spellWords.forEach(([en, ko, sent], i) => {
    const hint = `${en[0]} ${'_ '.repeat(Math.max(1, en.length - 2))}${en[en.length - 1]} (${en.length}글자)`;
    list.push({
      id: `eng_4_${pad3(seq++)}`,
      subject: 'english',
      grade: 4,
      tier: i < 20 ? 2 : 3,
      type: 'input',
      prompt: `뜻에 맞는 영어 단어를 직접 입력해 보세요!`,
      subPrompt: `${ko} · "${sent.replace(new RegExp(en, 'i'), '_____')}"`,
      ...audio(en),
      ttsLang: 'en-US',
      answer: en,
      inputHint: hint,
      inputMode: 'text',
      explanation: `"${ko}"는 영어로 ${en}이에요.`,
    });
  });

  return list;
}

/** 5단계(초5) 100문제: 시제·조동사·전치사 문법 + 철자 입력 + 문장 순서 조합 */
function buildEnglishGrade5(): QuizQuestion[] {
  const list: QuizQuestion[] = [];
  let seq = 1;

  // 1) 3인칭 단수 / 과거형 / 조동사 객관식 (70문제, tier 1)
  const grammarQs: [string, string, [string, string, string, string], string, string][] = [
    ['She _____ soccer every Sunday.', '그녀는 매주 일요일 축구를 해요.', ['plays', 'play', 'playing', 'played'], 'plays', '3인칭 단수(She)의 현재 습관은 동사에 -s를 붙여요.'],
    ['I _____ to the park yesterday.', '나는 어제 공원에 갔어요.', ['went', 'go', 'goes', 'going'], 'went', 'go의 과거형은 went예요.'],
    ['You _____ wear a helmet.', '너는 헬멧을 꼭 써야 해.', ['must', 'am', 'does', 'were'], 'must', '의무를 나타낼 때는 조동사 must를 써요.'],
    ['They _____ studying English now.', '그들은 지금 영어를 공부하고 있어요.', ['are', 'is', 'am', 'be'], 'are', '주어 They에는 be동사 are를 써요.'],
    ['_____ do you live?', '너는 어디에 사니?', ['Where', 'What', 'Who', 'When'], 'Where', '장소를 물을 때는 Where를 써요.'],
    ['I _____ watch a movie tomorrow.', '나는 내일 영화를 볼 거야.', ['will', 'did', 'was', 'does'], 'will', '미래를 나타낼 때는 will + 동사원형을 써요.'],
    ['He _____ a book last night.', '그는 어젯밤에 책을 읽었어요.', ['read', 'reads', 'reading', 'will read'], 'read', 'last night(어젯밤)는 과거 시제예요.'],
    ['We _____ pizza for dinner yesterday.', '우리는 어제 저녁으로 피자를 먹었어요.', ['ate', 'eat', 'eats', 'eating'], 'ate', 'eat의 과거형은 ate예요.'],
    ['_____ is your favorite singer?', '네가 가장 좋아하는 가수는 누구니?', ['Who', 'Where', 'When', 'How'], 'Who', '사람을 물을 때는 Who를 써요.'],
    ['The cat is _____ the table.', '고양이가 식탁 위에 있어요.', ['on', 'in', 'under', 'at'], 'on', '표면 위에는 전치사 on을 써요.'],
  ];

  const subjects = ['He', 'She', 'Minji', 'Tom', 'My brother', 'My sister', 'The boy'];
  const verbs: [string, string, string][] = [
    ['plays', 'play', 'plays soccer'], ['reads', 'read', 'reads books'], ['likes', 'like', 'likes music'],
    ['watches', 'watch', 'watches TV'], ['draws', 'draw', 'draws pictures'], ['cooks', 'cook', 'cooks pasta'],
    ['makes', 'make', 'makes cookies'], ['rides', 'ride', 'rides a bike'], ['writes', 'write', 'writes letters'],
    ['sings', 'sing', 'sings songs'],
  ];

  for (const [sent, ko, choices, ans, exp] of grammarQs) {
    list.push({
      id: `eng_5_${pad3(seq++)}`,
      subject: 'english',
      grade: 5,
      tier: 1,
      type: 'multiple',
      prompt: `빈칸에 알맞은 말을 고르세요! "${sent}"`,
      subPrompt: ko,
      ...audio(sent.replace('_____', ans)),
      ttsLang: 'en-US',
      choices,
      answer: ans,
      explanation: exp,
    });
  }

  for (let i = 0; i < 60; i++) {
    const subj = subjects[i % subjects.length];
    const [v3, vBase, phrase] = verbs[i % verbs.length];
    const isPlural = i % 2 === 1;
    const realSubj = isPlural ? 'We' : subj;
    const ans = isPlural ? vBase : v3;
    const sent = `${realSubj} _____ ${phrase.split(' ').slice(1).join(' ')} every day.`;
    list.push({
      id: `eng_5_${pad3(seq++)}`,
      subject: 'english',
      grade: 5,
      tier: 1,
      type: 'multiple',
      prompt: `주어에 알맞은 동사 형태를 고르세요!`,
      subPrompt: sent,
      ...audio(sent.replace('_____', ans)),
      ttsLang: 'en-US',
      choices: [v3, vBase, `${vBase}ing`, `${vBase}ed`],
      answer: ans,
      explanation: isPlural
        ? `주어가 We일 때는 동사원형 ${vBase}을(를) 써요.`
        : `주어가 3인칭 단수(${realSubj})일 때는 ${v3}을(를) 써요.`,
    });
  }

  // 2) 불규칙 과거형 단답 입력 (20문제, tier 2)
  const irregulars: [string, string, string][] = [
    ['eat', 'ate', '먹다'], ['go', 'went', '가다'], ['see', 'saw', '보다'], ['come', 'came', '오다'], ['make', 'made', '만들다'],
    ['take', 'took', '가져가다'], ['give', 'gave', '주다'], ['have', 'had', '가지다'], ['do', 'did', '하다'], ['run', 'ran', '달리다'],
    ['swim', 'swam', '수영하다'], ['sing', 'sang', '노래하다'], ['drink', 'drank', '마시다'], ['write', 'wrote', '쓰다'], ['read', 'read', '읽다'],
    ['buy', 'bought', '사다'], ['meet', 'met', '만나다'], ['sleep', 'slept', '자다'], ['win', 'won', '이기다'], ['find', 'found', '찾다'],
  ];
  irregulars.forEach(([base, past, ko]) => {
    list.push({
      id: `eng_5_${pad3(seq++)}`,
      subject: 'english',
      grade: 5,
      tier: 2,
      type: 'input',
      prompt: `동사 "${base}(${ko})"의 과거형을 입력하세요!`,
      subPrompt: `${base} → ?`,
      ...audio(`${base}, ${past}`, null, base === 'read' ? 'read-present-past' : undefined),
      ttsLang: 'en-US',
      answer: past,
      inputHint: `${past[0]}${'_'.repeat(Math.max(1, past.length - 1))} (${past.length}글자)`,
      inputMode: 'text',
      explanation: `${base}(${ko})의 과거형은 ${past}예요.`,
    });
  });

  // 3) 문장 순서 조합 (10문제, tier 3)
  const orders: [string[], string, string][] = [
    [['I', 'like', 'listening to', 'music'], 'I like listening to music', '나는 음악 듣는 것을 좋아해.'],
    [['She', 'will', 'visit', 'Busan'], 'She will visit Busan', '그녀는 부산을 방문할 거야.'],
    [['My', 'pet', 'is', 'very', 'cute'], 'My pet is very cute', '내 펫은 아주 귀여워.'],
    [['We', 'played', 'soccer', 'yesterday'], 'We played soccer yesterday', '우리는 어제 축구를 했어.'],
    [['He', 'can', 'swim', 'very', 'well'], 'He can swim very well', '그는 수영을 아주 잘해.'],
    [['They', 'are', 'reading', 'books', 'now'], 'They are reading books now', '그들은 지금 책을 읽고 있어.'],
    [['You', 'must', 'keep', 'your', 'promise'], 'You must keep your promise', '너는 약속을 지켜야 해.'],
    [['I', 'ate', 'sweet', 'cake', 'yesterday'], 'I ate sweet cake yesterday', '나는 어제 달콤한 케이크를 먹었어.'],
    [['Where', 'do', 'you', 'live', 'now'], 'Where do you live now', '너는 지금 어디에 사니?'],
    [['We', 'will', 'help', 'our', 'friends'], 'We will help our friends', '우리는 친구들을 도울 거야.'],
  ];
  orders.forEach(([words, ans, ko]) => {
    list.push({
      id: `eng_5_${pad3(seq++)}`,
      subject: 'english',
      grade: 5,
      tier: 3,
      type: 'order',
      prompt: '단어를 순서대로 눌러 문장을 완성하세요!',
      subPrompt: ko,
      ...audio(ans),
      ttsLang: 'en-US',
      orderWords: words,
      answer: ans,
      explanation: `바른 어순은 "${ans}"이에요.`,
    });
  });

  return list;
}

/** 6단계(초6) 100문제: 중등 예비 영단어·비교급·접속사·문장 배열 */
function buildEnglishGrade6(): QuizQuestion[] {
  const vocab6: [string, string][] = [
    ['important', '중요한'], ['protect', '보호하다'], ['environment', '환경'], ['future', '미래'], ['healthy', '건강한'],
    ['scientist', '과학자'], ['discover', '발견하다'], ['invent', '발명하다'], ['remember', '기억하다'], ['decide', '결정하다'],
    ['believe', '믿다'], ['improve', '향상시키다'], ['practice', '연습하다'], ['promise', '약속하다'], ['prepare', '준비하다'],
    ['popular', '인기 있는'], ['famous', '유명한'], ['delicious', '맛있는'], ['exciting', '신나는'], ['wonderful', '멋진'],
    ['different', '다른'], ['special', '특별한'], ['possible', '가능한'], ['careful', '조심스러운'], ['honest', '정직한'],
    ['brave', '용감한'], ['polite', '예의 바른'], ['curious', '호기심 많은'], ['creative', '창의적인'], ['confident', '자신감 있는'],
    ['culture', '문화'], ['history', '역사'], ['nature', '자연'], ['energy', '에너지'], ['planet', '행성'],
    ['journey', '여행'], ['challenge', '도전'], ['success', '성공'], ['dream', '꿈'], ['hope', '희망'],
    ['because', '~ 때문에'], ['although', '비록 ~일지라도'], ['however', '그러나'], ['therefore', '그러므로'], ['finally', '마침내'],
    ['usually', '보통'], ['always', '항상'], ['sometimes', '가끔'], ['together', '함께'], ['already', '이미'],
  ];
  const koPool = vocab6.map((v) => v[1]);
  const enPool = vocab6.map((v) => v[0]);
  const list: QuizQuestion[] = [];
  let seq = 1;

  // 70문제 (tier 1): 중등 예비 영단어 뜻 매칭 (50개) + 영단어 역매칭 (20개)
  vocab6.forEach(([en, ko], i) => {
    const [w1, w2, w3] = pickWrong(koPool, ko, i + 3);
    list.push({
      id: `eng_6_${pad3(seq++)}`,
      subject: 'english',
      grade: 6,
      tier: 1,
      type: 'multiple',
      prompt: `"${en}"의 뜻으로 가장 알맞은 것은?`,
      subPrompt: `⭐ ${en}`,
      ...audio(en, en),
      ttsLang: 'en-US',
      choices: [ko, w1, w2, w3],
      answer: ko,
      explanation: `${en}은(는) "${ko}"라는 핵심 어휘예요.`,
    });
  });
  for (let i = 0; i < 20; i++) {
    const [en, ko] = vocab6[i];
    const [w1, w2, w3] = pickWrong(enPool, en, i + 9);
    list.push({
      id: `eng_6_${pad3(seq++)}`,
      subject: 'english',
      grade: 6,
      tier: 1,
      type: 'multiple',
      prompt: `"${ko}"를 뜻하는 영어 단어는?`,
      subPrompt: `뜻: ${ko}`,
      ...audio(en),
      ttsLang: 'en-US',
      choices: [en, w1, w2, w3],
      answer: en,
      explanation: `"${ko}"는 영어로 ${en}이에요.`,
    });
  }

  // 20문제 (tier 2): 비교급·철자 단답 입력
  const comps: [string, string, string][] = [
    ['tall', 'taller', '키가 더 큰'], ['fast', 'faster', '더 빠른'], ['big', 'bigger', '더 큰'], ['hot', 'hotter', '더 더운'], ['cold', 'colder', '더 추운'],
    ['long', 'longer', '더 긴'], ['short', 'shorter', '더 짧은'], ['strong', 'stronger', '더 강한'], ['bright', 'brighter', '더 밝은'], ['smart', 'smarter', '더 똑똑한'],
    ['happy', 'happier', '더 행복한'], ['easy', 'easier', '더 쉬운'], ['heavy', 'heavier', '더 무거운'], ['early', 'earlier', '더 이른'], ['young', 'younger', '더 어린'],
    ['old', 'older', '더 나이 든'], ['warm', 'warmer', '더 따뜻한'], ['high', 'higher', '더 높은'], ['deep', 'deeper', '더 깊은'], ['kind', 'kinder', '더 친절한'],
  ];
  comps.forEach(([base, comp, ko]) => {
    list.push({
      id: `eng_6_${pad3(seq++)}`,
      subject: 'english',
      grade: 6,
      tier: 2,
      type: 'input',
      prompt: `"${base}"의 비교급(${ko})을 입력하세요!`,
      subPrompt: `${base} → ?`,
      ...audio(`${base}, ${comp}`),
      ttsLang: 'en-US',
      answer: comp,
      inputHint: `${comp[0]}${'_'.repeat(comp.length - 1)} (${comp.length}글자)`,
      inputMode: 'text',
      explanation: `${base}의 비교급은 ${comp}이에요.`,
    });
  });

  // 10문제 (tier 3): 문장 배열
  const orders6: [string[], string, string][] = [
    [['I', 'want', 'to', 'travel', 'around the world'], 'I want to travel around the world', '나는 세계 여행을 하고 싶어요.'],
    [['We', 'should', 'save', 'water', 'every day'], 'We should save water every day', '우리는 매일 물을 아껴야 해요.'],
    [['This', 'is', 'the', 'biggest', 'star'], 'This is the biggest star', '이것은 가장 큰 별이에요.'],
    [['How', 'long', 'does', 'it', 'take'], 'How long does it take', '시간이 얼마나 걸리나요?'],
    [['I', 'am', 'excited', 'about', 'the trip'], 'I am excited about the trip', '나는 그 여행이 정말 기대돼요.'],
    [['She', 'is', 'taller', 'than', 'me'], 'She is taller than me', '그녀는 나보다 키가 더 커요.'],
    [['I', 'stayed', 'home', 'because', 'it rained'], 'I stayed home because it rained', '비가 와서 집에 머물렀어요.'],
    [['We', 'need', 'to', 'protect', 'the Earth'], 'We need to protect the Earth', '우리는 지구를 보호해야 해요.'],
    [['He', 'wants', 'to', 'become', 'a scientist'], 'He wants to become a scientist', '그는 과학자가 되고 싶어요.'],
    [['Reading', 'books', 'makes', 'us', 'smarter'], 'Reading books makes us smarter', '책을 읽는 것은 우리를 더 똑똑하게 해요.'],
  ];
  orders6.forEach(([words, ans, ko]) => {
    list.push({
      id: `eng_6_${pad3(seq++)}`,
      subject: 'english',
      grade: 6,
      tier: 3,
      type: 'order',
      prompt: '단어를 바른 순서로 배열해 문장을 완성하세요!',
      subPrompt: ko,
      ...audio(ans),
      ttsLang: 'en-US',
      orderWords: words,
      answer: ans,
      explanation: `바른 영어 문장은 "${ans}"이에요.`,
    });
  });

  return list;
}

/** 영어 1~6단계 각 100문제 = 총 600문제 */
export const ENGLISH_QUIZZES: QuizQuestion[] = [
  ...buildEnglishGrade1(),
  ...buildEnglishGrade2(),
  ...buildEnglishGrade3(),
  ...buildEnglishGrade4(),
  ...buildEnglishGrade5(),
  ...buildEnglishGrade6(),
];
