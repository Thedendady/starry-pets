import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { playClickSound } from '../../utils/sound';
import { speakText } from '../../utils/tts';

const CHOSUNG = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ'] as const;
const JUNGSUNG = ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ'] as const;
const JONGSUNG = [
  { char: '', code: 0, label: '없음' },
  { char: 'ㄱ', code: 1, label: 'ㄱ 받침' },
  { char: 'ㄴ', code: 4, label: 'ㄴ 받침' },
  { char: 'ㄹ', code: 8, label: 'ㄹ 받침' },
  { char: 'ㅁ', code: 16, label: 'ㅁ 받침' },
  { char: 'ㅇ', code: 21, label: 'ㅇ 받침' },
] as const;

const CHO_INDEX: Record<string, number> = {
  ㄱ: 0, ㄴ: 2, ㄷ: 3, ㄹ: 5, ㅁ: 6, ㅂ: 7, ㅅ: 9, ㅇ: 11,
};
const JUNG_INDEX: Record<string, number> = {
  ㅏ: 0, ㅓ: 4, ㅗ: 8, ㅜ: 13, ㅡ: 18, ㅣ: 20,
};

const SAMPLE_WORDS: Record<string, string> = {
  가: '가방 🎒', 나: '나비 🦋', 다: '다람쥐 🐿️', 라: '라디오 📻',
  마: '마법 ✨', 바: '바나나 🍌', 사: '사자 🦁', 아: '아기 👶',
  고: '고양이 🐱', 곰: '곰돌이 🐻', 달: '달님 🌙', 강: '강아지 🐶',
  모: '모자 🎩', 별: '별빛 ⭐', 공: '공놀이 ⚽', 눈: '눈사람 ⛄',
};

function combineHangul(cho: string, jung: string, jongCode: number): string {
  const c = CHO_INDEX[cho] ?? 0;
  const j = JUNG_INDEX[jung] ?? 0;
  return String.fromCharCode(0xac00 + c * 21 * 28 + j * 28 + jongCode);
}

/** 한글 자모 결합 놀이터 (초성 + 중성 + 받침 변신 비교) */
export function KoreanJamoLab({ onClose }: { onClose: () => void }) {
  const [cho, setCho] = useState<string>('ㄱ');
  const [jung, setJung] = useState<string>('ㅏ');
  const [jongIdx, setJongIdx] = useState<number>(0);

  const jong = JONGSUNG[jongIdx];
  const combined = combineHangul(cho, jung, jong.code);
  const sample = SAMPLE_WORDS[combined];

  const speakSyllable = (text: string) => {
    playClickSound();
    speakText(text, 'ko-KR', 0.9);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="kid-title">자모 결합 놀이터</h2>
        <button
          type="button"
          onClick={() => {
            playClickSound();
            onClose();
          }}
          className="game-btn game-btn-secondary px-4 text-[18px]"
        >
          돌아가기
        </button>
      </div>

      {/* 결합 결과 대형 카드 */}
      <div className="kid-panel p-4 text-center space-y-3 bg-[#FFF8E7]">
        <div className="flex items-center justify-center gap-2 text-[22px] font-extrabold text-[#5C3D28]">
          <span className="px-3 py-1 rounded-xl bg-[#FFE066] border-2 border-[#3D2314]">{cho}</span>
          <span>+</span>
          <span className="px-3 py-1 rounded-xl bg-[#7EE1FF] border-2 border-[#3D2314]">{jung}</span>
          {jong.char && (
            <>
              <span>+</span>
              <span className="px-3 py-1 rounded-xl bg-[#87F2AA] border-2 border-[#3D2314]">{jong.char}</span>
            </>
          )}
          <span>=</span>
        </div>

        <button
          type="button"
          onClick={() => speakSyllable(combined)}
          className="mx-auto w-28 h-28 rounded-3xl bg-[#FFFDF7] border-[3px] border-[#3D2314] shadow-[0_5px_0_#3D2314] flex flex-col items-center justify-center cursor-pointer active:translate-y-1"
        >
          <span className="text-[48px] leading-none font-extrabold font-display text-[#2B180E]">
            {combined}
          </span>
          <span className="text-[14px] font-extrabold text-[#0369A1] flex items-center gap-1 mt-1">
            <Volume2 className="w-4 h-4" /> 듣기
          </span>
        </button>

        {sample && (
          <div className="text-[20px] font-extrabold text-[#2B180E]">
            대표 낱말: {sample}
          </div>
        )}
      </div>

      {/* 초성 선택 */}
      <div className="kid-panel p-3 space-y-2">
        <div className="text-[16px] font-extrabold text-[#5C3D28]">1. 자음 고르기</div>
        <div className="grid grid-cols-4 gap-2">
          {CHOSUNG.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCho(c);
                speakSyllable(combineHangul(c, jung, jong.code));
              }}
              className={`game-btn text-[22px] ${cho === c ? 'game-btn-gold' : 'game-btn-secondary'}`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* 중성 선택 */}
      <div className="kid-panel p-3 space-y-2">
        <div className="text-[16px] font-extrabold text-[#5C3D28]">2. 모음 고르기</div>
        <div className="grid grid-cols-3 gap-2">
          {JUNGSUNG.map((j) => (
            <button
              key={j}
              type="button"
              onClick={() => {
                setJung(j);
                speakSyllable(combineHangul(cho, j, jong.code));
              }}
              className={`game-btn text-[22px] ${jung === j ? 'game-btn-sky' : 'game-btn-secondary'}`}
            >
              {j}
            </button>
          ))}
        </div>
      </div>

      {/* 받침 변신 비교 */}
      <div className="kid-panel p-3 space-y-2">
        <div className="text-[16px] font-extrabold text-[#5C3D28]">3. 받침 변신 비교하기</div>
        <div className="grid grid-cols-3 gap-2">
          {JONGSUNG.map((item, idx) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setJongIdx(idx);
                speakSyllable(combineHangul(cho, jung, item.code));
              }}
              className={`game-btn text-[18px] ${jongIdx === idx ? 'game-btn-mint' : 'game-btn-secondary'}`}
            >
              {combineHangul(cho, jung, item.code)} ({item.char || '없음'})
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
