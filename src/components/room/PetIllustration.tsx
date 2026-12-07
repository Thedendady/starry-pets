import { useState } from 'react';
import { getPetImageUrl, getPetSpeciesById } from '../../data/pets';
import type { PetGrowthStage, PetSpeciesId } from '../../types/game';

interface PetIllustrationProps {
  speciesId: PetSpeciesId;
  stage: PetGrowthStage;
  className?: string;
  showShadow?: boolean;
}

const INK = '#3D2314';

/** V5 성장 단계별 명확한 크기 배율: 알(0.78x) -> 아기(0.62x) -> 어린이(0.82x) -> 성체(1.0x) */
const STAGE_SCALE: Record<PetGrowthStage, number> = {
  egg: 0.78,
  baby: 0.62,
  child: 0.82,
  adult: 1.0,
};

/**
 * 실제 2D 카툰 PNG 펫 렌더러 (액세서리 오버레이 전면 제거, 깔끔한 원본 일러스트 출력)
 */
export function PetIllustration({
  speciesId,
  stage,
  className = 'w-full h-full',
  showShadow = true,
}: PetIllustrationProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const meta = getPetSpeciesById(speciesId);
  const imgUrl = getPetImageUrl(speciesId, stage);
  const imgFailed = !imgUrl || failedUrl === imgUrl;
  const scale = STAGE_SCALE[stage];

  return (
    <div className={`relative select-none flex items-end justify-center ${className}`}>
      {/* 바닥 부드러운 타원 그림자 */}
      {showShadow && (
        <div
          className="absolute bottom-[2%] left-1/2 -translate-x-1/2 rounded-full pointer-events-none z-0"
          style={{
            width: stage === 'adult' ? '66%' : stage === 'baby' ? '42%' : '54%',
            height: '14%',
            background:
              'radial-gradient(ellipse, rgba(61,35,20,0.28) 0%, rgba(61,35,20,0) 72%)',
          }}
        />
      )}

      {/* 성체 전용 은은한 황금 오라 */}
      {stage === 'adult' && (
        <div
          className="absolute inset-[-8%] rounded-full pointer-events-none z-0 animate-aura-pulse"
          style={{
            background: `radial-gradient(circle, ${meta.adultAuraColor}88 0%, #FFCF3333 48%, transparent 72%)`,
          }}
        />
      )}

      {/* 본체 래퍼 (성장 단계별 명확한 스케일 적용) */}
      <div
        className="relative w-full h-full flex items-end justify-center z-10 transition-transform duration-300 origin-bottom"
        style={{ transform: `scale(${scale})` }}
      >
        {!imgFailed ? (
          <img
            key={imgUrl}
            src={imgUrl}
            alt={`${meta.name} ${stage}`}
            onError={() => setFailedUrl(imgUrl)}
            className="w-full h-full object-contain relative z-10 drop-shadow-[0_3px_0_rgba(61,35,20,0.16)] pointer-events-none"
          />
        ) : (
          <svg
            viewBox="0 0 140 140"
            className="w-full h-full relative z-10 overflow-visible"
            aria-label={`${meta.name} ${stage}`}
          >
            <path
              d="M70 24 C42 24 30 62 32 94 C34 118 52 128 70 128 C88 128 106 118 108 94 C110 62 98 24 70 24 Z"
              fill={meta.accentColor}
              stroke={INK}
              strokeWidth="4.5"
            />
          </svg>
        )}
      </div>
    </div>
  );
}
