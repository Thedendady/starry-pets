import { useState } from 'react';
import { Clock, PieChart, Shapes } from 'lucide-react';
import type { QuizQuestion } from '../../types/quiz';
import { playClickSound } from '../../utils/sound';
import { AnalogClockSvg } from './QuizVisuals';

/** 문제 화면용 확장 수학 SVG 시각화 렌더러 (도형·분수·소수·비교 저울·펫 문장제) */
export function MathQuestionVisual({
  visual,
}: {
  visual: NonNullable<QuizQuestion['mathVisual']>;
}) {
  if (visual.kind === 'shape') {
    return (
      <div className="flex justify-center py-2">
        <svg viewBox="0 0 160 120" className="w-40 h-28" role="img" aria-label="도형 그림">
          {visual.shape === 'triangle' && (
            <polygon points="80,14 22,104 138,104" fill="#FFE066" stroke="#3D2314" strokeWidth="4" strokeLinejoin="round" />
          )}
          {visual.shape === 'square' && (
            <rect x="35" y="15" width="90" height="90" rx="4" fill="#7EE1FF" stroke="#3D2314" strokeWidth="4" />
          )}
          {visual.shape === 'rectangle' && (
            <rect x="18" y="25" width="124" height="70" rx="4" fill="#87F2AA" stroke="#3D2314" strokeWidth="4" />
          )}
          {visual.shape === 'circle' && (
            <circle cx="80" cy="60" r="46" fill="#FF9EC2" stroke="#3D2314" strokeWidth="4" />
          )}
          {visual.shape === 'pentagon' && (
            <polygon points="80,12 132,48 112,106 48,106 28,48" fill="#C4B5FD" stroke="#3D2314" strokeWidth="4" strokeLinejoin="round" />
          )}
          {visual.shape === 'cube' && (
            <g stroke="#3D2314" strokeWidth="3.5" strokeLinejoin="round">
              <polygon points="36,42 96,42 96,102 36,102" fill="#7EE1FF" />
              <polygon points="36,42 64,20 124,20 96,42" fill="#BAE6FD" />
              <polygon points="96,42 124,20 124,80 96,102" fill="#38BDF8" />
            </g>
          )}
          {visual.shape === 'cylinder' && (
            <g stroke="#3D2314" strokeWidth="3.5">
              <path d="M40,32 L40,88 A40,14 0 0,0 120,88 L120,32 Z" fill="#FDE68A" />
              <ellipse cx="80" cy="32" rx="40" ry="14" fill="#FEF3C7" />
              <ellipse cx="80" cy="88" rx="40" ry="14" fill="none" strokeDasharray="4 4" />
            </g>
          )}
          {visual.shape === 'cone' && (
            <g stroke="#3D2314" strokeWidth="3.5" strokeLinejoin="round">
              <path d="M80,14 L34,92 A46,14 0 0,0 126,92 Z" fill="#FDA4AF" />
              <ellipse cx="80" cy="92" rx="46" ry="14" fill="#FECDD3" />
            </g>
          )}
        </svg>
      </div>
    );
  }

  if (visual.kind === 'fraction') {
    const { numerator, denominator, shape = 'pizza' } = visual;
    if (shape === 'bar') {
      return (
        <div className="flex justify-center py-2">
          <svg viewBox="0 0 240 56" className="w-full max-w-[260px] h-14" role="img" aria-label={`분수 막대 ${numerator}/${denominator}`}>
            {Array.from({ length: denominator }).map((_, idx) => {
              const w = 220 / denominator;
              const filled = idx < numerator;
              return (
                <rect
                  key={idx}
                  x={10 + idx * w}
                  y={8}
                  width={w}
                  height={40}
                  fill={filled ? '#FF944D' : '#FFF8E7'}
                  stroke="#3D2314"
                  strokeWidth="3"
                />
              );
            })}
          </svg>
        </div>
      );
    }

    // 피자 원형 분수 SVG
    const r = 46;
    const cx = 60;
    const cy = 60;
    return (
      <div className="flex justify-center py-2">
        <svg viewBox="0 0 120 120" className="w-32 h-32" role="img" aria-label={`분수 피자 ${numerator}/${denominator}`}>
          {Array.from({ length: denominator }).map((_, idx) => {
            const a1 = (idx / denominator) * Math.PI * 2 - Math.PI / 2;
            const a2 = ((idx + 1) / denominator) * Math.PI * 2 - Math.PI / 2;
            const x1 = cx + r * Math.cos(a1);
            const y1 = cy + r * Math.sin(a1);
            const x2 = cx + r * Math.cos(a2);
            const y2 = cy + r * Math.sin(a2);
            const large = a2 - a1 > Math.PI ? 1 : 0;
            const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
            return (
              <path
                key={idx}
                d={d}
                fill={idx < numerator ? '#FFCF33' : '#FFF8E7'}
                stroke="#3D2314"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            );
          })}
        </svg>
      </div>
    );
  }

  if (visual.kind === 'decimal') {
    return (
      <div className="flex flex-col items-center gap-1 py-2">
        <svg viewBox="0 0 260 66" className="w-full max-w-[280px] h-16" role="img" aria-label={`소수 막대 0.${visual.tenths}`}>
          {Array.from({ length: 10 }).map((_, idx) => (
            <rect
              key={idx}
              x={10 + idx * 24}
              y={10}
              width={24}
              height={32}
              fill={idx < visual.tenths ? '#4CC9F0' : '#FFFDF7'}
              stroke="#3D2314"
              strokeWidth="2.5"
            />
          ))}
          <text x="10" y="58" fontSize="14" fontWeight="800" fill="#3D2314">0</text>
          <text x="122" y="58" fontSize="14" fontWeight="800" fill="#3D2314">0.5</text>
          <text x="242" y="58" fontSize="14" fontWeight="800" fill="#3D2314">1</text>
        </svg>
      </div>
    );
  }

  if (visual.kind === 'compare') {
    return (
      <div className="flex items-center justify-center gap-3 py-2">
        <div className="rounded-2xl bg-[#E0F2FE] border-2 border-[#3D2314] px-4 py-3 text-[22px] font-extrabold font-num text-[#2B180E]">
          {visual.leftLabel}
        </div>
        <div className="w-12 h-12 rounded-full bg-[#FFE066] border-2 border-[#3D2314] flex items-center justify-center text-[24px] font-extrabold text-[#2B180E]">
          ?
        </div>
        <div className="rounded-2xl bg-[#FCE7F3] border-2 border-[#3D2314] px-4 py-3 text-[22px] font-extrabold font-num text-[#2B180E]">
          {visual.rightLabel}
        </div>
      </div>
    );
  }

  // pet_story
  return (
    <div className="rounded-2xl bg-[#FFF8E7] border-2 border-[#3D2314]/30 px-3 py-2.5 flex items-center justify-center gap-3 text-[20px] font-extrabold text-[#2B180E] flex-wrap">
      <span>🐾 {visual.petName}</span>
      <span className="font-num text-[#0369A1]">
        {visual.emoji} {visual.countA}개 {visual.op === '+' ? '+' : '−'} {visual.countB}개
      </span>
    </div>
  );
}

/** 수학 개념 탐구 미니 모드 (시계 돌리기 · 분수/소수 조각 채우기 · 도형 돋보기) */
export function MathConceptExplorer({ onClose }: { onClose: () => void }) {
  const [labTab, setLabTab] = useState<'clock' | 'fraction' | 'shape'>('clock');
  const [hour, setHour] = useState(3);
  const [minute, setMinute] = useState(0);
  const [denom, setDenom] = useState<4 | 10>(4);
  const [filled, setFilled] = useState(1);
  const [shapeIdx, setShapeIdx] = useState(0);

  const SHAPE_CARDS = [
    { id: 'triangle' as const, name: '삼각형', sides: '변 3개', vertices: '꼭짓점 3개', desc: '세 개의 곧은 선이 모여 만들어요.' },
    { id: 'square' as const, name: '정사각형', sides: '변 4개', vertices: '꼭짓점 4개', desc: '네 변의 길이가 모두 똑같아요.' },
    { id: 'pentagon' as const, name: '오각형', sides: '변 5개', vertices: '꼭짓점 5개', desc: '별 모양 집 지붕처럼 변이 5개예요.' },
    { id: 'circle' as const, name: '원', sides: '곡선 1개', vertices: '꼭짓점 0개', desc: '어디로 굴려도 둥글고 뾰족한 곳이 없어요.' },
    { id: 'cube' as const, name: '정육면체', sides: '면 6개', vertices: '꼭짓점 8개', desc: '주사위처럼 정사각형 6개가 모여요.' },
  ];
  const curShape = SHAPE_CARDS[shapeIdx];

  const stepMinutes = (delta: number) => {
    playClickSound();
    let total = hour * 60 + minute + delta;
    while (total < 60) total += 720;
    const nextH = Math.floor(((total - 60) % 720) / 60) + 1;
    const nextM = total % 60;
    setHour(nextH);
    setMinute(nextM);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="kid-title">수학 개념 탐구</h2>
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

      {/* 3개 탐구 탭 */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => {
            playClickSound();
            setLabTab('clock');
          }}
          className={`game-btn text-[16px] gap-1 px-2 ${
            labTab === 'clock' ? 'game-btn-gold' : 'game-btn-secondary'
          }`}
        >
          <Clock className="w-5 h-5 shrink-0" />
          시계
        </button>
        <button
          type="button"
          onClick={() => {
            playClickSound();
            setLabTab('fraction');
          }}
          className={`game-btn text-[16px] gap-1 px-2 ${
            labTab === 'fraction' ? 'game-btn-mint' : 'game-btn-secondary'
          }`}
        >
          <PieChart className="w-5 h-5 shrink-0" />
          분수·소수
        </button>
        <button
          type="button"
          onClick={() => {
            playClickSound();
            setLabTab('shape');
          }}
          className={`game-btn text-[16px] gap-1 px-2 ${
            labTab === 'shape' ? 'game-btn-sky' : 'game-btn-secondary'
          }`}
        >
          <Shapes className="w-5 h-5 shrink-0" />
          도형
        </button>
      </div>

      {labTab === 'clock' && (
        <div className="kid-panel p-4 space-y-3 text-center">
          <AnalogClockSvg time={{ hour, minute }} />
          <div className="text-[26px] font-extrabold font-num text-[#2B180E]">
            {hour}시 {String(minute).padStart(2, '0')}분
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => stepMinutes(-30)} className="game-btn game-btn-secondary text-[18px]">
              -30분
            </button>
            <button type="button" onClick={() => stepMinutes(30)} className="game-btn game-btn-gold text-[18px]">
              +30분
            </button>
            <button type="button" onClick={() => stepMinutes(-5)} className="game-btn game-btn-secondary text-[18px]">
              -5분
            </button>
            <button type="button" onClick={() => stepMinutes(5)} className="game-btn game-btn-sky text-[18px]">
              +5분
            </button>
          </div>
        </div>
      )}

      {labTab === 'fraction' && (
        <div className="kid-panel p-4 space-y-3 text-center">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setDenom(4);
                setFilled(Math.min(filled, 4));
              }}
              className={`game-btn text-[18px] ${denom === 4 ? 'game-btn-gold' : 'game-btn-secondary'}`}
            >
              피자 4조각
            </button>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setDenom(10);
              }}
              className={`game-btn text-[18px] ${denom === 10 ? 'game-btn-sky' : 'game-btn-secondary'}`}
            >
              소수 10칸 막대
            </button>
          </div>

          {denom === 4 ? (
            <MathQuestionVisual visual={{ kind: 'fraction', numerator: filled, denominator: 4, shape: 'pizza' }} />
          ) : (
            <MathQuestionVisual visual={{ kind: 'decimal', tenths: filled }} />
          )}

          <div className="text-[24px] font-extrabold font-num text-[#2B180E]">
            분수 {filled}/{denom}
            {denom === 10 ? `  =  소수 ${(filled / 10).toFixed(1)}` : ''}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setFilled((v) => Math.max(1, v - 1));
              }}
              className="game-btn game-btn-secondary text-[18px]"
            >
              조각 빼기 (-)
            </button>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                setFilled((v) => Math.min(denom, v + 1));
              }}
              className="game-btn game-btn-mint text-[18px]"
            >
              조각 채우기 (+)
            </button>
          </div>
        </div>
      )}

      {labTab === 'shape' && (
        <div className="kid-panel p-4 space-y-3 text-center">
          <MathQuestionVisual visual={{ kind: 'shape', shape: curShape.id }} />
          <div className="text-[24px] font-extrabold font-display text-[#2B180E]">
            {curShape.name}
          </div>
          <div className="flex justify-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full bg-[#FFE066] border-2 border-[#3D2314] text-[16px] font-extrabold">
              {curShape.sides}
            </span>
            <span className="px-3 py-1 rounded-full bg-[#E0F2FE] border-2 border-[#3D2314] text-[16px] font-extrabold">
              {curShape.vertices}
            </span>
          </div>
          <p className="kid-body">{curShape.desc}</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {SHAPE_CARDS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  playClickSound();
                  setShapeIdx(idx);
                }}
                className={`game-btn shrink-0 px-3.5 text-[16px] ${
                  idx === shapeIdx ? 'game-btn-gold' : 'game-btn-secondary'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
