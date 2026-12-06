import { useState } from 'react';
import { getDecorItemById } from '../../data/decorations';
import { getPetImageUrl, getPetSpeciesById } from '../../data/pets';
import type { PetGrowthStage, PetSpeciesId } from '../../types/game';
import { DecorIllustration } from './DecorIllustration';

interface PetIllustrationProps {
  speciesId: PetSpeciesId;
  stage: PetGrowthStage;
  equippedAccessoryId?: string | null;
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

/** 성체 일러스트에 기본 망토·케이프·목도리·왕관이 이미 그려져 있는 펫 종 (망토류 중복 차단 대상) */
export const ADULT_BUILT_IN_CAPE_SPECIES = new Set<string>([
  'corgi',
  'cat',
  'mochi',
  'cloudy',
  'tyranno',
  'triceratops',
  'spino',
]);

/** 망토/케이프류 액세서리 여부 판별 */
export function isCapeAccessory(itemId: string | null | undefined): boolean {
  if (!itemId) return false;
  return itemId.includes('cape') || itemId.includes('cloak');
}

/** 해당 펫(종 + 성장 단계)이 망토류 착용이 제한되는 성체인지 여부 */
export function isAdultCapeRestricted(
  speciesId: PetSpeciesId,
  stage: PetGrowthStage,
): boolean {
  return stage === 'adult' && ADULT_BUILT_IN_CAPE_SPECIES.has(speciesId);
}

/**
 * 펫 6종별 머리·눈·목 실제 일러스트 좌표 정밀 앵커 (%)
 * - 모자·리본·선글라스가 허공에 뜨지 않고 실제 정수리/눈에 밀착되도록 보정
 */
const SPECIES_ANCHORS: Record<
  string,
  {
    headX: number;
    headY: number;
    adultHeadY: number;
    eyesX: number;
    eyesY: number;
    adultEyesY: number;
    neckY: number;
    headScale: number;
    eyeScale: number;
  }
> = {
  corgi: {
    headX: 50,
    headY: 11,
    adultHeadY: 7,
    eyesX: 50,
    eyesY: 36,
    adultEyesY: 35,
    neckY: 62,
    headScale: 0.9,
    eyeScale: 0.84,
  },
  cat: {
    headX: 50,
    headY: 12,
    adultHeadY: 8,
    eyesX: 50,
    eyesY: 37,
    adultEyesY: 36,
    neckY: 63,
    headScale: 0.88,
    eyeScale: 0.82,
  },
  tyranno: {
    headX: 48,
    headY: 8,
    adultHeadY: 6,
    eyesX: 49,
    eyesY: 31,
    adultEyesY: 30,
    neckY: 59,
    headScale: 0.86,
    eyeScale: 0.8,
  },
  triceratops: {
    headX: 50,
    headY: 13,
    adultHeadY: 9,
    eyesX: 50,
    eyesY: 38,
    adultEyesY: 37,
    neckY: 64,
    headScale: 0.9,
    eyeScale: 0.84,
  },
  mochi: {
    headX: 50,
    headY: 12,
    adultHeadY: 8,
    eyesX: 50,
    eyesY: 38,
    adultEyesY: 37,
    neckY: 64,
    headScale: 0.88,
    eyeScale: 0.82,
  },
  cloudy: {
    headX: 50,
    headY: 13,
    adultHeadY: 9,
    eyesX: 50,
    eyesY: 36,
    adultEyesY: 35,
    neckY: 62,
    headScale: 0.92,
    eyeScale: 0.84,
  },
  spino: {
    headX: 48,
    headY: 9,
    adultHeadY: 6,
    eyesX: 49,
    eyesY: 32,
    adultEyesY: 31,
    neckY: 60,
    headScale: 0.88,
    eyeScale: 0.82,
  },
};

/** 액세서리 장착 부위 분류 */
function getAccessoryMount(itemId: string): 'head' | 'eyes' | 'neck' | 'back' | 'hand' {
  if (itemId.includes('sunglasses') || itemId.includes('glasses')) return 'eyes';
  if (itemId.includes('cape') || itemId.includes('wings')) return 'back';
  if (itemId.includes('scarf') || itemId.includes('bowtie')) return 'neck';
  if (itemId.includes('wand')) return 'hand';
  return 'head';
}

/**
 * 실제 2D 카툰 PNG 펫 렌더러
 * - 이름표/단계 뱃지 제거 (깨끗한 방 연출 + 텍스트 반전 원천 차단)
 * - 성체 기본 망토 중복 착용 차단 + 6종 펫 정밀 머리·눈 앵커 밀착
 */
export function PetIllustration({
  speciesId,
  stage,
  equippedAccessoryId,
  className = 'w-full h-full',
  showShadow = true,
}: PetIllustrationProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const meta = getPetSpeciesById(speciesId);
  const imgUrl = getPetImageUrl(speciesId, stage);
  const imgFailed = !imgUrl || failedUrl === imgUrl;

  // 성체 기본 망토가 있는 펫에는 망토류 액세서리 렌더링 차단
  const blockedCape =
    isCapeAccessory(equippedAccessoryId) && isAdultCapeRestricted(speciesId, stage);
  const accessory = blockedCape ? undefined : getDecorItemById(equippedAccessoryId);

  const scale = STAGE_SCALE[stage];
  const anchor = SPECIES_ANCHORS[speciesId] ?? SPECIES_ANCHORS.corgi;
  const mount = accessory ? getAccessoryMount(accessory.id) : null;

  const computeAccStyle = (): React.CSSProperties | null => {
    if (!accessory || !mount) return null;
    if (stage === 'egg') {
      return {
        left: '50%',
        top: '16%',
        width: `${Math.round(accessory.width * 0.68)}%`,
        height: `${Math.round(accessory.height * 0.68)}%`,
        transform: 'translate(-50%, 0)',
        zIndex: 20,
      };
    }

    if (mount === 'back') {
      return {
        left: '50%',
        top: '38%',
        width: `${Math.round(accessory.width * 0.86)}%`,
        height: `${Math.round(accessory.height * 0.98)}%`,
        transform: 'translate(-50%, 0)',
        zIndex: 5,
      };
    }

    if (mount === 'eyes') {
      const topY = stage === 'adult' ? anchor.adultEyesY : anchor.eyesY;
      return {
        left: `${anchor.eyesX}%`,
        top: `${topY}%`,
        width: `${Math.round(accessory.width * anchor.eyeScale)}%`,
        height: `${Math.round(accessory.height * anchor.eyeScale)}%`,
        transform: 'translate(-50%, -20%)',
        zIndex: 22,
      };
    }

    if (mount === 'neck') {
      return {
        left: '50%',
        top: `${anchor.neckY}%`,
        width: `${Math.round(accessory.width * 0.74)}%`,
        height: `${Math.round(accessory.height * 0.74)}%`,
        transform: 'translate(-50%, -15%)',
        zIndex: 22,
      };
    }

    if (mount === 'hand') {
      return {
        left: '82%',
        top: '46%',
        width: '32%',
        height: '36%',
        transform: 'translate(-50%, 0) rotate(12deg)',
        zIndex: 22,
      };
    }

    // head (리본, 마법사 모자, 화관, 탐험모 등) — 정수리에 밀착
    const isTallHat =
      accessory.id.includes('wizard') || accessory.id.includes('explorer');
    const baseHeadY = stage === 'adult' ? anchor.adultHeadY : anchor.headY;
    const fineTop = isTallHat ? baseHeadY - 7 : baseHeadY;

    return {
      left: `${anchor.headX}%`,
      top: `${fineTop}%`,
      width: `${Math.round(accessory.width * anchor.headScale * 0.8)}%`,
      height: `${Math.round(accessory.height * anchor.headScale * 0.8)}%`,
      transform: 'translate(-50%, -15%)',
      zIndex: 22,
    };
  };

  const accStyle = computeAccStyle();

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
        {/* 등 뒤 레이어 액세서리 (망토/날개) */}
        {accessory && accStyle && mount === 'back' && (
          <div className="absolute pointer-events-none" style={accStyle}>
            <DecorIllustration item={accessory} className="w-full h-full" />
          </div>
        )}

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

        {/* 앞 레이어 액세서리 (모자/리본/선글라스/목도리/지팡이) */}
        {accessory && accStyle && mount !== 'back' && (
          <div className="absolute pointer-events-none" style={accStyle}>
            <DecorIllustration item={accessory} className="w-full h-full" />
          </div>
        )}
      </div>
    </div>
  );
}
