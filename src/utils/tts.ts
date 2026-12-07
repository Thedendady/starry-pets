import recordings from '../data/english-recordings.json';

const catalog: Record<string, { file: string; status: string; sha256?: string }> = recordings;
// 모바일(Android Chrome, iOS Safari PWA) 호환 원어민 Neural MP3 + Web Speech API 2단계 폴백 유틸리티

/** 0.05초 무음 WAV (첫 터치 시 모바일 HTMLAudioElement 잠금 해제용) */
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

/** 모듈 전역 단일 공용 HTMLAudioElement (매번 new Audio() 생성 금지) */
let sharedAudio: HTMLAudioElement | null = null;
let audioUnlocked = false;
let unlockRegistered = false;
let activeRequestToken = 0;

/** Web Speech API 캐시된 음성 목록 */
let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesInitRegistered = false;
let speechDelayTimer: number | null = null;

const HIGH_QUALITY_EN_KEYWORDS = [
  'google us english',
  'online',
  'natural',
  'samantha',
  'aria',
  'jenny',
  'ana',
  'karen',
  'daniel',
];

const PREFERRED_KO_VOICES = [
  'google 한국의',
  'microsoft sunhi',
  'sunhi',
  'yuna',
  'heami',
];

export interface SpeakOptions {
  /** 문제 전환 시 자동 재생 여부 (NotAllowedError 감지용) */
  isAutoPlay?: boolean;
  /** 모바일 자동 재생 차단 시 UI에 '눌러서 듣기' 힌트 표시용 콜백 */
  onAutoPlayBlocked?: () => void;
}

/** 단일 공용 Audio 인스턴스 초기화 및 반환 */
function getSharedAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudio) {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.setAttribute('playsinline', 'true');
    audio.setAttribute('webkit-playsinline', 'true');
    sharedAudio = audio;
  }
  return sharedAudio;
}

/** voiceschanged 이벤트로 en-US / en-GB / ko-KR 음성 미리 캐싱 */
function initVoicesCache() {
  if (voicesInitRegistered) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  voicesInitRegistered = true;

  const refresh = () => {
    const list = window.speechSynthesis.getVoices();
    if (list.length > 0) {
      cachedVoices = list;
    }
  };

  refresh();
  window.speechSynthesis.addEventListener('voiceschanged', refresh);
}

/** 앱 최초 사용자 터치(pointerdown/touchstart) 시 모바일 오디오 잠금 해제 */
export function initAudioUnlock() {
  if (typeof window === 'undefined' || unlockRegistered) return;
  unlockRegistered = true;
  initVoicesCache();

  const unlock = () => {
    if (audioUnlocked) return;
    audioUnlocked = true;

    // 1) Web AudioContext resume (iOS Safari / Android Chrome)
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        window.setTimeout(() => {
          void ctx.close().catch(() => {});
        }, 300);
      }
    } catch {
      // 무시
    }

    // 2) 공용 HTMLAudioElement 무음 재생으로 미디어 잠금 해제
    const audio = getSharedAudio();
    if (audio && audio.paused && !audio.src) {
      audio.src = SILENT_WAV_DATA_URI;
      audio.volume = 0;
      const p = audio.play();
      const unlockToken = activeRequestToken;
      if (p) {
        p.then(() => {
          if (unlockToken !== activeRequestToken) return;
          audio.pause();
          audio.currentTime = 0;
          audio.volume = 1;
        }).catch(() => {
          audio.volume = 1;
        });
      }
    }

    // 3) 음성 목록 워밍업
    initVoicesCache();
  };

  window.addEventListener('pointerdown', unlock, { once: true, capture: true });
  window.addEventListener('touchstart', unlock, { once: true, capture: true });
}

// 브라우저 환경에서 모듈 로드 즉시 잠금 해제 리스너 등록
if (typeof window !== 'undefined') {
  initAudioUnlock();
}

function pickEnglishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  const enVoices = voices.filter((v) => {
    const l = v.lang.toLowerCase();
    return l.startsWith('en-us') || l.startsWith('en-gb') || l.startsWith('en');
  });
  if (enVoices.length === 0) return null;

  // 1순위: 고품질 자연음 en-US
  const naturalUs = enVoices.find(
    (v) =>
      v.lang.toLowerCase().startsWith('en-us') &&
      HIGH_QUALITY_EN_KEYWORDS.some((k) => v.name.toLowerCase().includes(k)),
  );
  if (naturalUs) return naturalUs;

  // 2순위: 고품질 자연음 en-GB / en
  const naturalAny = enVoices.find((v) =>
    HIGH_QUALITY_EN_KEYWORDS.some((k) => v.name.toLowerCase().includes(k)),
  );
  if (naturalAny) return naturalAny;

  // 3순위: 기기 기본 en-US -> en-GB -> 아무 en 음성
  const anyUs = enVoices.find((v) => v.lang.toLowerCase().startsWith('en-us'));
  if (anyUs) return anyUs;
  const anyGb = enVoices.find((v) => v.lang.toLowerCase().startsWith('en-gb'));
  return anyGb ?? enVoices[0];
}

function pickKoreanVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const koVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ko'));
  for (const kw of PREFERRED_KO_VOICES) {
    const found = koVoices.find((v) => v.name.toLowerCase().includes(kw));
    if (found) return found;
  }
  return koVoices[0] ?? null;
}

/** 현재 재생 중인 모든 음성(공용 MP3 Audio + Web Speech API) 즉시 중단 */
export function stopSpeech() {
  activeRequestToken += 1;

  if (speechDelayTimer !== null) {
    window.clearTimeout(speechDelayTimer);
    speechDelayTimer = null;
  }

  if (sharedAudio) {
    sharedAudio.onended = null;
    sharedAudio.onerror = null;
    sharedAudio.onloadedmetadata = null;
    sharedAudio.onplaying = null;
    sharedAudio.ontimeupdate = null;
    sharedAudio.pause();
    try {
      sharedAudio.currentTime = 0;
    } catch {
      // src 미로드 상태 무시
    }
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
  }
}

/**
 * 모바일 안정화 Web Speech API 폴백 재생
 * - 음성 목록이 비어 있어도 lang = 'en-US' 지정으로 기기 기본 영문 음성 출력 보장
 * - speaking/pending 상태일 때만 cancel() 후 50ms 지연으로 모바일 발화 씹힘 방지
 */
function speakWithWebSpeechFallback(
  text: string,
  lang: 'en-US' | 'ko-KR',
  rate: number,
  token: number,
  options?: SpeakOptions,
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  if (!text.trim()) return;

  initVoicesCache();
  const synth = window.speechSynthesis;
  const voices = cachedVoices.length > 0 ? cachedVoices : synth.getVoices();
  if (voices.length > 0) cachedVoices = voices;

  const doSpeak = () => {
    if (token !== activeRequestToken) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    if (lang === 'en-US') {
      const enVoice = pickEnglishVoice(cachedVoices);
      if (enVoice) utterance.voice = enVoice;
    } else {
      const koVoice = pickKoreanVoice(cachedVoices);
      if (koVoice) utterance.voice = koVoice;
    }

    utterance.onerror = () => {
      if (token === activeRequestToken && options?.isAutoPlay) options.onAutoPlayBlocked?.();
    };
    synth.speak(utterance);
  };

  if (synth.speaking || synth.pending) {
    synth.cancel();
    speechDelayTimer = window.setTimeout(() => {
      speechDelayTimer = null;
      doSpeak();
    }, 50);
  } else {
    doSpeak();
  }
}

/**
 * 퀴즈/학습 음성 동기 재생 (1단계: 공용 Audio MP3 -> 2단계: Web Speech API 폴백)
 * - 버튼 onClick 시 async/await 대기 없이 즉시 audio.src -> audio.load() -> audio.play() 동기 호출
 * - TopBar 음소거 상태와 무관하게 수동 듣기 버튼 클릭 시 항상 정상 출력
 */
export function speakText(
  text: string,
  lang: 'en-US' | 'ko-KR' = 'en-US',
  rate = 1.0,
  key?: string,
  options?: SpeakOptions,
) {
  if (typeof window === 'undefined') return;
  stopSpeech();
  const token = activeRequestToken;

  const entry = key ? catalog[key] : undefined;
  if (lang === 'en-US' && entry?.status === 'approved') {
    const audio = getSharedAudio();
    if (!audio) {
      speakWithWebSpeechFallback(text, lang, rate, token, options);
      return;
    }

    // 모범 발음(1.0x)과 느리게 발음(0.7x)을 명확히 분리하고 src 교체/load() 시 1.0 초기화 차단
    const targetRate = Number.isFinite(rate) && rate > 0 ? (rate < 0.9 ? 0.7 : rate) : 1.0;
    const pitchedAudio = audio as HTMLAudioElement & {
      preservesPitch?: boolean;
      mozPreservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };

    const applyPlaybackRate = () => {
      if (token !== activeRequestToken) return;
      audio.defaultPlaybackRate = targetRate;
      audio.playbackRate = targetRate;
      pitchedAudio.preservesPitch = true;
      pitchedAudio.mozPreservesPitch = true;
      pitchedAudio.webkitPreservesPitch = true;
    };

    audio.volume = 1;
    audio.defaultPlaybackRate = targetRate;
    const cacheBustQuery = entry.sha256 ? `?v=${entry.sha256.slice(0, 8)}` : '';
    audio.src = `/audio/en/${entry.file}${cacheBustQuery}`;
    applyPlaybackRate();

    let fallbackTriggered = false;
    const triggerFallback = () => {
      if (fallbackTriggered || token !== activeRequestToken) return;
      fallbackTriggered = true;
      speakWithWebSpeechFallback(text, lang, targetRate, token, options);
    };

    let syncedOnFirstTimeUpdate = false;
    audio.onloadedmetadata = () => {
      applyPlaybackRate();
    };

    audio.onplaying = () => {
      applyPlaybackRate();
    };

    // 안드로이드 크롬에서 재생 직후 playbackRate가 1.0으로 풀리는 현상을 첫 timeupdate 시점에서 재확인·보정
    audio.ontimeupdate = () => {
      if (token !== activeRequestToken || syncedOnFirstTimeUpdate) return;
      syncedOnFirstTimeUpdate = true;
      if (Math.abs(audio.playbackRate - targetRate) > 0.01) {
        audio.playbackRate = targetRate;
      }
      audio.ontimeupdate = null;
    };

    audio.onended = () => {
      if (token === activeRequestToken) {
        audio.onended = null;
        audio.onloadedmetadata = null;
        audio.onplaying = null;
        audio.ontimeupdate = null;
      }
    };

    audio.onerror = () => {
      triggerFallback();
    };

    // 사용자 제스처 컨텍스트를 유지하기 위해 동기적으로 load() 후 play() 직전 playbackRate 강제 재지정
    audio.load();
    applyPlaybackRate();
    const playPromise = audio.play();
    if (playPromise) {
      playPromise
        .then(() => {
          applyPlaybackRate();
        })
        .catch((err: unknown) => {
          if (token !== activeRequestToken) return;
          const errName =
            err && typeof err === 'object' && 'name' in err
              ? String((err as { name?: string }).name)
              : '';

          // 모바일 자동 재생 차단(NotAllowedError) 시 UI에 '눌러서 듣기' 힌트 표시
          if (errName === 'NotAllowedError' && options?.isAutoPlay) {
            options.onAutoPlayBlocked?.();
            return;
          }
          // 파일 미존재 / 디코딩 실패 / 수동 재생 실패 시 즉시 Web Speech API 폴백
          triggerFallback();
        });
    }
    return;
  }

  speakWithWebSpeechFallback(text, lang, rate, token, options);
}

/** 영어 발음 전용 재생 헬퍼 (모범 1.0x / 느리게 0.7x 배속 명시) */
export function speakEnglish(
  text: string,
  rate = 1.0,
  key?: string,
  options?: SpeakOptions,
) {
  speakText(text, 'en-US', rate, key, options);
}
