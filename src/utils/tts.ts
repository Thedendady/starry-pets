// 원어민 Neural MP3 최우선 재생 + 고품질 Web Speech API 폴백 유틸리티

/** 현재 재생 중인 HTML5 Audio 인스턴스 */
let currentAudio: HTMLAudioElement | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesReadyPromise: Promise<SpeechSynthesisVoice[]> | null = null;

/** 허용할 고품질 영어 원어민 음성 키워드 (기계음 David/Zira 등 배제) */
const HIGH_QUALITY_EN_KEYWORDS = ['google us english', 'online', 'natural', 'samantha', 'aria', 'jenny', 'ana'];
const BLOCKED_ROBOTIC_VOICES = ['david', 'zira', 'mark', 'hazel', 'george', 'susan', 'richard'];

const PREFERRED_KO_VOICES = [
  'google 한국의',
  'microsoft sunhi',
  'sunhi',
  'yuna',
  'heami',
];

/** voiceschanged 이벤트를 기다려 브라우저 음성 목록을 안정적으로 확보 */
function ensureVoicesLoaded(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([]);
  }

  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) {
    cachedVoices = existing;
    return Promise.resolve(existing);
  }

  if (voicesReadyPromise) return voicesReadyPromise;

  voicesReadyPromise = new Promise((resolve) => {
    const finish = () => {
      const loaded = window.speechSynthesis.getVoices();
      if (loaded.length > 0) cachedVoices = loaded;
      resolve(cachedVoices);
    };

    const timer = window.setTimeout(finish, 900);
    window.speechSynthesis.addEventListener(
      'voiceschanged',
      () => {
        window.clearTimeout(timer);
        finish();
      },
      { once: true },
    );
  });

  return voicesReadyPromise;
}

function pickHighQualityEnglishVoice(
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));

  // 기계음(David/Zira 등) 제외하고 Online/Natural/Google US English만 허용
  const naturalCandidates = enVoices.filter((v) => {
    const lower = v.name.toLowerCase();
    const isBlocked = BLOCKED_ROBOTIC_VOICES.some((b) => lower.includes(b));
    if (isBlocked) return false;
    return HIGH_QUALITY_EN_KEYWORDS.some((k) => lower.includes(k));
  });

  const usNatural = naturalCandidates.find((v) =>
    v.lang.toLowerCase().startsWith('en-us'),
  );
  return usNatural ?? naturalCandidates[0] ?? null;
}

function pickKoreanVoice(
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  const koVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ko'));
  for (const kw of PREFERRED_KO_VOICES) {
    const found = koVoices.find((v) => v.name.toLowerCase().includes(kw));
    if (found) return found;
  }
  return koVoices[0] ?? null;
}

/** 현재 재생 중인 모든 음성(MP3 Audio + Web Speech API) 즉시 중단 */
export function stopSpeech() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/** Web Speech API 폴백 재생 */
async function speakWithWebSpeechFallback(
  text: string,
  lang: 'en-US' | 'ko-KR',
  rate: number,
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  if (!text.trim()) return;

  const voices = await ensureVoicesLoaded();
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = rate;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;

  if (lang === 'en-US') {
    const naturalVoice = pickHighQualityEnglishVoice(voices);
    // 기계음(David/Zira)만 존재하는 환경이면 억지 기계음 재생을 배제
    if (!naturalVoice) return;
    utterance.voice = naturalVoice;
  } else {
    const koVoice = pickKoreanVoice(voices);
    if (koVoice) utterance.voice = koVoice;
  }

  window.speechSynthesis.speak(utterance);
}

/**
 * 퀴즈/학습 음성 재생
 * - 영어이고 questionId가 있으면 public/audio/en/{questionId}.mp3 (Neural 원어민 음성) 최우선 재생
 * - 느리게 듣기(slow=true) 시 playbackRate = 0.72 + preservesPitch = true 적용
 * - MP3가 없거나 한국어일 때만 고품질 Web Speech API 폴백 사용
 * - TopBar 사운드 토글 여부와 무관하게 직접 버튼 클릭 시 항상 재생
 */
export function speakText(
  text: string,
  lang: 'en-US' | 'ko-KR' = 'en-US',
  rate = 1.0,
  questionId?: string,
) {
  if (typeof window === 'undefined') return;
  stopSpeech();

  if (lang === 'en-US' && questionId) {
    const audio = new Audio(`/audio/en/${questionId}.mp3`);
    const playbackRate = rate < 0.9 ? 0.72 : rate;
    audio.playbackRate = playbackRate;
    // 피치 왜곡 방지 (원어민 목소리 톤 유지)
    const pitchedAudio = audio as HTMLAudioElement & {
      preservesPitch?: boolean;
      mozPreservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    pitchedAudio.preservesPitch = true;
    pitchedAudio.mozPreservesPitch = true;
    pitchedAudio.webkitPreservesPitch = true;

    currentAudio = audio;

    audio.addEventListener(
      'ended',
      () => {
        if (currentAudio === audio) currentAudio = null;
      },
      { once: true },
    );

    audio.addEventListener(
      'error',
      () => {
        if (currentAudio === audio) currentAudio = null;
        void speakWithWebSpeechFallback(text, lang, playbackRate);
      },
      { once: true },
    );

    audio.play().catch(() => {
      if (currentAudio === audio) currentAudio = null;
      void speakWithWebSpeechFallback(text, lang, playbackRate);
    });
    return;
  }

  void speakWithWebSpeechFallback(text, lang, rate);
}

/** 영어 느리게 듣기 (Neural MP3 0.72x, preservesPitch = true) */
export function speakEnglishSlow(text: string, questionId?: string) {
  speakText(text, 'en-US', 0.72, questionId);
}
