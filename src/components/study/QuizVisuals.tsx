import type { QuizClockTime, QuizVisualCount } from '../../types/quiz';

const INK = '#3D2314';

/**
 * 수학 1단계 수 세기 시각 아이콘 그리드
 * SPEC.md 기준: 한 줄에 최대 5개씩 고정 줄바꿈 처리 (8~10개도 카드 밖으로 넘치지 않음)
 */
export function VisualCountGrid({ visual }: { visual: QuizVisualCount }) {
  const items = Array.from({ length: visual.count }, (_, idx) => idx);
  const colsClass =
    visual.count <= 3
      ? 'grid-cols-3'
      : visual.count === 4
        ? 'grid-cols-4'
        : 'grid-cols-5';

  return (
    <div className="cartoon-card-sm bg-[#FFF8E7] p-3.5 flex flex-col items-center">
      <div
        className={`grid ${colsClass} gap-2 w-full max-w-[270px] place-items-center`}
      >
        {items.map((idx) => (
          <div
            key={idx}
            className="w-11 h-11 rounded-2xl bg-[#FFFDF7] border-[2.5px] border-[#3D2314] border-b-[4px] flex items-center justify-center text-2xl leading-none shadow-[inset_0_2px_0_rgba(255,255,255,0.8)]"
          >
            <span role="img" aria-label={visual.label ?? '아이콘'}>
              {visual.icon}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 수학 3단계 시계 보기용 2D 카툰 SVG 아날로그 시계
 */
export function AnalogClockSvg({ time }: { time: QuizClockTime }) {
  const minuteAngle = time.minute * 6;
  const hourAngle = (time.hour % 12) * 30 + time.minute * 0.5;

  const ticks = Array.from({ length: 12 }, (_, i) => i);

  return (
    <div className="flex justify-center">
      <svg
        viewBox="0 0 160 160"
        className="w-36 h-36 sm:w-40 sm:h-40 drop-shadow-[0_4px_0_#3D2314]"
        aria-label={`아날로그 시계`}
      >
        {/* 외곽 프레임 */}
        <circle cx="80" cy="80" r="72" fill="#FFCF33" stroke={INK} strokeWidth="5" />
        <circle cx="80" cy="80" r="61" fill="#FFFDF7" stroke={INK} strokeWidth="3.5" />
        <path d="M36 52 A52 52 0 0 1 78 26" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.65" />

        {/* 12시간 눈금 */}
        {ticks.map((t) => {
          const isQuarter = t % 3 === 0;
          const angle = t * 30;
          return (
            <line
              key={t}
              x1="80"
              y1={isQuarter ? 23 : 25}
              x2="80"
              y2={isQuarter ? 32 : 30}
              stroke={INK}
              strokeWidth={isQuarter ? 3.5 : 2}
              strokeLinecap="round"
              transform={`rotate(${angle} 80 80)`}
            />
          );
        })}

        {/* 주요 시각 숫자 (12, 3, 6, 9) */}
        <text x="80" y="45" textAnchor="middle" fontSize="13" fontWeight="900" fill={INK}>
          12
        </text>
        <text x="122" y="85" textAnchor="middle" fontSize="13" fontWeight="900" fill={INK}>
          3
        </text>
        <text x="80" y="126" textAnchor="middle" fontSize="13" fontWeight="900" fill={INK}>
          6
        </text>
        <text x="38" y="85" textAnchor="middle" fontSize="13" fontWeight="900" fill={INK}>
          9
        </text>

        {/* 긴 바늘 (분침 - 파랑) */}
        <line
          x1="80"
          y1="80"
          x2="80"
          y2="34"
          stroke="#219EBC"
          strokeWidth="5"
          strokeLinecap="round"
          transform={`rotate(${minuteAngle} 80 80)`}
        />

        {/* 짧은 바늘 (시침 - 분홍/빨강) */}
        <line
          x1="80"
          y1="80"
          x2="80"
          y2="48"
          stroke="#FF4D6D"
          strokeWidth="7"
          strokeLinecap="round"
          transform={`rotate(${hourAngle} 80 80)`}
        />

        {/* 중앙 고정 핀 */}
        <circle cx="80" cy="80" r="6" fill="#FFCE31" stroke={INK} strokeWidth="3" />
      </svg>
    </div>
  );
}
