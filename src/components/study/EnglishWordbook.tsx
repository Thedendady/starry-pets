import { Snail, Volume2 } from 'lucide-react';
import {
  PHONICS_LEVEL_META,
  PHONICS_WORDS,
  type PhonicsLevel,
} from '../../data/englishPhonics';
import { playClickSound } from '../../utils/sound';
import { speakEnglish } from '../../utils/tts';

const CHUNK_COLORS = [
  'bg-[#FFE066] text-[#2B180E]',
  'bg-[#BAE6FD] text-[#0C4A6E]',
  'bg-[#FBCFE8] text-[#831843]',
  'bg-[#BBF7D0] text-[#14532D]',
];

interface EnglishWordbookProps {
  level: PhonicsLevel;
  onChangeLevel: (lv: PhonicsLevel) => void;
  speechRate: 0.7 | 1;
}

/** 영어 놀이터 — 파닉스 3단계 단어장 (색상 구분 음절 · 뜻 · 예문 · 0.7x/1.0x 듣기) */
export function EnglishWordbook({
  level,
  onChangeLevel,
  speechRate,
}: EnglishWordbookProps) {
  const words = PHONICS_WORDS.filter((w) => w.level === level);

  return (
    <div className="space-y-3">
      {/* 3단계 파닉스 난이도 선택 */}
      <div className="grid grid-cols-3 gap-2">
        {([1, 2, 3] as PhonicsLevel[]).map((lv) => (
          <button
            key={lv}
            type="button"
            onClick={() => {
              playClickSound();
              onChangeLevel(lv);
            }}
            className={`game-btn flex-col py-2 px-1.5 text-[16px] ${
              level === lv ? 'game-btn-gold' : 'game-btn-secondary'
            }`}
          >
            <span>{lv}단계</span>
          </button>
        ))}
      </div>

      <p className="kid-sub px-1">
        {PHONICS_LEVEL_META[level].label} · {PHONICS_LEVEL_META[level].desc}
      </p>

      {/* 파닉스 단어 카드 목록 */}
      <div className="space-y-3">
        {words.map((entry) => (
          <div key={entry.id} className="kid-panel p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-14 h-14 rounded-2xl bg-[#FFF8E7] border-2 border-[#3D2314] flex items-center justify-center text-[32px] shrink-0">
                  {entry.emoji}
                </div>
                <div className="min-w-0">
                  {/* 파닉스 음절 색상 구분 */}
                  <div className="flex items-center gap-1 flex-wrap">
                    {entry.phonicsChunks.map((chunk, idx) => (
                      <span
                        key={`${entry.id}-${idx}`}
                        className={`px-2 py-0.5 rounded-lg border border-[#3D2314] text-[22px] font-extrabold font-num leading-tight ${
                          CHUNK_COLORS[idx % CHUNK_COLORS.length]
                        }`}
                      >
                        {chunk}
                      </span>
                    ))}
                  </div>
                  <div className="text-[20px] font-extrabold text-[#2B180E] mt-1">
                    {entry.meaningKo}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  speakEnglish(entry.word, speechRate);
                }}
                aria-label={`${entry.word} 발음 듣기`}
                className="game-btn game-btn-sky w-12 h-12 rounded-2xl p-0 shrink-0"
              >
                {speechRate === 0.7 ? (
                  <Snail className="w-6 h-6 stroke-[2.6]" />
                ) : (
                  <Volume2 className="w-6 h-6 stroke-[2.6]" />
                )}
              </button>
            </div>

            <div className="rounded-xl bg-[#FFF8E7] px-3 py-2 space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[18px] font-extrabold text-[#2B180E] leading-snug">
                  {entry.exampleEn}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    speakEnglish(entry.exampleEn, speechRate);
                  }}
                  aria-label="예문 듣기"
                  className="game-btn game-btn-secondary w-11 h-11 rounded-xl p-0 shrink-0"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>
              <p className="text-[16px] font-bold text-[#5C3D28]">{entry.exampleKo}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
