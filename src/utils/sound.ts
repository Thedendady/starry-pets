import { useGameStore } from '../store/useGameStore';

/** Web Audio API 기반 경량 2D 카툰 효과음 유틸리티 */
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!useGameStore.getState().soundEnabled) return null;

  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.16,
  endFreq?: number,
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** 경쾌한 버튼 클릭음 */
export function playClickSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 560, 0, 0.07, 'triangle', 0.14, 740);
}

/** 펫 쓰다듬기 / 통통 튀는 소리 */
export function playPetBounceSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 420, 0, 0.09, 'sine', 0.16, 780);
  playTone(ctx, 640, 0.07, 0.11, 'sine', 0.14, 960);
}

/** 먹이 주기 냠냠 효과음 */
export function playFeedSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 360, 0, 0.08, 'triangle', 0.16, 520);
  playTone(ctx, 440, 0.09, 0.08, 'triangle', 0.16, 620);
  playTone(ctx, 587, 0.18, 0.15, 'sine', 0.18, 880);
}

/** 구매 완료 코인/별 효과음 */
export function playPurchaseSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 659.25, 0, 0.09, 'triangle', 0.16);
  playTone(ctx, 880, 0.08, 0.11, 'triangle', 0.16);
  playTone(ctx, 1174.66, 0.17, 0.2, 'sine', 0.18);
}

/** 선물 상자 흔들림 & 개봉 효과음 */
export function playGiftBoxOpenSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  // 상자 흔들림 틱톡 후 팡!
  playTone(ctx, 392, 0, 0.07, 'square', 0.08);
  playTone(ctx, 493.88, 0.08, 0.07, 'square', 0.08);
  playTone(ctx, 587.33, 0.16, 0.08, 'triangle', 0.14);
  playTone(ctx, 783.99, 0.24, 0.12, 'triangle', 0.18);
  playTone(ctx, 1046.5, 0.34, 0.32, 'sine', 0.2);
}

/** 진화 축하 팡파르 */
export function playEvolutionFanfare() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const notes = [
    { f: 523.25, t: 0, d: 0.11 },
    { f: 659.25, t: 0.11, d: 0.11 },
    { f: 783.99, t: 0.22, d: 0.11 },
    { f: 1046.5, t: 0.34, d: 0.24 },
    { f: 783.99, t: 0.58, d: 0.1 },
    { f: 1046.5, t: 0.7, d: 0.42 },
  ];
  for (const n of notes) {
    playTone(ctx, n.f, n.t, n.d, 'triangle', 0.18);
  }
}

/** 퀴즈 정답 딩동댕 효과음 */
export function playCorrectSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 587.33, 0, 0.09, 'sine', 0.18);
  playTone(ctx, 880, 0.09, 0.22, 'sine', 0.2);
}

/** 퀴즈 오답 부드러운 띠용 효과음 */
export function playWrongSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 310, 0, 0.12, 'triangle', 0.16, 220);
  playTone(ctx, 220, 0.13, 0.18, 'triangle', 0.14, 175);
}

/** 퀴즈 10문제 완주 축하 팡파르 */
export function playQuizCompleteSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const notes = [
    { f: 523.25, t: 0, d: 0.1 },
    { f: 659.25, t: 0.1, d: 0.1 },
    { f: 783.99, t: 0.2, d: 0.1 },
    { f: 1046.5, t: 0.3, d: 0.34 },
  ];
  for (const n of notes) {
    playTone(ctx, n.f, n.t, n.d, 'triangle', 0.18);
  }
}

/** 전투 탄환 발사음 (매우 경량) */
export function playShootSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 720, 0, 0.045, 'triangle', 0.07, 460);
}

/** 대시(무적 구르기) 효과음 */
export function playDashSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 320, 0, 0.11, 'sine', 0.14, 760);
}

/** 수동 펫 스킬 발동 효과음 */
export function playSkillSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 440, 0, 0.09, 'sawtooth', 0.12, 880);
  playTone(ctx, 660, 0.08, 0.16, 'triangle', 0.16, 1180);
}

/** 피격 효과음 */
export function playHitSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 180, 0, 0.1, 'square', 0.11, 95);
}

/** 장비/아이템 획득 효과음 */
export function playLootSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 783.99, 0, 0.08, 'triangle', 0.15);
  playTone(ctx, 1046.5, 0.08, 0.16, 'sine', 0.18);
}

/** 보스 클리어 승리 팡파르 */
export function playBossClearFanfare() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const notes = [
    { f: 523.25, t: 0, d: 0.1 },
    { f: 659.25, t: 0.1, d: 0.1 },
    { f: 783.99, t: 0.2, d: 0.1 },
    { f: 1046.5, t: 0.3, d: 0.18 },
    { f: 987.77, t: 0.48, d: 0.1 },
    { f: 1046.5, t: 0.58, d: 0.4 },
  ];
  for (const n of notes) {
    playTone(ctx, n.f, n.t, n.d, 'triangle', 0.19);
  }
}
