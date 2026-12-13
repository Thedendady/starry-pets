import type { QuizQuestion } from '../types/quiz';
import { shuffleArray } from './quizzes';

export type PhonicsLevel = 1 | 2 | 3;
export type EnglishTestMode = 'definition' | 'blank' | 'meaning' | 'spelling';

export interface PhonicsWordEntry {
  id: string;
  level: PhonicsLevel;
  word: string;
  /** 파닉스 음절/패턴 색상 구분용 조각 */
  phonicsChunks: string[];
  emoji: string;
  meaningKo: string;
  definitionEn: string;
  exampleEn: string;
  exampleBlankEn: string;
  exampleKo: string;
}

export const PHONICS_LEVEL_META: Record<
  PhonicsLevel,
  { label: string; desc: string }
> = {
  1: { label: '1단계 · 알파벳·단모음', desc: 'CVC 기초 단어' },
  2: { label: '2단계 · 이중자음·매직E', desc: 'sh/ch/th · 장모음' },
  3: { label: '3단계 · 이중모음·복음절', desc: 'oa/ea/ai · 동사·형용사' },
};

export const ENGLISH_TEST_MODE_META: Record<
  EnglishTestMode,
  { label: string; areaKey: string }
> = {
  definition: { label: '영영 풀이', areaKey: 'eng_phonics_def' },
  blank: { label: '예문 빈칸', areaKey: 'eng_phonics_blank' },
  meaning: { label: '뜻 맞추기', areaKey: 'eng_phonics_meaning' },
  spelling: { label: '스펠링', areaKey: 'eng_phonics_spelling' },
};

export const PHONICS_WORDS: PhonicsWordEntry[] = [
  // ===== 1단계: 알파벳 음가 · 단모음 CVC 기초 =====
  { id: 'cat', level: 1, word: 'cat', phonicsChunks: ['c', 'a', 't'], emoji: '🐱', meaningKo: '고양이', definitionEn: 'A small cute pet that says meow.', exampleEn: 'The cat sleeps on the bed.', exampleBlankEn: 'The ___ sleeps on the bed.', exampleKo: '고양이가 침대 위에서 자요.' },
  { id: 'dog', level: 1, word: 'dog', phonicsChunks: ['d', 'o', 'g'], emoji: '🐶', meaningKo: '강아지', definitionEn: 'A friendly pet that likes to run and bark.', exampleEn: 'My dog loves to play.', exampleBlankEn: 'My ___ loves to play.', exampleKo: '내 강아지는 노는 것을 좋아해요.' },
  { id: 'sun', level: 1, word: 'sun', phonicsChunks: ['s', 'u', 'n'], emoji: '☀️', meaningKo: '해, 태양', definitionEn: 'The bright yellow star in the daytime sky.', exampleEn: 'The sun is warm today.', exampleBlankEn: 'The ___ is warm today.', exampleKo: '오늘 해가 따뜻해요.' },
  { id: 'hat', level: 1, word: 'hat', phonicsChunks: ['h', 'a', 't'], emoji: '🎩', meaningKo: '모자', definitionEn: 'Something you wear on your head.', exampleEn: 'Put on your yellow hat.', exampleBlankEn: 'Put on your yellow ___.', exampleKo: '노란 모자를 써요.' },
  { id: 'bed', level: 1, word: 'bed', phonicsChunks: ['b', 'e', 'd'], emoji: '🛏️', meaningKo: '침대', definitionEn: 'A soft place where you sleep at night.', exampleEn: 'I jump into my warm bed.', exampleBlankEn: 'I jump into my warm ___.', exampleKo: '따뜻한 침대로 쏙 들어가요.' },
  { id: 'cup', level: 1, word: 'cup', phonicsChunks: ['c', 'u', 'p'], emoji: '🥤', meaningKo: '컵', definitionEn: 'You hold this to drink water or milk.', exampleEn: 'Drink milk from the cup.', exampleBlankEn: 'Drink milk from the ___.', exampleKo: '컵으로 우유를 마셔요.' },
  { id: 'pig', level: 1, word: 'pig', phonicsChunks: ['p', 'i', 'g'], emoji: '🐷', meaningKo: '돼지', definitionEn: 'A pink farm animal with a curly tail.', exampleEn: 'The pink pig is happy.', exampleBlankEn: 'The pink ___ is happy.', exampleKo: '분홍 돼지가 행복해요.' },
  { id: 'bus', level: 1, word: 'bus', phonicsChunks: ['b', 'u', 's'], emoji: '🚌', meaningKo: '버스', definitionEn: 'A big vehicle that carries many people.', exampleEn: 'We ride the school bus.', exampleBlankEn: 'We ride the school ___.', exampleKo: '우리는 학교 버스를 타요.' },
  { id: 'fox', level: 1, word: 'fox', phonicsChunks: ['f', 'o', 'x'], emoji: '🦊', meaningKo: '여우', definitionEn: 'An orange forest animal with a fluffy tail.', exampleEn: 'The fox runs in the forest.', exampleBlankEn: 'The ___ runs in the forest.', exampleKo: '여우가 숲속을 달려요.' },
  { id: 'map', level: 1, word: 'map', phonicsChunks: ['m', 'a', 'p'], emoji: '🗺️', meaningKo: '지도', definitionEn: 'A picture that shows where places are.', exampleEn: 'Look at the treasure map.', exampleBlankEn: 'Look at the treasure ___.', exampleKo: '보물 지도를 봐요.' },
  { id: 'box', level: 1, word: 'box', phonicsChunks: ['b', 'o', 'x'], emoji: '📦', meaningKo: '상자', definitionEn: 'A square container to keep toys inside.', exampleEn: 'Open the gift box.', exampleBlankEn: 'Open the gift ___.', exampleKo: '선물 상자를 열어요.' },
  { id: 'jam', level: 1, word: 'jam', phonicsChunks: ['j', 'a', 'm'], emoji: '🍓', meaningKo: '잼', definitionEn: 'Sweet fruit spread you put on bread.', exampleEn: 'I like strawberry jam.', exampleBlankEn: 'I like strawberry ___.', exampleKo: '나는 딸기잼을 좋아해요.' },

  // ===== 2단계: 이중자음 sh/ch/th · 장모음 매직E · 기초 필수 어휘 =====
  { id: 'ship', level: 2, word: 'ship', phonicsChunks: ['sh', 'i', 'p'], emoji: '🚢', meaningKo: '배', definitionEn: 'A very big boat that sails on the sea.', exampleEn: 'The ship sails across the ocean.', exampleBlankEn: 'The ___ sails across the ocean.', exampleKo: '배가 바다를 건너 항해해요.' },
  { id: 'fish', level: 2, word: 'fish', phonicsChunks: ['f', 'i', 'sh'], emoji: '🐟', meaningKo: '물고기', definitionEn: 'An animal that swims in water with fins.', exampleEn: 'A blue fish swims fast.', exampleBlankEn: 'A blue ___ swims fast.', exampleKo: '파란 물고기가 빠르게 헤엄쳐요.' },
  { id: 'cake', level: 2, word: 'cake', phonicsChunks: ['c', 'a', 'k', 'e'], emoji: '🎂', meaningKo: '케이크', definitionEn: 'A sweet baked food we eat on birthdays.', exampleEn: 'We share a birthday cake.', exampleBlankEn: 'We share a birthday ___.', exampleKo: '우리는 생일 케이크를 나눠 먹어요.' },
  { id: 'bike', level: 2, word: 'bike', phonicsChunks: ['b', 'i', 'k', 'e'], emoji: '🚲', meaningKo: '자전거', definitionEn: 'It has two wheels and you pedal it.', exampleEn: 'I ride my bike in the park.', exampleBlankEn: 'I ride my ___ in the park.', exampleKo: '나는 공원에서 자전거를 타요.' },
  { id: 'chair', level: 2, word: 'chair', phonicsChunks: ['ch', 'air'], emoji: '🪑', meaningKo: '의자', definitionEn: 'A seat with four legs and a back.', exampleEn: 'Please sit on the chair.', exampleBlankEn: 'Please sit on the ___.', exampleKo: '의자에 앉아 주세요.' },
  { id: 'cheese', level: 2, word: 'cheese', phonicsChunks: ['ch', 'ee', 'se'], emoji: '🧀', meaningKo: '치즈', definitionEn: 'A yellow food made from milk.', exampleEn: 'The mouse loves yellow cheese.', exampleBlankEn: 'The mouse loves yellow ___.', exampleKo: '생쥐는 노란 치즈를 좋아해요.' },
  { id: 'bath', level: 2, word: 'bath', phonicsChunks: ['b', 'a', 'th'], emoji: '🛁', meaningKo: '목욕', definitionEn: 'Washing your body in warm bubbly water.', exampleEn: 'My puppy takes a warm bath.', exampleBlankEn: 'My puppy takes a warm ___.', exampleKo: '내 강아지가 따뜻한 목욕을 해요.' },
  { id: 'kite', level: 2, word: 'kite', phonicsChunks: ['k', 'i', 't', 'e'], emoji: '🪁', meaningKo: '연', definitionEn: 'A paper toy that flies high in the wind.', exampleEn: 'Fly the kite in the sky.', exampleBlankEn: 'Fly the ___ in the sky.', exampleKo: '하늘 높이 연을 날려요.' },
  { id: 'rose', level: 2, word: 'rose', phonicsChunks: ['r', 'o', 's', 'e'], emoji: '🌹', meaningKo: '장미', definitionEn: 'A pretty red flower with a sweet smell.', exampleEn: 'She picks a red rose.', exampleBlankEn: 'She picks a red ___.', exampleKo: '그녀가 빨간 장미를 꺾어요.' },
  { id: 'star', level: 2, word: 'star', phonicsChunks: ['st', 'ar'], emoji: '⭐', meaningKo: '별', definitionEn: 'A tiny bright light shining in the night sky.', exampleEn: 'Make a wish on a star.', exampleBlankEn: 'Make a wish on a ___.', exampleKo: '별을 보고 소원을 빌어요.' },
  { id: 'moon', level: 2, word: 'moon', phonicsChunks: ['m', 'oo', 'n'], emoji: '🌙', meaningKo: '달', definitionEn: 'The round silver light we see at night.', exampleEn: 'The moon glows above the roof.', exampleBlankEn: 'The ___ glows above the roof.', exampleKo: '달이 지붕 위에서 빛나요.' },
  { id: 'tree', level: 2, word: 'tree', phonicsChunks: ['tr', 'ee'], emoji: '🌳', meaningKo: '나무', definitionEn: 'A tall plant with a trunk and green leaves.', exampleEn: 'Birds sing in the tall tree.', exampleBlankEn: 'Birds sing in the tall ___.', exampleKo: '새들이 큰 나무에서 노래해요.' },

  // ===== 3단계: 이중모음 oa/ea/ai · 복음절 · 기초 동사/형용사 =====
  { id: 'boat', level: 3, word: 'boat', phonicsChunks: ['b', 'oa', 't'], emoji: '⛵', meaningKo: '보트, 작은 배', definitionEn: 'A small vessel that floats on a lake or river.', exampleEn: 'Row the boat gently.', exampleBlankEn: 'Row the ___ gently.', exampleKo: '보트를 부드럽게 저어요.' },
  { id: 'rain', level: 3, word: 'rain', phonicsChunks: ['r', 'ai', 'n'], emoji: '🌧️', meaningKo: '비', definitionEn: 'Drops of water falling from gray clouds.', exampleEn: 'Take an umbrella in the rain.', exampleBlankEn: 'Take an umbrella in the ___.', exampleKo: '비가 올 때 우산을 챙겨요.' },
  { id: 'leaf', level: 3, word: 'leaf', phonicsChunks: ['l', 'ea', 'f'], emoji: '🍃', meaningKo: '나뭇잎', definitionEn: 'A flat green part growing on a tree branch.', exampleEn: 'A green leaf falls softly.', exampleBlankEn: 'A green ___ falls softly.', exampleKo: '초록 나뭇잎이 살포시 떨어져요.' },
  { id: 'train', level: 3, word: 'train', phonicsChunks: ['tr', 'ai', 'n'], emoji: '🚂', meaningKo: '기차', definitionEn: 'Long connected cars that run on iron tracks.', exampleEn: 'The toy train goes choo-choo.', exampleBlankEn: 'The toy ___ goes choo-choo.', exampleKo: '장난감 기차가 칙칙폭폭 달려요.' },
  { id: 'cloud', level: 3, word: 'cloud', phonicsChunks: ['cl', 'ou', 'd'], emoji: '☁️', meaningKo: '구름', definitionEn: 'A soft white puff floating high in the sky.', exampleEn: 'A fluffy cloud looks like a sheep.', exampleBlankEn: 'A fluffy ___ looks like a sheep.', exampleKo: '폭신한 구름이 양처럼 보여요.' },
  { id: 'happy', level: 3, word: 'happy', phonicsChunks: ['hap', 'py'], emoji: '😊', meaningKo: '행복한', definitionEn: 'Feeling glad, joyful, and ready to smile.', exampleEn: 'My pet feels happy today.', exampleBlankEn: 'My pet feels ___ today.', exampleKo: '내 펫은 오늘 행복해요.' },
  { id: 'brave', level: 3, word: 'brave', phonicsChunks: ['br', 'a', 'v', 'e'], emoji: '🦁', meaningKo: '용감한', definitionEn: 'Not afraid to try something hard or new.', exampleEn: 'The brave puppy starts an adventure.', exampleBlankEn: 'The ___ puppy starts an adventure.', exampleKo: '용감한 강아지가 모험을 시작해요.' },
  { id: 'sleep', level: 3, word: 'sleep', phonicsChunks: ['sl', 'ee', 'p'], emoji: '😴', meaningKo: '자다', definitionEn: 'To close your eyes and rest at night.', exampleEn: 'I sleep well after studying.', exampleBlankEn: 'I ___ well after studying.', exampleKo: '공부한 뒤에 푹 자요.' },
  { id: 'smile', level: 3, word: 'smile', phonicsChunks: ['sm', 'i', 'l', 'e'], emoji: '😄', meaningKo: '미소 짓다', definitionEn: 'To curve your mouth up when you are glad.', exampleEn: 'Give your friend a big smile.', exampleBlankEn: 'Give your friend a big ___.', exampleKo: '친구에게 환한 미소를 지어요.' },
  { id: 'garden', level: 3, word: 'garden', phonicsChunks: ['gar', 'den'], emoji: '🌷', meaningKo: '정원', definitionEn: 'A pretty yard where flowers and plants grow.', exampleEn: 'Flowers bloom in the garden.', exampleBlankEn: 'Flowers bloom in the ___.', exampleKo: '정원에 꽃이 피어요.' },
  { id: 'rabbit', level: 3, word: 'rabbit', phonicsChunks: ['rab', 'bit'], emoji: '🐰', meaningKo: '토끼', definitionEn: 'A soft hopping animal with two long ears.', exampleEn: 'The white rabbit hops fast.', exampleBlankEn: 'The white ___ hops fast.', exampleKo: '하얀 토끼가 빠르게 깡충 뛰어요.' },
  { id: 'pencil', level: 3, word: 'pencil', phonicsChunks: ['pen', 'cil'], emoji: '✏️', meaningKo: '연필', definitionEn: 'A wooden tool used to write or draw.', exampleEn: 'I draw a star with a pencil.', exampleBlankEn: 'I draw a star with a ___.', exampleKo: '연필로 별을 그려요.' },
];

const MODE_PREFIX: Record<EnglishTestMode, string> = {
  definition: 'eng_ph_def_',
  blank: 'eng_ph_blk_',
  meaning: 'eng_ph_mng_',
  spelling: 'eng_ph_spl_',
};

/** 파닉스 단어와 테스트 유형으로 QuizQuestion 1건 생성 */
export function makePhonicsQuestion(
  entry: PhonicsWordEntry,
  mode: EnglishTestMode,
  allPool: PhonicsWordEntry[],
): QuizQuestion {
  const distractors = shuffleArray(
    allPool.filter((w) => w.id !== entry.id),
  ).slice(0, 3);
  const id = `${MODE_PREFIX[mode]}${entry.id}`;
  const grade = entry.level === 1 ? 1 : entry.level === 2 ? 2 : 3;
  const englishMeta = {
    mode,
    word: entry.word,
    phonicsChunks: entry.phonicsChunks,
    emoji: entry.emoji,
    meaningKo: entry.meaningKo,
    definitionEn: entry.definitionEn,
    exampleEn: entry.exampleEn,
    exampleKo: entry.exampleKo,
  };

  if (mode === 'definition') {
    return {
      id,
      subject: 'english',
      grade,
      tier: entry.level,
      type: 'multiple',
      areaKey: 'eng_phonics_def',
      prompt: '설명에 맞는 영어 단어를 고르세요',
      subPrompt: `${entry.emoji} "${entry.definitionEn}"`,
      ttsText: entry.definitionEn,
      ttsLang: 'en-US',
      choices: shuffleArray([entry.word, ...distractors.map((d) => d.word)]),
      answer: entry.word,
      explanation: `${entry.word} = ${entry.meaningKo} (${entry.exampleKo})`,
      englishMeta,
    };
  }

  if (mode === 'blank') {
    return {
      id,
      subject: 'english',
      grade,
      tier: entry.level,
      type: 'multiple',
      areaKey: 'eng_phonics_blank',
      prompt: '빈칸에 알맞은 영어 단어를 고르세요',
      subPrompt: `${entry.exampleBlankEn}\n(${entry.exampleKo})`,
      ttsText: entry.exampleEn,
      ttsLang: 'en-US',
      choices: shuffleArray([entry.word, ...distractors.map((d) => d.word)]),
      answer: entry.word,
      explanation: `완성 문장: ${entry.exampleEn} (${entry.meaningKo})`,
      englishMeta,
    };
  }

  if (mode === 'meaning') {
    return {
      id,
      subject: 'english',
      grade,
      tier: entry.level,
      type: 'multiple',
      areaKey: 'eng_phonics_meaning',
      prompt: `'${entry.word}'의 한글 뜻은 무엇일까요?`,
      subPrompt: `${entry.emoji} ${entry.definitionEn}`,
      ttsText: entry.word,
      ttsLang: 'en-US',
      choices: shuffleArray([entry.meaningKo, ...distractors.map((d) => d.meaningKo)]),
      answer: entry.meaningKo,
      explanation: `${entry.word}는 '${entry.meaningKo}'라는 뜻이에요!`,
      englishMeta,
    };
  }

  // spelling: 스펠링 맞추기 (진입 시 정답 단어 대신 영영 풀이/예문을 재생하고, 단어 발음은 [단어 듣기] 버튼 클릭 시 재생)
  return {
    id,
    subject: 'english',
    grade,
    tier: entry.level,
    type: 'order',
    areaKey: 'eng_phonics_spelling',
    prompt: '알파벳 카드를 순서대로 눌러 단어를 완성하세요',
    subPrompt: `${entry.emoji} ${entry.definitionEn}`,
    ttsText: entry.definitionEn,
    ttsLang: 'en-US',
    orderWords: shuffleArray(entry.word.split('')),
    answer: entry.word.split('').join(' '),
    explanation: `정답 스펠링: ${entry.word} (${entry.meaningKo})`,
    englishMeta,
  };
}

/**
 * 영어 파닉스 4대 테스트 세트 빌더
 * - recentQuestionIds 중복 차단
 * - 같은 단어라도 4가지 유형 순환 출제 가능
 */
export function buildEnglishPhonicsTestSet(
  level: PhonicsLevel,
  mode: EnglishTestMode | 'mixed',
  recentIds: string[] = [],
  count = 10,
): QuizQuestion[] {
  const levelWords = PHONICS_WORDS.filter((w) => w.level === level);
  const modes: EnglishTestMode[] =
    mode === 'mixed'
      ? ['definition', 'blank', 'meaning', 'spelling']
      : [mode];

  const recentSet = new Set(recentIds);
  const candidates: QuizQuestion[] = [];
  const shuffledWords = shuffleArray(levelWords);

  for (let i = 0; i < shuffledWords.length; i++) {
    const w = shuffledWords[i];
    const pickedMode = modes[i % modes.length];
    candidates.push(makePhonicsQuestion(w, pickedMode, levelWords));
  }

  // 부족할 경우 다른 유형으로 순환 추가
  if (candidates.length < count) {
    for (const m of ['definition', 'blank', 'meaning', 'spelling'] as EnglishTestMode[]) {
      for (const w of shuffleArray(levelWords)) {
        const q = makePhonicsQuestion(w, m, levelWords);
        if (!candidates.some((c) => c.id === q.id)) {
          candidates.push(q);
        }
        if (candidates.length >= count + 6) break;
      }
      if (candidates.length >= count + 6) break;
    }
  }

  const fresh = candidates.filter((q) => !recentSet.has(q.id));
  const fallback = candidates.filter((q) => recentSet.has(q.id));
  return shuffleArray([...fresh, ...fallback].slice(0, count));
}

const KINDERGARTEN_ALPHA_PAIRS: { upper: string; lower: string; word: string; emoji: string }[] = [
  { upper: 'A', lower: 'a', word: 'apple', emoji: '🍎' },
  { upper: 'B', lower: 'b', word: 'ball', emoji: '⚽' },
  { upper: 'C', lower: 'c', word: 'cat', emoji: '🐱' },
  { upper: 'D', lower: 'd', word: 'dog', emoji: '🐶' },
  { upper: 'E', lower: 'e', word: 'egg', emoji: '🥚' },
  { upper: 'F', lower: 'f', word: 'fish', emoji: '🐟' },
  { upper: 'H', lower: 'h', word: 'hat', emoji: '🎩' },
  { upper: 'M', lower: 'm', word: 'moon', emoji: '🌙' },
  { upper: 'P', lower: 'p', word: 'pig', emoji: '🐷' },
  { upper: 'S', lower: 's', word: 'sun', emoji: '☀️' },
];

const KINDERGARTEN_SOUND_WORDS = PHONICS_WORDS.filter((w) => w.level === 1);

/**
 * 유치원 1단계 전용 영어 퀴즈 빌더
 * - 영영 풀이, 예문 빈칸, 스펠링 조립 제외
 * - 오직 [알파벳 대소문자 모양·소리 매칭] + [그림/이모지 + 단어 소리 듣고 고르기]만 출제
 */
export function buildKindergartenEnglishSet(
  recentIds: string[] = [],
  count = 10,
): QuizQuestion[] {
  const recentSet = new Set(recentIds);
  const candidates: QuizQuestion[] = [];

  // 1) 알파벳 대소문자 모양·소리 매칭
  for (const item of KINDERGARTEN_ALPHA_PAIRS) {
    const others = shuffleArray(
      KINDERGARTEN_ALPHA_PAIRS.filter((x) => x.upper !== item.upper),
    ).slice(0, 3);
    candidates.push({
      id: `eng_k1_alpha_${item.lower}`,
      subject: 'english',
      grade: 1,
      tier: 1,
      type: 'multiple',
      areaKey: 'eng_standard',
      prompt: '짝꿍 작은 알파벳을 골라요',
      subPrompt: `${item.emoji}  ${item.upper}`,
      ttsText: item.upper,
      ttsLang: 'en-US',
      choices: shuffleArray([item.lower, ...others.map((o) => o.lower)]),
      answer: item.lower,
      explanation: `큰 글자 ${item.upper}의 짝꿍은 작은 글자 ${item.lower}예요!`,
    });
  }

  // 2) 그림/이모지 + 단어 소리 듣고 고르기
  for (const w of KINDERGARTEN_SOUND_WORDS) {
    const others = shuffleArray(
      KINDERGARTEN_SOUND_WORDS.filter((x) => x.id !== w.id),
    ).slice(0, 3);
    candidates.push({
      id: `eng_k1_pic_${w.id}`,
      subject: 'english',
      grade: 1,
      tier: 1,
      type: 'multiple',
      areaKey: 'eng_standard',
      prompt: '소리를 듣고 알맞은 그림을 골라요',
      subPrompt: `🔊 ${w.word}`,
      ttsText: w.word,
      ttsLang: 'en-US',
      choices: shuffleArray([
        `${w.emoji} ${w.meaningKo}`,
        ...others.map((o) => `${o.emoji} ${o.meaningKo}`),
      ]),
      answer: `${w.emoji} ${w.meaningKo}`,
      explanation: `${w.word}는 ${w.emoji} ${w.meaningKo}예요!`,
    });
  }

  const fresh = shuffleArray(candidates.filter((q) => !recentSet.has(q.id)));
  const fallback = shuffleArray(candidates.filter((q) => recentSet.has(q.id)));
  return [...fresh, ...fallback].slice(0, count);
}

/** ID로 파닉스/유치원 확장 문제 복원 (오늘의 복습 연동용) */
export function getPhonicsQuestionById(id: string): QuizQuestion | undefined {
  if (id.startsWith('eng_k1_alpha_') || id.startsWith('eng_k1_pic_')) {
    return buildKindergartenEnglishSet([], 30).find((q) => q.id === id);
  }
  for (const mode of ['definition', 'blank', 'meaning', 'spelling'] as EnglishTestMode[]) {
    const prefix = MODE_PREFIX[mode];
    if (id.startsWith(prefix)) {
      const wordId = id.slice(prefix.length);
      const entry = PHONICS_WORDS.find((w) => w.id === wordId);
      if (entry) {
        const pool = PHONICS_WORDS.filter((w) => w.level === entry.level);
        return makePhonicsQuestion(entry, mode, pool);
      }
    }
  }
  return undefined;
}
