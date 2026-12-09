import { useState } from 'react';
import type { DecorItem } from '../../types/game';

const INK = '#3D2314';

interface DecorIllustrationProps {
  item: DecorItem;
  className?: string;
  /** 메인 활성 방 배경 등 즉시 로드해야 하는 경우 true (기본은 지연 로딩) */
  eager?: boolean;
}

const DEFAULT_FALLBACK_ROOM_URL = '/assets/rooms/bg_pastel.webp';

/**
 * 꾸미기 아이템 렌더러 (V6)
 * - 실제 WebP가 존재하는 에셋은 최우선으로 이미지 렌더링 (필요 시 지연 로딩)
 * - 방 배경 이미지 로딩 실패 시 기본 방(bg_pastel.webp)으로 1차 복구하고, 재실패 시 SVG 폴백
 */
export function DecorIllustration({
  item,
  className = 'w-full h-full',
  eager = false,
}: DecorIllustrationProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [fallbackRoomFailed, setFallbackRoomFailed] = useState(false);
  const isTheme = item.category === 'theme';
  const imgFailed = !item.imageUrl || failedUrl === item.imageUrl;

  if (!imgFailed) {
    return (
      <img
        key={item.imageUrl}
        src={item.imageUrl}
        alt={item.name}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setFailedUrl(item.imageUrl)}
        className={`${className} ${
          isTheme ? 'object-cover' : 'object-contain'
        } pointer-events-none select-none`}
      />
    );
  }

  // 테마 방 배경 로딩 실패 시 기본 방 이미지로 안전 복구
  if (isTheme && item.imageUrl !== DEFAULT_FALLBACK_ROOM_URL && !fallbackRoomFailed) {
    return (
      <img
        key={DEFAULT_FALLBACK_ROOM_URL}
        src={DEFAULT_FALLBACK_ROOM_URL}
        alt={item.name}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setFallbackRoomFailed(true)}
        className={`${className} object-cover pointer-events-none select-none`}
      />
    );
  }

  switch (item.category) {
    case 'theme':
      return <FallbackThemeSvg item={item} className={className} />;
    case 'bed':
      return <FallbackBedSvg item={item} className={className} />;
    case 'window':
      return <FallbackWindowSvg item={item} className={className} />;
    case 'rug':
      return <FallbackRugSvg item={item} className={className} />;
    case 'toy':
      return <FallbackToySvg item={item} className={className} />;
    case 'wall':
      return <FallbackWallSvg item={item} className={className} />;
    case 'accessory':
      return <FallbackAccessorySvg item={item} className={className} />;
  }
}

function FallbackThemeSvg({ item, className }: DecorIllustrationProps) {
  const isNight = item.id === 'theme-forest-night';
  const isWinter = item.id === 'theme-winter-snow';
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="none" className={className}>
      <rect x="0" y="0" width="400" height="162" fill={item.primaryColor} />
      {isNight && (
        <g fill="#FFCF33">
          <circle cx="55" cy="36" r="3.5" />
          <circle cx="150" cy="28" r="2.8" />
          <circle cx="245" cy="42" r="3.2" />
          <circle cx="330" cy="30" r="3" />
          <circle cx="360" cy="72" r="2.5" />
        </g>
      )}
      {isWinter && (
        <g fill="#FFFFFF" opacity="0.85">
          <circle cx="62" cy="40" r="5" />
          <circle cx="138" cy="64" r="4" />
          <circle cx="225" cy="36" r="6" />
          <circle cx="310" cy="58" r="4.5" />
          <circle cx="355" cy="34" r="4" />
        </g>
      )}
      {item.id === 'theme-spring-garden' && (
        <g fill="#FF87B2" opacity="0.7">
          <circle cx="70" cy="42" r="6" />
          <circle cx="195" cy="32" r="5" />
          <circle cx="320" cy="48" r="6" />
        </g>
      )}
      <rect x="0" y="152" width="400" height="14" fill="#FFFDF7" stroke={INK} strokeWidth="3.5" />
      <rect x="0" y="166" width="400" height="134" fill={item.secondaryColor} />
      <g stroke={INK} strokeWidth="2" opacity="0.16">
        <line x1="0" y1="204" x2="400" y2="204" />
        <line x1="0" y1="246" x2="400" y2="246" />
        <line x1="95" y1="166" x2="65" y2="300" />
        <line x1="200" y1="166" x2="200" y2="300" />
        <line x1="305" y1="166" x2="335" y2="300" />
      </g>
    </svg>
  );
}

function FallbackBedSvg({ item, className }: DecorIllustrationProps) {
  return (
    <svg viewBox="0 0 120 90" className={className}>
      <ellipse cx="60" cy="76" rx="46" ry="9" fill={INK} opacity="0.18" />
      <ellipse cx="60" cy="58" rx="46" ry="22" fill={item.primaryColor} stroke={INK} strokeWidth="4.2" />
      <ellipse cx="60" cy="52" rx="32" ry="13" fill={item.secondaryColor} stroke={INK} strokeWidth="3.2" />
      <ellipse cx="44" cy="46" rx="9" ry="4" fill="#FFFFFF" opacity="0.65" />
      {item.id === 'bed-royal-velvet' && (
        <path d="M44 36 L48 18 L60 28 L72 18 L76 36 Z" fill="#FFCF33" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
      )}
    </svg>
  );
}

function FallbackWindowSvg({ item, className }: DecorIllustrationProps) {
  const isRound = item.id === 'window-porthole';
  return (
    <svg viewBox="0 0 110 110" className={className}>
      {isRound ? (
        <g>
          <circle cx="55" cy="55" r="42" fill={item.secondaryColor} stroke={INK} strokeWidth="4.2" />
          <circle cx="55" cy="55" r="32" fill={item.primaryColor} stroke={INK} strokeWidth="3.2" />
          <circle cx="44" cy="44" r="4" fill="#FFCF33" />
          <circle cx="68" cy="60" r="9" fill="#FF6B9D" stroke={INK} strokeWidth="2.4" />
        </g>
      ) : (
        <g>
          <rect x="14" y="14" width="82" height="80" rx="14" fill={item.secondaryColor} stroke={INK} strokeWidth="4.2" />
          <rect x="22" y="22" width="66" height="64" rx="8" fill="#B5E8FF" stroke={INK} strokeWidth="3.2" />
          <path d="M32 72 A23 23 0 0 1 78 72" fill="none" stroke={item.primaryColor} strokeWidth="6" />
          <line x1="55" y1="22" x2="55" y2="86" stroke={INK} strokeWidth="3.2" />
          <line x1="22" y1="54" x2="88" y2="54" stroke={INK} strokeWidth="3.2" />
        </g>
      )}
    </svg>
  );
}

function FallbackRugSvg({ item, className }: DecorIllustrationProps) {
  return (
    <svg viewBox="0 0 200 84" className={className}>
      <ellipse cx="100" cy="47" rx="90" ry="31" fill={INK} opacity="0.16" />
      <ellipse cx="100" cy="43" rx="88" ry="30" fill={item.primaryColor} stroke={INK} strokeWidth="4.2" />
      <ellipse cx="100" cy="43" rx="66" ry="20" fill={item.secondaryColor} stroke={INK} strokeWidth="3" />
    </svg>
  );
}

function FallbackToySvg({ item, className }: DecorIllustrationProps) {
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <ellipse cx="50" cy="88" rx="28" ry="7" fill={INK} opacity="0.18" />
      {item.id === 'toy-rainbow-ball' ? (
        <g>
          <circle cx="50" cy="54" r="30" fill={item.primaryColor} stroke={INK} strokeWidth="4.2" />
          <path d="M50 24 A30 30 0 0 1 80 54 L50 54 Z" fill="#FFCF33" stroke={INK} strokeWidth="3" />
          <path d="M50 54 L20 54 A30 30 0 0 0 50 84 Z" fill="#4CC9F0" stroke={INK} strokeWidth="3" />
          <circle cx="50" cy="54" r="8" fill="#FFFDF7" stroke={INK} strokeWidth="3" />
        </g>
      ) : item.id === 'toy-rocket' ? (
        <g>
          <path d="M50 12 Q70 34 66 72 L34 72 Q30 34 50 12 Z" fill="#FFFDF7" stroke={INK} strokeWidth="4" />
          <path d="M50 12 Q60 22 62 32 L38 32 Q40 22 50 12 Z" fill={item.primaryColor} stroke={INK} strokeWidth="3.2" />
          <circle cx="50" cy="48" r="9" fill={item.secondaryColor} stroke={INK} strokeWidth="3.2" />
          <path d="M40 72 L50 88 L60 72 Z" fill="#FFCF33" stroke={INK} strokeWidth="2.8" />
        </g>
      ) : item.id === 'toy-plant-pot' ? (
        <g>
          <polygon points="30,52 70,52 63,84 37,84" fill={item.secondaryColor} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <ellipse cx="38" cy="36" rx="14" ry="9" fill={item.primaryColor} stroke={INK} strokeWidth="3.4" transform="rotate(-24 38 36)" />
          <ellipse cx="62" cy="36" rx="14" ry="9" fill={item.primaryColor} stroke={INK} strokeWidth="3.4" transform="rotate(24 62 36)" />
          <circle cx="50" cy="24" r="9" fill="#FFCF33" stroke={INK} strokeWidth="3" />
        </g>
      ) : item.id === 'toy-star-lamp' ? (
        <g>
          <rect x="38" y="70" width="24" height="14" rx="5" fill="#D97706" stroke={INK} strokeWidth="3.6" />
          <polygon points="50,14 59,36 82,38 64,53 70,74 50,62 30,74 36,53 18,38 41,36" fill={item.primaryColor} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
        </g>
      ) : (
        <g>
          <rect x="18" y="28" width="64" height="54" rx="16" fill={item.primaryColor} stroke={INK} strokeWidth="4.2" />
          <rect x="28" y="38" width="44" height="24" rx="9" fill={item.secondaryColor} stroke={INK} strokeWidth="3.2" />
          <circle cx="38" cy="50" r="4" fill={INK} />
          <circle cx="62" cy="50" r="4" fill={INK} />
        </g>
      )}
    </svg>
  );
}

function FallbackWallSvg({ item, className }: DecorIllustrationProps) {
  return (
    <svg viewBox="0 0 140 84" className={className}>
      <rect x="18" y="10" width="104" height="64" rx="12" fill={item.primaryColor} stroke={INK} strokeWidth="4.2" />
      <rect x="28" y="20" width="84" height="44" rx="7" fill={item.secondaryColor} stroke={INK} strokeWidth="3" />
      <circle cx="70" cy="42" r="10" fill="#FFCF33" stroke={INK} strokeWidth="2.8" />
    </svg>
  );
}

function FallbackAccessorySvg({ item, className }: DecorIllustrationProps) {
  return (
    <svg viewBox="0 0 100 64" className={className}>
      {item.id === 'acc-flower-crown' ? (
        <g>
          <path d="M12 38 Q50 20 88 38" fill="none" stroke="#52E082" strokeWidth="7.5" strokeLinecap="round" />
          <circle cx="26" cy="31" r="9.5" fill="#FF6B9D" stroke={INK} strokeWidth="3" />
          <circle cx="50" cy="24" r="10.5" fill="#FFCF33" stroke={INK} strokeWidth="3" />
          <circle cx="74" cy="31" r="9.5" fill="#4CC9F0" stroke={INK} strokeWidth="3" />
        </g>
      ) : item.id === 'acc-explorer-hat' ? (
        <g>
          <ellipse cx="50" cy="44" rx="44" ry="10" fill={item.primaryColor} stroke={INK} strokeWidth="3.8" />
          <path d="M25 42 Q30 12 50 12 Q70 12 75 42 Z" fill={item.primaryColor} stroke={INK} strokeWidth="3.8" />
          <rect x="26" y="31" width="48" height="8" fill={item.secondaryColor} stroke={INK} strokeWidth="2.8" />
        </g>
      ) : item.id === 'acc-bowtie' ? (
        <g>
          <polygon points="50,32 18,16 18,48" fill={item.primaryColor} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <polygon points="50,32 82,16 82,48" fill={item.primaryColor} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <circle cx="50" cy="32" r="8" fill={item.secondaryColor} stroke={INK} strokeWidth="3.4" />
        </g>
      ) : item.id === 'acc-star-scarf' ? (
        <g>
          <rect x="16" y="18" width="68" height="18" rx="9" fill={item.primaryColor} stroke={INK} strokeWidth="3.8" />
          <rect x="60" y="28" width="16" height="26" rx="5" fill={item.primaryColor} stroke={INK} strokeWidth="3.8" />
          <circle cx="38" cy="27" r="4" fill={item.secondaryColor} />
          <circle cx="56" cy="27" r="4" fill={item.secondaryColor} />
        </g>
      ) : item.id === 'acc-angel-wings' ? (
        <g>
          <path d="M46 34 Q20 6 8 24 Q14 48 44 44 Z" fill={item.primaryColor} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <path d="M54 34 Q80 6 92 24 Q86 48 56 44 Z" fill={item.primaryColor} stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
        </g>
      ) : (
        <g>
          <line x1="22" y1="56" x2="62" y2="24" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <line x1="22" y1="56" x2="62" y2="24" stroke={item.secondaryColor} strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="68,8 73,20 86,21 76,29 79,42 68,35 57,42 60,29 50,21 63,20" fill={item.primaryColor} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}
