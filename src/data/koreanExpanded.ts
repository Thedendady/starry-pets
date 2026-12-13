import type { QuizQuestion } from '../types/quiz';
import { shuffleArray } from './quizzes';

export type KoreanExpandedLevel = 1 | 2 | 3 | 4;

export const KOREAN_EXPANDED_LEVEL_META: Record<
  KoreanExpandedLevel,
  { label: string; desc: string }
> = {
  1: { label: '1단계 · 유치원', desc: '소리 듣고 자음·모음 · 받침 없는 쉬운 낱말' },
  2: { label: '2단계 · 7세·초1', desc: '대표 받침 · 겹모음 · 쉬운 낱말' },
  3: { label: '3단계 · 초2~3', desc: '쌍자음 · 반대말 · 꾸밈말' },
  4: { label: '4단계 · 초4~6', desc: '조사 고르기 · 짧은 글 · 문장 순서' },
};

export const KOREAN_EXPANDED_POOL: QuizQuestion[] = [
  // ===== 1단계(유치원): 소리 듣고 자음·모음 찾기 + 그림 보고 받침 없는 쉬운 1~2글자 낱말만 출제 =====
  { id: 'kor_jamo_1_g', subject: 'korean', grade: 1, tier: 1, type: 'multiple', areaKey: 'kor_jamo', prompt: '소리를 듣고 알맞은 글자를 골라요', subPrompt: '🔊 기역', ttsText: '기역', ttsLang: 'ko-KR', choices: ['ㄱ', 'ㄴ', 'ㄷ', 'ㅁ'], answer: 'ㄱ', explanation: '기역은 ‘ㄱ’이에요!' },
  { id: 'kor_jamo_1_n', subject: 'korean', grade: 1, tier: 1, type: 'multiple', areaKey: 'kor_jamo', prompt: '소리를 듣고 알맞은 글자를 골라요', subPrompt: '🔊 니은', ttsText: '니은', ttsLang: 'ko-KR', choices: ['ㄴ', 'ㄱ', 'ㅅ', 'ㅇ'], answer: 'ㄴ', explanation: '니은은 ‘ㄴ’이에요!' },
  { id: 'kor_jamo_1_a', subject: 'korean', grade: 1, tier: 1, type: 'multiple', areaKey: 'kor_jamo', prompt: '소리를 듣고 알맞은 글자를 골라요', subPrompt: '🔊 아', ttsText: '아', ttsLang: 'ko-KR', choices: ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ'], answer: 'ㅏ', explanation: '‘아’ 소리는 모음 ‘ㅏ’예요!' },
  { id: 'kor_jamo_1_o', subject: 'korean', grade: 1, tier: 1, type: 'multiple', areaKey: 'kor_jamo', prompt: '소리를 듣고 알맞은 글자를 골라요', subPrompt: '🔊 오', ttsText: '오', ttsLang: 'ko-KR', choices: ['ㅗ', 'ㅏ', 'ㅜ', 'ㅣ'], answer: 'ㅗ', explanation: '‘오’ 소리는 모음 ‘ㅗ’예요!' },
  { id: 'kor_listen_1_nabi', subject: 'korean', grade: 1, tier: 1, type: 'multiple', areaKey: 'kor_listen', prompt: '그림을 보고 알맞은 낱말을 골라요', subPrompt: '🦋', ttsText: '나비', ttsLang: 'ko-KR', choices: ['나비', '다리', '바지', '오리'], answer: '나비', explanation: '예쁜 🦋은 ‘나비’예요!' },
  { id: 'kor_listen_1_moja', subject: 'korean', grade: 1, tier: 1, type: 'multiple', areaKey: 'kor_listen', prompt: '그림을 보고 알맞은 낱말을 골라요', subPrompt: '🎩', ttsText: '모자', ttsLang: 'ko-KR', choices: ['모자', '사자', '바다', '피자'], answer: '모자', explanation: '머리에 쓰는 🎩는 ‘모자’예요!' },
  { id: 'kor_listen_1_namu', subject: 'korean', grade: 1, tier: 1, type: 'multiple', areaKey: 'kor_listen', prompt: '그림을 보고 알맞은 낱말을 골라요', subPrompt: '🌳', ttsText: '나무', ttsLang: 'ko-KR', choices: ['나무', '우유', '오리', '구두'], answer: '나무', explanation: '초록색 🌳는 ‘나무’예요!' },
  { id: 'kor_listen_1_ori', subject: 'korean', grade: 1, tier: 1, type: 'multiple', areaKey: 'kor_listen', prompt: '그림을 보고 알맞은 낱말을 골라요', subPrompt: '🦆', ttsText: '오리', ttsLang: 'ko-KR', choices: ['오리', '나비', '사자', '포도'], answer: '오리', explanation: '꽥꽥 🦆는 ‘오리’예요!' },
  { id: 'kor_listen_1_saja', subject: 'korean', grade: 1, tier: 1, type: 'multiple', areaKey: 'kor_listen', prompt: '그림을 보고 알맞은 낱말을 골라요', subPrompt: '🦁', ttsText: '사자', ttsLang: 'ko-KR', choices: ['사자', '모자', '바다', '나무'], answer: '사자', explanation: '어흥 🦁는 ‘사자’예요!' },
  { id: 'kor_listen_1_podo', subject: 'korean', grade: 1, tier: 1, type: 'multiple', areaKey: 'kor_listen', prompt: '그림을 보고 알맞은 낱말을 골라요', subPrompt: '🍇', ttsText: '포도', ttsLang: 'ko-KR', choices: ['포도', '바나나', '오리', '모자'], answer: '포도', explanation: '보라색 🍇는 ‘포도’예요!' },

  // ===== 2단계: 대표 받침 · 겹모음 =====
  { id: 'kor_jamo_2_gom', subject: 'korean', grade: 2, tier: 1, type: 'multiple', areaKey: 'kor_jamo', prompt: '‘고’ 아래에 받침 ‘ㅁ’을 넣으면 어떤 글자가 될까요?', subPrompt: '고 + 받침 ㅁ = ?', choices: ['곰', '공', '곤', '곡'], answer: '곰', explanation: '고 + 받침 ㅁ = 곰(🐻)이 돼요!' },
  { id: 'kor_jamo_2_dal', subject: 'korean', grade: 2, tier: 1, type: 'multiple', areaKey: 'kor_jamo', prompt: '‘다’ 아래에 받침 ‘ㄹ’을 넣으면 어떤 글자가 될까요?', subPrompt: '다 + 받침 ㄹ = ?', choices: ['달', '단', '담', '당'], answer: '달', explanation: '다 + 받침 ㄹ = 달(🌙)이에요!' },
  { id: 'kor_jamo_2_gwa', subject: 'korean', grade: 2, tier: 2, type: 'multiple', areaKey: 'kor_jamo', prompt: '겹모음 ‘ㅘ’가 들어간 낱말을 고르세요', subPrompt: '🍎 맛있는 열매', choices: ['사과', '바나나', '수박', '딸기'], answer: '사과', explanation: '‘사과’의 ‘과’에 겹모음 ㅘ(ㅗ+ㅏ)가 들어 있어요!' },
  { id: 'kor_listen_2_byeol', subject: 'korean', grade: 2, tier: 1, type: 'multiple', areaKey: 'kor_listen', prompt: '소리를 듣고 알맞은 낱말을 고르세요', subPrompt: '⭐', ttsText: '별빛', ttsLang: 'ko-KR', choices: ['별빛', '달빛', '햇빛', '불빛'], answer: '별빛', explanation: '들려준 낱말은 ‘별빛’이에요!' },
  { id: 'kor_listen_2_gwaja', subject: 'korean', grade: 2, tier: 1, type: 'multiple', areaKey: 'kor_listen', prompt: '소리를 듣고 알맞은 낱말을 고르세요', subPrompt: '🍪', ttsText: '과자', ttsLang: 'ko-KR', choices: ['과자', '사자', '모자', '의자'], answer: '과자', explanation: '들려준 낱말은 ‘과자’예요!' },
  { id: 'kor_vocab_2_fast', subject: 'korean', grade: 2, tier: 1, type: 'multiple', areaKey: 'kor_vocab', prompt: '‘빠르다’의 반대말은 무엇일까요?', subPrompt: '🐇 빠르다 ↔ 🐢 ?', choices: ['느리다', '높다', '밝다', '가볍다'], answer: '느리다', explanation: '‘빠르다’의 반대말은 ‘느리다’예요!' },
  { id: 'kor_vocab_2_cloud', subject: 'korean', grade: 2, tier: 2, type: 'multiple', areaKey: 'kor_vocab', prompt: '구름을 꾸며 주는 말로 가장 알맞은 것은?', subPrompt: '(     ) 구름이 둥실 떠 있어요.', choices: ['몽글몽글한', '딱딱한', '매운', '시끄러운'], answer: '몽글몽글한', explanation: '부드러운 구름에는 ‘몽글몽글한’이 잘 어울려요!' },
  { id: 'kor_sent_2_apple', subject: 'korean', grade: 2, tier: 2, type: 'multiple', areaKey: 'kor_sentence', prompt: '빈칸에 알맞은 조사를 고르세요', subPrompt: '나는 맛있는 사과(  ) 먹었어요.', choices: ['를', '을', '이', '은'], answer: '를', explanation: '받침이 없는 ‘사과’ 뒤에는 ‘를’을 써요!' },
  { id: 'kor_sent_2_book', subject: 'korean', grade: 2, tier: 2, type: 'multiple', areaKey: 'kor_sentence', prompt: '빈칸에 알맞은 조사를 고르세요', subPrompt: '동화책(  ) 재미있게 읽었어요.', choices: ['을', '를', '가', '는'], answer: '을', explanation: '받침이 있는 ‘동화책’ 뒤에는 ‘을’을 써요!' },
  { id: 'kor_sent_2_order', subject: 'korean', grade: 2, tier: 2, type: 'order', areaKey: 'kor_sentence', prompt: '낱말 카드를 순서대로 눌러 문장을 완성하세요', orderWords: ['코기가', '간식을', '먹어요'], answer: '코기가 간식을 먹어요', explanation: '완성 문장: 코기가 간식을 먹어요' },

  // ===== 3단계: 쌍자음 · 연음 · 어휘 확장 =====
  { id: 'kor_jamo_3_kkot', subject: 'korean', grade: 3, tier: 1, type: 'multiple', areaKey: 'kor_jamo', prompt: '쌍자음 ‘ㄲ’이 들어간 낱말을 고르세요', subPrompt: '🌸 봄에 예쁘게 피어요', choices: ['꽃밭', '하늘', '바다', '구름'], answer: '꽃밭', explanation: '‘꽃밭’의 ‘꽃’에 쌍기역(ㄲ)이 들어 있어요!' },
  { id: 'kor_jamo_3_ttalgi', subject: 'korean', grade: 3, tier: 1, type: 'multiple', areaKey: 'kor_jamo', prompt: '쌍자음 ‘ㄸ’이 들어간 과일은?', subPrompt: '🍓 새콤달콤 빨간 과일', choices: ['딸기', '포도', '참외', '복숭아'], answer: '딸기', explanation: '‘딸기’는 쌍디귿(ㄸ)으로 시작해요!' },
  { id: 'kor_listen_3_tokki', subject: 'korean', grade: 3, tier: 1, type: 'multiple', areaKey: 'kor_listen', prompt: '소리를 듣고 알맞은 낱말을 고르세요', subPrompt: '🐰', ttsText: '토끼', ttsLang: 'ko-KR', choices: ['토끼', '도끼', '코끼리', '아기'], answer: '토끼', explanation: '들려준 낱말은 ‘토끼’예요!' },
  { id: 'kor_listen_3_ppang', subject: 'korean', grade: 3, tier: 1, type: 'multiple', areaKey: 'kor_listen', prompt: '소리를 듣고 알맞은 낱말을 고르세요', subPrompt: '🥐', ttsText: '빵집', ttsLang: 'ko-KR', choices: ['빵집', '방집', '꽃집', '찻집'], answer: '빵집', explanation: '들려준 낱말은 ‘빵집’이에요!' },
  { id: 'kor_vocab_3_sim', subject: 'korean', grade: 3, tier: 2, type: 'multiple', areaKey: 'kor_vocab', prompt: '‘기쁘다’와 비슷한 뜻의 말은?', subPrompt: '😄 기쁘다 ≈ ?', choices: ['즐겁다', '슬프다', '화나다', '졸리다'], answer: '즐겁다', explanation: '‘기쁘다’와 ‘즐겁다’는 비슷한 뜻이에요!' },
  { id: 'kor_vocab_3_opp', subject: 'korean', grade: 3, tier: 2, type: 'multiple', areaKey: 'kor_vocab', prompt: '‘어둡다’의 반대말은 무엇일까요?', subPrompt: '🌙 어둡다 ↔ ☀️ ?', choices: ['밝다', '무겁다', '짧다', '좁다'], answer: '밝다', explanation: '‘어둡다’의 반대말은 ‘밝다’예요!' },
  { id: 'kor_vocab_3_sound', subject: 'korean', grade: 3, tier: 2, type: 'multiple', areaKey: 'kor_vocab', prompt: '별이 빛나는 모습을 꾸며 주는 말은?', subPrompt: '밤하늘의 별이 (     ) 빛나요.', choices: ['반짝반짝', '쿵쾅쿵쾅', '주룩주룩', '어슬렁어슬렁'], answer: '반짝반짝', explanation: '별이 빛나는 모습은 ‘반짝반짝’으로 표현해요!' },
  { id: 'kor_sent_3_eun', subject: 'korean', grade: 3, tier: 2, type: 'multiple', areaKey: 'kor_sentence', prompt: '빈칸에 알맞은 조사를 고르세요', subPrompt: '오늘(  ) 날씨가 정말 맑아요.', choices: ['은', '는', '를', '가'], answer: '은', explanation: '받침이 있는 ‘오늘’ 뒤에는 ‘은’을 써요!' },
  { id: 'kor_sent_3_order', subject: 'korean', grade: 3, tier: 2, type: 'order', areaKey: 'kor_sentence', prompt: '낱말을 순서대로 놓아 문장을 완성하세요', orderWords: ['별빛', '펫이', '방을', '꾸며요'], answer: '별빛 펫이 방을 꾸며요', explanation: '완성 문장: 별빛 펫이 방을 꾸며요' },
  { id: 'kor_sent_3_neun', subject: 'korean', grade: 3, tier: 2, type: 'multiple', areaKey: 'kor_sentence', prompt: '빈칸에 알맞은 조사를 고르세요', subPrompt: '내 친구 모찌(  ) 노래를 잘해요.', choices: ['는', '은', '을', '이'], answer: '는', explanation: '받침이 없는 ‘모찌’ 뒤에는 ‘는’을 써요!' },

  // ===== 4단계: 짧은 글 읽기 · 문장 구성 =====
  { id: 'kor_sent_4_read1', subject: 'korean', grade: 4, tier: 1, type: 'multiple', areaKey: 'kor_sentence', prompt: '짧은 글을 읽고 물음에 답하세요', subPrompt: '“구름이는 아침마다 영어 3문제를 풀고 별을 모아요.”\n구름이는 언제 영어를 풀까요?', choices: ['아침마다', '밤마다', '주말에만', '점심마다'], answer: '아침마다', explanation: '글에 ‘아침마다 영어 3문제를 푼다’고 적혀 있어요!' },
  { id: 'kor_sent_4_read2', subject: 'korean', grade: 4, tier: 2, type: 'multiple', areaKey: 'kor_sentence', prompt: '짧은 글을 읽고 알맞은 답을 고르세요', subPrompt: '“도토리 우체국에는 편지봉투 러그와 빨간 우체통이 있어요.”\n우체국에 있는 것이 아닌 것은?', choices: ['진주조개 침대', '편지봉투 러그', '빨간 우체통', '도토리 우체국'], answer: '진주조개 침대', explanation: '진주조개 침대는 산호 조개마을 가구예요!' },
  { id: 'kor_sent_4_josa', subject: 'korean', grade: 4, tier: 2, type: 'multiple', areaKey: 'kor_sentence', prompt: '문장이 자연스럽게 이어지는 말은?', subPrompt: '비가 많이 와서 (     ) 우산을 챙겼어요.', choices: ['그래서', '그러나', '그런데', '그래도'], answer: '그래서', explanation: '앞의 이유와 뒤의 결과를 이을 때는 ‘그래서’가 알맞아요!' },
  { id: 'kor_sent_4_but', subject: 'korean', grade: 4, tier: 2, type: 'multiple', areaKey: 'kor_sentence', prompt: '빈칸에 가장 알맞은 이어 주는 말은?', subPrompt: '문제가 조금 어려웠어요. (     ) 끝까지 포기하지 않았어요.', choices: ['하지만', '그래서', '왜냐하면', '따라서'], answer: '하지만', explanation: '앞뒤 내용이 반대될 때는 ‘하지만’으로 이어 줘요!' },
  { id: 'kor_sent_4_order1', subject: 'korean', grade: 4, tier: 2, type: 'order', areaKey: 'kor_sentence', prompt: '카드를 순서대로 눌러 문장을 완성하세요', orderWords: ['오늘도', '열심히', '공부해서', '별을', '모았어요'], answer: '오늘도 열심히 공부해서 별을 모았어요', explanation: '완성 문장: 오늘도 열심히 공부해서 별을 모았어요' },
  { id: 'kor_sent_4_order2', subject: 'korean', grade: 4, tier: 3, type: 'order', areaKey: 'kor_sentence', prompt: '카드를 순서대로 눌러 문장을 완성하세요', orderWords: ['용감한', '코기와', '함께', '모험을', '떠나요'], answer: '용감한 코기와 함께 모험을 떠나요', explanation: '완성 문장: 용감한 코기와 함께 모험을 떠나요' },
  { id: 'kor_vocab_4_proverb', subject: 'korean', grade: 4, tier: 2, type: 'multiple', areaKey: 'kor_vocab', prompt: '‘티끌 모아 태산’의 뜻으로 알맞은 것은?', subPrompt: '작은 별도 매일 모으면 큰 보물이 돼요!', choices: ['작은 것도 계속 모으면 커진다', '산에 올라가면 바람이 분다', '먼지를 깨끗이 청소해야 한다', '큰 돌은 들기 어렵다'], answer: '작은 것도 계속 모으면 커진다', explanation: '조금씩 꾸준히 모으면 큰 결과를 이룬다는 뜻이에요!' },
  { id: 'kor_vocab_4_opp', subject: 'korean', grade: 4, tier: 1, type: 'multiple', areaKey: 'kor_vocab', prompt: '‘부지런하다’의 반대말은 무엇일까요?', choices: ['게으르다', '씩씩하다', '친절하다', '용감하다'], answer: '게으르다', explanation: '‘부지런하다’의 반대말은 ‘게으르다’예요!' },
  { id: 'kor_listen_4_adv', subject: 'korean', grade: 4, tier: 1, type: 'multiple', areaKey: 'kor_listen', prompt: '소리를 듣고 알맞은 낱말을 고르세요', subPrompt: '🗺️', ttsText: '별빛 모험', ttsLang: 'ko-KR', choices: ['별빛 모험', '달빛 산책', '햇빛 여행', '구름 소풍'], answer: '별빛 모험', explanation: '들려준 낱말은 ‘별빛 모험’이에요!' },
  { id: 'kor_jamo_4_spell', subject: 'korean', grade: 4, tier: 2, type: 'multiple', areaKey: 'kor_jamo', prompt: '맞춤법이 올바른 문장을 고르세요', choices: ['내일 같이 놀자!', '내일 가치 놀자!', '내일 가티 놀자!', '내일 갇이 놀자!'], answer: '내일 같이 놀자!', explanation: '함께라는 뜻의 바른 표기는 ‘같이’예요!' },
];

export function buildExpandedKoreanSet(
  level: KoreanExpandedLevel,
  recentIds: string[] = [],
  focusedAreas: string[] = [],
  count = 10,
): QuizQuestion[] {
  const recentSet = new Set(recentIds);
  const levelPool = KOREAN_EXPANDED_POOL.filter((q) => q.grade === level);
  const focused = levelPool.filter((q) => q.areaKey && focusedAreas.includes(q.areaKey));
  const others = levelPool.filter((q) => !q.areaKey || !focusedAreas.includes(q.areaKey));

  const ordered = [
    ...shuffleArray(focused.filter((q) => !recentSet.has(q.id))),
    ...shuffleArray(others.filter((q) => !recentSet.has(q.id))),
    ...shuffleArray(focused.filter((q) => recentSet.has(q.id))),
    ...shuffleArray(others.filter((q) => recentSet.has(q.id))),
  ];

  return ordered.slice(0, count).map((q) => ({
    ...q,
    choices: q.choices ? shuffleArray(q.choices) : undefined,
    orderWords: q.orderWords ? shuffleArray(q.orderWords) : undefined,
  }));
}

export function getKoreanExpandedQuestionById(id: string): QuizQuestion | undefined {
  return KOREAN_EXPANDED_POOL.find((q) => q.id === id);
}
