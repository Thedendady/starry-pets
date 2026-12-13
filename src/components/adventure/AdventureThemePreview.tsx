import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Compass, Info, Sparkles, Swords, X } from 'lucide-react';
import { getStageConfig, STAGE_THEMES } from '../../data/stages';
import { getReadyLobbyBannerUrl } from '../../engine/themes/themeAssetManifest';
import type { OwnedPet, StageLevel, StageThemeId } from '../../types/game';
import { playClickSound } from '../../utils/sound';
import { PetIllustration } from '../room/PetIllustration';

interface AdventureThemePreviewProps {
  currentStage: StageLevel;
  highestStageCleared: number;
  adventurePet: OwnedPet;
}

interface ThemeVisualCardMeta {
  subtitle: string;
  frameBg: string;
  accentBg: string;
  accentText: string;
  chipBorder: string;
  skyGradient: string;
  lootHint: string;
}

const WORLD_ORDER: StageThemeId[] = [
  'meadow',
  'toy_castle',
  'candy_forest',
  'volcano_canyon',
  'space_station',
];

const THEME_CARD_META: Record<StageThemeId, ThemeVisualCardMeta> = {
  meadow: {
    subtitle: '햇살과 데이지 꽃이 반기는 동화 초원',
    frameBg: '#F4FDE8',
    accentBg: '#DCFCE7',
    accentText: '#15803D',
    chipBorder: '#4ADE80',
    skyGradient: 'linear-gradient(180deg, #8FD9FF 0%, #8FD9FF 55%, #E7F9FF 100%)',
    lootHint: '일반 · 고급 · 희귀 장비 드랍',
  },
  toy_castle: {
    subtitle: '나무 블록 성탑과 장난감 기차의 왕국',
    frameBg: '#FFFBEB',
    accentBg: '#E0F2FE',
    accentText: '#0369A1',
    chipBorder: '#4CC9F0',
    skyGradient: 'linear-gradient(180deg, #89D4FF 0%, #89D4FF 55%, #E7F6FF 100%)',
    lootHint: '고급 · 희귀 · 영웅 장비 드랍',
  },
  candy_forest: {
    subtitle: '마시멜로 나무와 롤리팝이 가득한 과자 숲',
    frameBg: '#FFF5F9',
    accentBg: '#FCE7F3',
    accentText: '#BE185D',
    chipBorder: '#F472B6',
    skyGradient: 'linear-gradient(180deg, #FFC7E2 0%, #FFC7E2 55%, #FFF4F9 100%)',
    lootHint: '희귀 · 영웅 · 전설 장비 드랍',
  },
  volcano_canyon: {
    subtitle: '따뜻한 호박빛 수정이 흐르는 신비로운 협곡',
    frameBg: '#FFF7ED',
    accentBg: '#FFEDD5',
    accentText: '#C2410C',
    chipBorder: '#FB923C',
    skyGradient: 'linear-gradient(180deg, #6D2E5E 0%, #6D2E5E 55%, #F2A875 100%)',
    lootHint: '희귀 · 영웅 · 전설 장비 강화 드랍',
  },
  space_station: {
    subtitle: '파스텔 행성과 별자리가 빛나는 별빛 여행',
    frameBg: '#F5F3FF',
    accentBg: '#EDE9FE',
    accentText: '#5B21B6',
    chipBorder: '#A78BFA',
    skyGradient: 'linear-gradient(180deg, #17123E 0%, #17123E 55%, #4F3A8E 100%)',
    lootHint: '영웅 · 전설 최상급 세트 장비 드랍',
  },
};

/** 테마별 동화책 일러스트 배경 SVG (외부 PNG 배너 미준비 시 즉시 표시) */
function ThemeSceneSvg({ themeId }: { themeId: StageThemeId }) {
  if (themeId === 'meadow') {
    return (
      <svg
        viewBox="0 -92 360 210"
        preserveAspectRatio="xMidYMax meet"
        className="w-full h-full block"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="mSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8FD9FF" />
            <stop offset="45%" stopColor="#BFEAFF" />
            <stop offset="80%" stopColor="#E6F8FF" />
            <stop offset="100%" stopColor="#FFF7DF" />
          </linearGradient>
          <radialGradient id="mLanternGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF3A1" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#FFD447" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FFD447" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* 맑은 파스텔 하늘 (상단 끝까지 이음새 없이 연장) */}
        <rect x="-20" y="-96" width="400" height="218" fill="url(#mSky)" />

        {/* 상단 하늘: 따뜻한 태양 광채 */}
        <circle cx="304" cy="-34" r="30" fill="#FFF3A1" opacity="0.4" />
        <circle cx="304" cy="-34" r="20" fill="#FFF3A1" opacity="0.58" />
        <circle cx="304" cy="-34" r="13" fill="#FFE066" stroke="#3D2314" strokeWidth="2" />

        {/* 상단 하늘: 뭉게구름 3덩이 */}
        <g fill="#FFFDF7" opacity="0.95">
          <circle cx="56" cy="-42" r="11" />
          <circle cx="72" cy="-47" r="14" />
          <circle cx="88" cy="-42" r="10.5" />
          <rect x="56" y="-43" width="32" height="12" rx="6" />

          <circle cx="176" cy="-54" r="10" />
          <circle cx="190" cy="-59" r="13" />
          <circle cx="204" cy="-54" r="9.5" />
          <rect x="176" y="-55" width="28" height="11" rx="5.5" />

          <circle cx="236" cy="-6" r="8.5" />
          <circle cx="249" cy="-10" r="11" />
          <circle cx="262" cy="-6" r="8" />
          <rect x="236" y="-7" width="26" height="9.5" rx="4.5" />
        </g>

        {/* 상공 반짝이 햇살 & 나비 */}
        <g fill="#FFFDF7" opacity="0.85">
          <circle cx="132" cy="-32" r="2.2" />
          <circle cx="248" cy="-48" r="2.4" fill="#FFE066" />
          <circle cx="114" cy="-10" r="1.8" />
        </g>
        <g stroke="#3D2314" strokeWidth="1.2" transform="translate(142 -16) rotate(-10) scale(0.95)">
          <ellipse cx="-4" cy="-2" rx="4.5" ry="3.2" fill="#FFE066" />
          <ellipse cx="4" cy="-2" rx="4.5" ry="3.2" fill="#FFE066" />
          <ellipse cx="-3" cy="2.5" rx="3" ry="2.2" fill="#FF9BC2" />
          <ellipse cx="3" cy="2.5" rx="3" ry="2.2" fill="#FF9BC2" />
          <line x1="0" y1="-4" x2="0" y2="4" strokeWidth="1.4" />
        </g>

        {/* 다층 파스텔 언덕 (3겹 원근감) */}
        <ellipse cx="180" cy="108" rx="205" ry="52" fill="#A9E886" stroke="#3D2314" strokeWidth="2" />
        <ellipse cx="78" cy="112" rx="145" ry="48" fill="#84D862" stroke="#3D2314" strokeWidth="2" />
        <ellipse cx="288" cy="116" rx="152" ry="52" fill="#68C34E" stroke="#3D2314" strokeWidth="2" />

        {/* 구불구불 따뜻한 오솔길 */}
        <path d="M164 118 Q186 92 178 72" stroke="#F6E2BA" strokeWidth="26" fill="none" strokeLinecap="round" />
        <path d="M164 118 Q186 92 178 72" stroke="#DFC08A" strokeWidth="2" strokeDasharray="5 7" fill="none" opacity="0.7" />

        {/* 하얀 나무 울타리 (좌·우 목가풍 픽켓 펜스) */}
        <g stroke="#3D2314" strokeWidth="1.6" fill="#FFFDF7">
          <rect x="18" y="69" width="76" height="4" rx="1.5" />
          <rect x="18" y="79" width="76" height="4" rx="1.5" />
          {[24, 42, 60, 78].map((fx) => (
            <path key={fx} d={`M${fx} 86 L${fx} 66 L${fx + 4} 61 L${fx + 8} 66 L${fx + 8} 86 Z`} />
          ))}

          <rect x="266" y="71" width="76" height="4" rx="1.5" />
          <rect x="266" y="81" width="76" height="4" rx="1.5" />
          {[272, 290, 308, 326].map((fx) => (
            <path key={fx} d={`M${fx} 88 L${fx} 68 L${fx + 4} 63 L${fx + 8} 68 L${fx + 8} 88 Z`} />
          ))}
        </g>

        {/* 동화 초원 둥근 나무 */}
        <g stroke="#3D2314" strokeWidth="2">
          <rect x="36" y="54" width="8" height="22" rx="3" fill="#9C6644" />
          <circle cx="40" cy="46" r="14" fill="#52B748" />
          <circle cx="34" cy="42" r="5" fill="#7ED96D" stroke="none" />

          <rect x="318" y="52" width="9" height="24" rx="3" fill="#9C6644" />
          <circle cx="322" cy="44" r="15" fill="#47A241" />
          <circle cx="316" cy="39" r="5.5" fill="#73CC64" stroke="none" />
        </g>

        {/* 따뜻한 빛을 내는 등불 꽃줄기 2개 */}
        <g>
          <circle cx="132" cy="64" r="14" fill="url(#mLanternGlow)" />
          <path d="M124 88 Q122 66 132 62" stroke="#2D7A32" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M127 64 Q132 57 137 64 Q132 70 127 64 Z" fill="#FFE066" stroke="#3D2314" strokeWidth="1.5" />

          <circle cx="228" cy="62" r="14" fill="url(#mLanternGlow)" />
          <path d="M236 86 Q238 64 228 60" stroke="#2D7A32" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M223 62 Q228 55 233 62 Q228 68 223 62 Z" fill="#FFE066" stroke="#3D2314" strokeWidth="1.5" />
        </g>

        {/* 붉은·노란 점박이 버섯 군락 */}
        <g stroke="#3D2314" strokeWidth="1.7">
          {/* 좌측 빨간 점박이 버섯 */}
          <rect x="104" y="83" width="7" height="10" rx="2.5" fill="#FFF6E5" />
          <ellipse cx="107.5" cy="82" rx="11" ry="6.5" fill="#F25C66" />
          <circle cx="103" cy="81" r="1.8" fill="#FFFDF7" stroke="none" />
          <circle cx="111" cy="80" r="2.1" fill="#FFFDF7" stroke="none" />
          <circle cx="108" cy="84" r="1.4" fill="#FFFDF7" stroke="none" />
          {/* 우측 노란 점박이 버섯 */}
          <rect x="248" y="82" width="6.5" height="9" rx="2" fill="#FFF6E5" />
          <ellipse cx="251.2" cy="81" rx="9.5" ry="5.5" fill="#FFD147" />
          <circle cx="248" cy="80" r="1.6" fill="#FFFDF7" stroke="none" />
          <circle cx="254" cy="80" r="1.7" fill="#FFFDF7" stroke="none" />
        </g>

        {/* 팔랑이는 파스텔 나비 2마리 */}
        <g stroke="#3D2314" strokeWidth="1.2">
          <g transform="translate(164 44) rotate(-12)">
            <ellipse cx="-4" cy="-2" rx="4.5" ry="3.2" fill="#FF9BC2" />
            <ellipse cx="4" cy="-2" rx="4.5" ry="3.2" fill="#FF9BC2" />
            <ellipse cx="-3" cy="2.5" rx="3" ry="2.2" fill="#FFE066" />
            <ellipse cx="3" cy="2.5" rx="3" ry="2.2" fill="#FFE066" />
            <line x1="0" y1="-4" x2="0" y2="4" strokeWidth="1.4" />
          </g>
          <g transform="translate(204 38) rotate(14) scale(0.85)">
            <ellipse cx="-4" cy="-2" rx="4.5" ry="3.2" fill="#7CE0FF" />
            <ellipse cx="4" cy="-2" rx="4.5" ry="3.2" fill="#7CE0FF" />
            <ellipse cx="-3" cy="2.5" rx="3" ry="2.2" fill="#FFFDF7" />
            <ellipse cx="3" cy="2.5" rx="3" ry="2.2" fill="#FFFDF7" />
            <line x1="0" y1="-4" x2="0" y2="4" strokeWidth="1.4" />
          </g>
        </g>
      </svg>
    );
  }

  if (themeId === 'toy_castle') {
    return (
      <svg
        viewBox="0 -92 360 210"
        preserveAspectRatio="xMidYMax meet"
        className="w-full h-full block"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tcSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#89D4FF" />
            <stop offset="48%" stopColor="#C8ECFF" />
            <stop offset="82%" stopColor="#E6F6FF" />
            <stop offset="100%" stopColor="#FFF5D8" />
          </linearGradient>
          <linearGradient id="tcWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF8E5" />
            <stop offset="100%" stopColor="#FCE1A6" />
          </linearGradient>
          <linearGradient id="tcGround" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FDEEC8" />
            <stop offset="100%" stopColor="#F4D28A" />
          </linearGradient>
        </defs>

        {/* 파스텔 동화 하늘 */}
        <rect x="-20" y="-96" width="400" height="218" fill="url(#tcSky)" />

        {/* 상단 하늘: 은은한 파스텔 무지개 아치 */}
        <g fill="none" opacity="0.42">
          <path d="M52 24 A128 96 0 0 1 308 24" stroke="#FF97A8" strokeWidth="5.5" />
          <path d="M58 24 A122 90 0 0 1 302 24" stroke="#FFE066" strokeWidth="5.5" />
          <path d="M64 24 A116 84 0 0 1 296 24" stroke="#87F2AA" strokeWidth="5.5" />
        </g>

        {/* 몽글몽글 구름 3덩이 (상단까지 배치) */}
        <g opacity="0.95">
          <g fill="#FFFDF7">
            <circle cx="54" cy="-38" r="11" />
            <circle cx="69" cy="-43" r="14" />
            <circle cx="85" cy="-38" r="10.5" />
            <rect x="54" y="-39" width="31" height="12" rx="6" />
          </g>
          <g fill="#FFFDF7">
            <circle cx="272" cy="-42" r="10.5" />
            <circle cx="288" cy="-47" r="13.5" />
            <circle cx="304" cy="-42" r="10" />
            <rect x="272" y="-43" width="32" height="11.5" rx="5.5" />
          </g>
          <g fill="#FFFDF7" opacity="0.9">
            <circle cx="174" cy="-58" r="8.5" />
            <circle cx="187" cy="-62" r="11" />
            <circle cx="200" cy="-58" r="8" />
            <rect x="174" y="-59" width="26" height="9.5" rx="4.5" />
          </g>
        </g>

        {/* 반짝이는 별빛 효과 (상단 하늘 + 첨탑 주변) */}
        <g>
          <path d="M136 -30 L138 -25 L143 -23 L138 -21 L136 -16 L134 -21 L129 -23 L134 -25 Z" fill="#FFE066" stroke="#3D2314" strokeWidth="0.9" />
          <path d="M226 -34 L227.6 -30 L231.6 -28.4 L227.6 -26.8 L226 -22.8 L224.4 -26.8 L220.4 -28.4 L224.4 -30 Z" fill="#FFFDF7" stroke="#E5A300" strokeWidth="0.8" />
          <path d="M138 14 L140 19 L145 21 L140 23 L138 28 L136 23 L131 21 L136 19 Z" fill="#FFE066" stroke="#3D2314" strokeWidth="0.9" />
          <path d="M224 12 L225.6 16 L229.6 17.6 L225.6 19.2 L224 23.2 L222.4 19.2 L218.4 17.6 L222.4 16 Z" fill="#FFFDF7" stroke="#E5A300" strokeWidth="0.8" />
          <circle cx="104" cy="-16" r="2.2" fill="#FFFDF7" />
          <circle cx="256" cy="-12" r="2.2" fill="#FFE066" />
        </g>

        {/* 원경 파스텔 언덕 */}
        <ellipse cx="64" cy="96" rx="92" ry="30" fill="#BCEBA2" stroke="#3D2314" strokeWidth="2" />
        <ellipse cx="298" cy="96" rx="96" ry="30" fill="#A7E08C" stroke="#3D2314" strokeWidth="2" />

        {/* 중앙 첨탑 */}
        <g stroke="#3D2314" strokeWidth="2" strokeLinejoin="round">
          <rect x="159" y="28" width="42" height="24" rx="3" fill="#FFF4D6" />
          <rect x="159" y="34" width="42" height="5" fill="#FF97A8" strokeWidth="1.4" />
          <polygon points="180,6 154,30 206,30" fill="#5CC5FA" />
          <polygon points="180,6 172,30 185,30" fill="#9EE0FF" stroke="none" />
          <polygon points="180,6 154,30 206,30" fill="none" />
          <line x1="180" y1="6" x2="180" y2="1" strokeWidth="2" />
          <path d="M180 1.5 Q189 0 195 3.5 Q189 6.5 180 6 Z" fill="#FFD447" strokeWidth="1.5" />
          <circle cx="180" cy="7.5" r="2.6" fill="#FFE066" strokeWidth="1.4" />
        </g>

        {/* 성벽 본체 + 성가퀴 + 아치 성문 + 황금 열쇠 문장 */}
        <g stroke="#3D2314" strokeWidth="2" strokeLinejoin="round">
          <rect x="122" y="47" width="116" height="44" rx="4" fill="url(#tcWall)" />
          <g stroke="#D9A86C" strokeWidth="1.1" opacity="0.65">
            <line x1="123" y1="60" x2="237" y2="60" />
            <line x1="123" y1="73" x2="237" y2="73" />
            <line x1="145" y1="48" x2="145" y2="60" />
            <line x1="215" y1="48" x2="215" y2="60" />
          </g>
          <rect x="122" y="83" width="116" height="8" fill="#FFD166" strokeWidth="1.6" />

          {/* 성가퀴(톱니 성벽) */}
          <rect x="128" y="40" width="13" height="9" rx="2" fill="#FF96A5" />
          <rect x="147" y="40" width="13" height="9" rx="2" fill="#FFF4D6" />
          <rect x="166" y="40" width="13" height="9" rx="2" fill="#FFD166" />
          <rect x="181" y="40" width="13" height="9" rx="2" fill="#FFD166" />
          <rect x="200" y="40" width="13" height="9" rx="2" fill="#FFF4D6" />
          <rect x="219" y="40" width="13" height="9" rx="2" fill="#FF96A5" />

          {/* 중앙 아치형 성문 */}
          <path d="M159 91 L159 69 A21 21 0 0 1 201 69 L201 91 Z" fill="#FF907E" />
          <path d="M163 91 L163 70 A17 17 0 0 1 197 70 L197 91 Z" fill="#FFE074" strokeWidth="1.6" />
          <path d="M166 91 L166 71 A14 14 0 0 1 194 71 L194 91 Z" fill="#9E6238" strokeWidth="1.8" />
          <line x1="180" y1="57" x2="180" y2="91" stroke="#3D2314" strokeWidth="1.6" />
          <circle cx="175" cy="78" r="2" fill="#FFE066" strokeWidth="1.2" />
          <circle cx="185" cy="78" r="2" fill="#FFE066" strokeWidth="1.2" />

          {/* 황금 열쇠 & 별 문장 메달 */}
          <circle cx="180" cy="54" r="8" fill="#FFFDF7" stroke="#3D2314" strokeWidth="1.8" />
          <circle cx="177.2" cy="54" r="2.7" fill="#FFCF33" stroke="#3D2314" strokeWidth="1.2" />
          <line x1="179.8" y1="54" x2="185.6" y2="54" stroke="#E5A300" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="183.2" y1="54" x2="183.2" y2="56.8" stroke="#3D2314" strokeWidth="1.3" />
          <line x1="185.2" y1="54" x2="185.2" y2="56.4" stroke="#3D2314" strokeWidth="1.3" />
        </g>

        {/* 좌측 원뿔 지붕 탑 */}
        <g stroke="#3D2314" strokeWidth="2" strokeLinejoin="round">
          <rect x="97" y="37" width="32" height="54" rx="4" fill="#8CD8FF" />
          <line x1="98" y1="53" x2="128" y2="53" stroke="#5CB2E8" strokeWidth="1.2" />
          <line x1="98" y1="71" x2="128" y2="71" stroke="#5CB2E8" strokeWidth="1.2" />
          <rect x="94" y="33" width="38" height="6" rx="2" fill="#FFF4D6" />
          <rect x="96" y="29" width="8" height="5" rx="1.5" fill="#FFD166" strokeWidth="1.5" />
          <rect x="109" y="29" width="8" height="5" rx="1.5" fill="#FF96A5" strokeWidth="1.5" />
          <rect x="122" y="29" width="8" height="5" rx="1.5" fill="#FFD166" strokeWidth="1.5" />
          <path d="M108 64 L108 55 A5 5 0 0 1 118 55 L118 64 Z" fill="#FFFDF7" strokeWidth="1.6" />
          <polygon points="113,10 92,33 134,33" fill="#FF7396" />
          <polygon points="113,10 105,33 116,33" fill="#FFA8BF" stroke="none" />
          <polygon points="113,10 92,33 134,33" fill="none" />
          <line x1="113" y1="10" x2="113" y2="3" strokeWidth="2" />
          <path d="M113 3.5 Q122 2 128 5.5 Q122 8.5 113 8 Z" fill="#FFE066" strokeWidth="1.5" />
          <circle cx="113" cy="11" r="2.4" fill="#FFE066" strokeWidth="1.3" />
        </g>

        {/* 우측 원뿔 지붕 탑 */}
        <g stroke="#3D2314" strokeWidth="2" strokeLinejoin="round">
          <rect x="231" y="37" width="32" height="54" rx="4" fill="#FFDF85" />
          <line x1="232" y1="53" x2="262" y2="53" stroke="#E0B148" strokeWidth="1.2" />
          <line x1="232" y1="71" x2="262" y2="71" stroke="#E0B148" strokeWidth="1.2" />
          <rect x="228" y="33" width="38" height="6" rx="2" fill="#FFF4D6" />
          <rect x="230" y="29" width="8" height="5" rx="1.5" fill="#72C8FA" strokeWidth="1.5" />
          <rect x="243" y="29" width="8" height="5" rx="1.5" fill="#FF96A5" strokeWidth="1.5" />
          <rect x="256" y="29" width="8" height="5" rx="1.5" fill="#72C8FA" strokeWidth="1.5" />
          <path d="M242 64 L242 55 A5 5 0 0 1 252 55 L252 64 Z" fill="#FFFDF7" strokeWidth="1.6" />
          <polygon points="247,10 226,33 268,33" fill="#4FC0F7" />
          <polygon points="247,10 239,33 250,33" fill="#9AE0FF" stroke="none" />
          <polygon points="247,10 226,33 268,33" fill="none" />
          <line x1="247" y1="10" x2="247" y2="3" strokeWidth="2" />
          <path d="M247 3.5 Q256 2 262 5.5 Q256 8.5 247 8 Z" fill="#FF7396" strokeWidth="1.5" />
          <circle cx="247" cy="11" r="2.4" fill="#FFE066" strokeWidth="1.3" />
        </g>

        {/* 파티 깃발 가랜드 */}
        <g stroke="#3D2314" strokeWidth="1.1">
          <path d="M128 38 Q154 46 164 34" fill="none" strokeWidth="1.2" />
          <polygon points="136,40 142,41 139,47" fill="#FFE066" />
          <polygon points="146,41 152,41 149,47" fill="#FF7396" />
          <polygon points="155,39 161,37 159,44" fill="#72C8FA" />
          <path d="M196 34 Q206 46 232 38" fill="none" strokeWidth="1.2" />
          <polygon points="200,37 206,39 202,44" fill="#87F2AA" />
          <polygon points="209,41 215,41 212,47" fill="#FFE066" />
          <polygon points="219,41 225,40 222,47" fill="#FF7396" />
        </g>

        {/* 전경: 나무 블록 다리 & 장난감 기차 레일 */}
        <rect x="0" y="88" width="360" height="30" fill="url(#tcGround)" stroke="#3D2314" strokeWidth="2.2" />
        <path d="M0 105 Q180 95 360 105" stroke="#B67842" strokeWidth="9" fill="none" />
        <path d="M0 105 Q180 95 360 105" stroke="#FFE7B3" strokeWidth="5" strokeDasharray="4 6" fill="none" />
        <path d="M0 101.5 Q180 91.5 360 101.5" stroke="#7A4C25" strokeWidth="1.4" fill="none" />
        <path d="M0 108.5 Q180 98.5 360 108.5" stroke="#7A4C25" strokeWidth="1.4" fill="none" />
        <g stroke="#3D2314" strokeWidth="1.7" strokeLinejoin="round">
          <polygon points="164,90 196,90 202,118 158,118" fill="#E6B274" />
          <line x1="163" y1="97" x2="197" y2="97" stroke="#9E6238" strokeWidth="1.4" />
          <line x1="161" y1="104" x2="199" y2="104" stroke="#9E6238" strokeWidth="1.4" />
          <rect x="157" y="88" width="6" height="8" rx="1.5" fill="#FF96A5" />
          <rect x="197" y="88" width="6" height="8" rx="1.5" fill="#72C8FA" />
        </g>
      </svg>
    );
  }

  if (themeId === 'candy_forest') {
    return (
      <svg
        viewBox="0 -92 360 210"
        preserveAspectRatio="xMidYMax meet"
        className="w-full h-full block"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cfSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFC7E2" />
            <stop offset="48%" stopColor="#FFE4F2" />
            <stop offset="82%" stopColor="#FFF2F8" />
            <stop offset="100%" stopColor="#FFF7F0" />
          </linearGradient>
        </defs>

        {/* 달콤한 딸기 우유 하늘 */}
        <rect x="-20" y="-96" width="400" height="218" fill="url(#cfSky)" />

        {/* 솜사탕 구름 3덩이 (상단까지 배치) */}
        <g fill="#FFFDF7" opacity="0.94">
          <circle cx="62" cy="-38" r="11" />
          <circle cx="77" cy="-43" r="14" />
          <circle cx="93" cy="-38" r="10.5" />
          <rect x="62" y="-39" width="31" height="12" rx="6" />

          <circle cx="174" cy="-54" r="9.5" />
          <circle cx="188" cy="-58" r="12" />
          <circle cx="202" cy="-54" r="9" />
          <rect x="174" y="-55" width="28" height="10.5" rx="5" />

          <circle cx="272" cy="-34" r="10.5" />
          <circle cx="288" cy="-39" r="13" />
          <circle cx="303" cy="-34" r="9.5" />
          <rect x="272" y="-35" width="31" height="11" rx="5.5" />
        </g>

        {/* 상단 하늘 별사탕 반짝임 */}
        <g>
          <path d="M128 -26 L130 -21 L135 -19 L130 -17 L128 -12 L126 -17 L121 -19 L126 -21 Z" fill="#FFE066" stroke="#3D2314" strokeWidth="0.9" />
          <path d="M234 -28 L235.6 -24 L239.6 -22.4 L235.6 -20.8 L234 -16.8 L232.4 -20.8 L228.4 -22.4 L232.4 -24 Z" fill="#7CE0FF" stroke="#3D2314" strokeWidth="0.8" />
          <path d="M134 10 L136 15 L141 17 L136 19 L134 24 L132 19 L127 17 L132 15 Z" fill="#FFE066" stroke="#3D2314" strokeWidth="0.9" />
          <circle cx="160" cy="-20" r="2.6" fill="#FF7EB1" />
          <circle cx="206" cy="-14" r="2.4" fill="#87F2AA" />
          <circle cx="96" cy="-8" r="2.2" fill="#FFE066" />
          <circle cx="260" cy="-4" r="2.2" fill="#FF7EB1" />
        </g>

        {/* 딸기 생크림 언덕 2겹 */}
        <ellipse cx="90" cy="108" rx="145" ry="48" fill="#FFBBD4" stroke="#3D2314" strokeWidth="2.2" />
        <path d="M0 78 Q24 68 48 77 Q74 66 102 76 Q130 67 156 79 L156 96 L0 96 Z" fill="#FFFDF7" stroke="#3D2314" strokeWidth="1.6" />
        <ellipse cx="272" cy="110" rx="150" ry="50" fill="#FF9FC2" stroke="#3D2314" strokeWidth="2.2" />
        <path d="M196 80 Q222 69 250 78 Q278 68 308 77 Q336 69 360 79 L360 98 L196 98 Z" fill="#FFF7FB" stroke="#3D2314" strokeWidth="1.6" />

        {/* 중앙 줄무늬 사탕 지팡이 아치 */}
        <g strokeLinecap="round" fill="none">
          <path d="M132 94 L132 52 A48 34 0 0 1 228 52 L228 94" stroke="#3D2314" strokeWidth="14" />
          <path d="M132 94 L132 52 A48 34 0 0 1 228 52 L228 94" stroke="#FFFDF7" strokeWidth="10" />
          <path d="M132 94 L132 52 A48 34 0 0 1 228 52 L228 94" stroke="#FF5C8A" strokeWidth="10" strokeDasharray="8 8" />
        </g>
        {/* 아치 상단 리본 */}
        <g stroke="#3D2314" strokeWidth="1.6">
          <ellipse cx="171" cy="20" rx="9" ry="5.5" fill="#FF6B9D" transform="rotate(-14 171 20)" />
          <ellipse cx="189" cy="20" rx="9" ry="5.5" fill="#FF6B9D" transform="rotate(14 189 20)" />
          <circle cx="180" cy="20" r="4.2" fill="#FFE066" />
        </g>

        {/* 아치 안 웨이퍼 오솔길 */}
        <path d="M162 118 Q180 94 180 78" stroke="#EAB87A" strokeWidth="28" fill="none" strokeLinecap="round" />
        <path d="M162 118 Q180 94 180 78" stroke="#C58B4B" strokeWidth="2" strokeDasharray="4 6" fill="none" opacity="0.7" />

        {/* 롤리팝 나무 좌우 */}
        <g stroke="#3D2314" strokeWidth="2">
          <rect x="44" y="54" width="6" height="32" rx="2.5" fill="#FFFDF7" />
          <circle cx="47" cy="44" r="14" fill="#6EE7B7" />
          <circle cx="47" cy="44" r="8" fill="none" stroke="#FFFDF7" strokeWidth="2.8" />
          <rect x="310" y="52" width="6" height="34" rx="2.5" fill="#FFFDF7" />
          <circle cx="313" cy="42" r="14" fill="#FF7EB1" />
          <circle cx="313" cy="42" r="8" fill="none" stroke="#FFFDF7" strokeWidth="2.8" />
        </g>

        {/* 도넛 바위 (좌) & 마카롱 바위 (우) */}
        <g stroke="#3D2314" strokeWidth="1.8">
          {/* 도넛 바위 */}
          <ellipse cx="96" cy="84" rx="18" ry="12" fill="#E6A969" />
          <path d="M79 82 Q88 70 96 72 Q105 70 113 82 Q106 87 96 85 Q86 87 79 82 Z" fill="#FF78A9" />
          <ellipse cx="96" cy="81" rx="5.5" ry="3.2" fill="#FFF7F0" />
          <circle cx="88" cy="77" r="1.4" fill="#FFE066" stroke="none" />
          <circle cx="104" cy="77" r="1.4" fill="#7CE0FF" stroke="none" />
          {/* 마카롱 바위 */}
          <ellipse cx="264" cy="87" rx="17" ry="6.5" fill="#8AEEC0" />
          <rect x="249" y="79" width="30" height="6" rx="3" fill="#FFFDF7" />
          <ellipse cx="264" cy="78" rx="17" ry="6.5" fill="#8AEEC0" />
          <ellipse cx="260" cy="76" rx="6" ry="2" fill="#C9FCE5" stroke="none" />
        </g>
      </svg>
    );
  }

  if (themeId === 'volcano_canyon') {
    return (
      <svg
        viewBox="0 -92 360 210"
        preserveAspectRatio="xMidYMax meet"
        className="w-full h-full block"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6D2E5E" />
            <stop offset="48%" stopColor="#B85358" />
            <stop offset="78%" stopColor="#E6825C" />
            <stop offset="100%" stopColor="#FFD28A" />
          </linearGradient>
          <radialGradient id="vGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE066" stopOpacity="0.95" />
            <stop offset="60%" stopColor="#FF7B3B" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#FF7B3B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* 노을빛 자주·호박 하늘 */}
        <rect x="-20" y="-96" width="400" height="218" fill="url(#vSky)" />

        {/* 상단 하늘: 노을빛 달 & 화산 피어오르는 연기 구름 */}
        <circle cx="298" cy="-40" r="22" fill="#FFE066" opacity="0.22" />
        <circle cx="298" cy="-40" r="12" fill="#FFE8A3" stroke="#3D2314" strokeWidth="1.8" />
        <g fill="#F4A88C" opacity="0.34">
          <circle cx="72" cy="-32" r="12" />
          <circle cx="88" cy="-36" r="15" />
          <circle cx="106" cy="-32" r="11" />
          <circle cx="180" cy="-16" r="13" />
          <circle cx="194" cy="-30" r="15" />
          <circle cx="174" cy="-46" r="12" />
        </g>
        <g fill="#FFF29C" opacity="0.9">
          <circle cx="122" cy="-48" r="2.2" />
          <circle cx="236" cy="-52" r="2" />
          <circle cx="164" cy="-26" r="2.4" fill="#FF9E64" />
          <circle cx="204" cy="-18" r="2" />
        </g>

        {/* 원경 자주빛 협곡 절벽 */}
        <g stroke="#3D2314" strokeWidth="2" strokeLinejoin="round">
          <polygon points="0,90 0,40 34,36 58,52 88,46 112,90" fill="#6F3758" />
          <polygon points="248,90 274,44 304,50 330,34 360,40 360,90" fill="#6F3758" />
          {/* 중경 붉은 협곡 바위층 */}
          <polygon points="0,94 22,56 64,62 96,94" fill="#9E4B45" />
          <polygon points="264,94 298,60 338,54 360,94" fill="#9E4B45" />
          {/* 중앙 둥글고 웅장한 화산 봉우리 */}
          <path d="M104 94 Q146 22 180 28 Q214 22 256 94 Z" fill="#8C4243" />
          <path d="M126 94 Q152 46 180 48 Q208 46 234 94 Z" fill="#A6534C" stroke="none" />
          <ellipse cx="180" cy="30" rx="22" ry="7.5" fill="#FFB347" />
          <ellipse cx="180" cy="30" rx="13" ry="4" fill="#FFF08A" stroke="none" />
          {/* 흐르는 따뜻한 용암 줄기 */}
          <path d="M172 34 Q182 54 174 74 Q168 84 176 92" stroke="#FFD447" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M172 34 Q182 54 174 74 Q168 84 176 92" stroke="#FFF8B8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>

        {/* 바닥 협곡 지반 + 용암 균열 빛 */}
        <rect x="0" y="84" width="360" height="34" fill="#B96C58" stroke="#3D2314" strokeWidth="2.2" />
        <ellipse cx="180" cy="100" rx="58" ry="14" fill="url(#vGlow)" />
        <path d="M46 98 L82 95 L108 103 L142 97" stroke="#FF8A3D" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        <path d="M46 98 L82 95 L108 103 L142 97" stroke="#FFF29C" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M218 99 L252 94 L286 102 L316 96" stroke="#FF8A3D" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        <path d="M218 99 L252 94 L286 102 L316 96" stroke="#FFF29C" strokeWidth="1.8" fill="none" strokeLinecap="round" />

        {/* 빛나는 수정 군락 (좌·우) */}
        <g stroke="#3D2314" strokeWidth="1.8" strokeLinejoin="round">
          <circle cx="52" cy="78" r="18" fill="url(#vGlow)" stroke="none" />
          <polygon points="44,58 53,75 48,90 38,90 34,75" fill="#FF7B54" />
          <polygon points="58,66 66,79 62,91 53,91 50,79" fill="#FFD447" />
          <polygon points="44,58 46,75 42,88 38,88 38,75" fill="#FFB38A" stroke="none" />

          <circle cx="304" cy="76" r="20" fill="url(#vGlow)" stroke="none" />
          <polygon points="296,54 307,74 301,90 289,90 284,74" fill="#FFD447" />
          <polygon points="314,64 323,78 318,91 309,91 305,78" fill="#C084FC" />
          <polygon points="296,54 299,74 294,88 290,88 289,74" fill="#FFF3B0" stroke="none" />
        </g>

        {/* 떠오르는 불티 파티클 */}
        <g fill="#FFF29C">
          <circle cx="128" cy="46" r="2.2" />
          <circle cx="152" cy="24" r="1.8" />
          <circle cx="212" cy="28" r="2.4" />
          <circle cx="238" cy="50" r="1.8" />
          <circle cx="192" cy="14" r="2" fill="#FF9E64" />
          <circle cx="164" cy="18" r="1.6" fill="#FF9E64" />
        </g>
      </svg>
    );
  }

  // space_station
  return (
    <svg
      viewBox="0 -92 360 210"
      preserveAspectRatio="xMidYMax meet"
      className="w-full h-full block"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#17123E" />
          <stop offset="52%" stopColor="#2D246A" />
          <stop offset="82%" stopColor="#46368A" />
          <stop offset="100%" stopColor="#5D4199" />
        </linearGradient>
        <radialGradient id="sNebula" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FF87D4" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#7C5CFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#7C5CFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sBeaconGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#7CEEFF" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#38BDF8" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 깊은 밤하늘 + 성운 그라데이션 */}
      <rect x="-20" y="-96" width="400" height="218" fill="url(#sSky)" />
      <ellipse cx="105" cy="-26" rx="108" ry="44" fill="url(#sNebula)" />
      <ellipse cx="268" cy="-30" rx="94" ry="38" fill="url(#sNebula)" />
      <ellipse cx="180" cy="28" rx="110" ry="32" fill="url(#sNebula)" />

      {/* 떠다니는 유성 (별똥별 2줄기 - 상단 하늘 배치) */}
      <g strokeLinecap="round">
        <line x1="92" y1="-54" x2="132" y2="-38" stroke="#FFE066" strokeWidth="2.4" opacity="0.88" />
        <circle cx="132" cy="-38" r="3" fill="#FFFDF7" />
        <line x1="202" y1="-44" x2="230" y2="-32" stroke="#A5F3FC" strokeWidth="2" opacity="0.82" />
        <circle cx="230" cy="-32" r="2.4" fill="#FFFDF7" />
      </g>

      {/* 반짝 별과 별자리 (상단~중단 고르게 분포) */}
      <g stroke="#C4B5FD" strokeWidth="1.1" opacity="0.58">
        <line x1="38" y1="-34" x2="64" y2="-20" />
        <line x1="64" y1="-20" x2="88" y2="-36" />
        <line x1="38" y1="22" x2="62" y2="34" />
      </g>
      <g fill="#FFF3B0">
        <circle cx="38" cy="-34" r="2.4" />
        <circle cx="64" cy="-20" r="2.4" />
        <circle cx="88" cy="-36" r="2.2" />
        <circle cx="164" cy="-58" r="2.1" />
        <circle cx="182" cy="-20" r="1.9" fill="#A5F3FC" />
        <circle cx="328" cy="-48" r="2.3" />
        <circle cx="38" cy="22" r="2.1" />
        <circle cx="62" cy="34" r="2" />
        <circle cx="314" cy="24" r="1.8" fill="#A5F3FC" />
      </g>

      {/* 고리가 있는 파스텔 행성 (상단 우측 하늘) */}
      <g>
        <circle cx="278" cy="-22" r="18" fill="#FFA6C9" stroke="#3D2314" strokeWidth="2" />
        <path d="M262 -24 Q278 -31 294 -24" stroke="#FFD6E8" strokeWidth="2.5" fill="none" opacity="0.8" />
        <ellipse cx="278" cy="-22" rx="34" ry="8.5" fill="none" stroke="#FFE066" strokeWidth="3.4" transform="rotate(-14 278 -22)" />
        <circle cx="240" cy="-34" r="5" fill="#A5F3FC" stroke="#3D2314" strokeWidth="1.5" />
      </g>

      {/* 중앙 별빛 관측 돔 */}
      <g stroke="#3D2314" strokeWidth="2" strokeLinejoin="round">
        <circle cx="180" cy="64" r="28" fill="url(#sBeaconGlow)" stroke="none" />
        {/* 유리 돔 */}
        <path d="M148 86 A32 30 0 0 1 212 86 Z" fill="#7CD4FD" />
        <path d="M156 84 A24 22 0 0 1 204 84 Z" fill="#C4B5FD" opacity="0.45" stroke="none" />
        {/* 유리 반사 하이라이트 */}
        <path d="M158 68 Q166 58 178 58" stroke="#FFFDF7" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        {/* 내부 황금 별 코어 */}
        <path d="M180 62 L182.2 67 L187.5 67.6 L183.4 71 L184.5 76 L180 73.2 L175.5 76 L176.6 71 L172.5 67.6 L177.8 67 Z" fill="#FFE066" strokeWidth="1.3" />
        {/* 관측 돔 금속 받침 */}
        <rect x="142" y="80" width="76" height="9" rx="4" fill="#A78BFA" />
        <circle cx="154" cy="84.5" r="2" fill="#FFE066" stroke="none" />
        <circle cx="180" cy="84.5" r="2" fill="#7CEEFF" stroke="none" />
        <circle cx="206" cy="84.5" r="2" fill="#FFE066" stroke="none" />
      </g>

      {/* 좌우 발광 별빛 비콘 */}
      <g stroke="#3D2314" strokeWidth="1.7">
        <circle cx="96" cy="66" r="14" fill="url(#sBeaconGlow)" stroke="none" />
        <rect x="92" y="72" width="8" height="16" rx="2" fill="#94A3B8" />
        <polygon points="96,56 102,66 96,74 90,66" fill="#7CEEFF" />

        <circle cx="264" cy="66" r="14" fill="url(#sBeaconGlow)" stroke="none" />
        <rect x="260" y="72" width="8" height="16" rx="2" fill="#94A3B8" />
        <polygon points="264,56 270,66 264,74 258,66" fill="#FFE066" />
      </g>

      {/* 우주 정거장 데크 바닥 */}
      <rect x="0" y="86" width="360" height="32" fill="#4B438F" stroke="#3D2314" strokeWidth="2.2" />
      <line x1="0" y1="99" x2="360" y2="99" stroke="#7CEEFF" strokeWidth="2" strokeDasharray="10 10" opacity="0.7" />
    </svg>
  );
}

/** 모험 로비 전용 현재 월드 테마 일러스트 미리보기 카드 */
export function AdventureThemePreview({
  currentStage,
  highestStageCleared,
  adventurePet,
}: AdventureThemePreviewProps) {
  const [detailOpen, setDetailOpen] = useState(false);
  const stageCfg = getStageConfig(currentStage);
  const stageTheme = STAGE_THEMES[stageCfg.theme];
  const meta = THEME_CARD_META[stageCfg.theme];
  const readyBannerUrl = getReadyLobbyBannerUrl(stageCfg.theme);

  // 현재 월드 진행도 계산 (2스테이지마다 다음 테마로 전환, 10스테이지 주기)
  const cycleIndex = ((currentStage - 1) % 10);
  const worldIdx = Math.floor(cycleIndex / 2); // 0..4
  const stepInWorld = (cycleIndex % 2) + 1; // 1 or 2
  const nextWorldId = WORLD_ORDER[(worldIdx + 1) % WORLD_ORDER.length];
  const nextWorldName = STAGE_THEMES[nextWorldId].name;
  const stagesUntilNextWorld = stepInWorld === 1 ? 2 : 1;

  return (
    <>
    <div
      role="button"
      tabIndex={0}
      onClick={() => {
        playClickSound();
        setDetailOpen(true);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          playClickSound();
          setDetailOpen(true);
        }
      }}
      className="cartoon-card h-full flex flex-col overflow-hidden cursor-pointer active:scale-[0.99] transition-transform"
      style={{ backgroundColor: meta.frameBg }}
    >
      {/* 1. 테마 일러스트 배너 (단순화: 출전 펫/보스 이름 + 우측 상단 [자세히 보기] 버튼) */}
      <div
        className="relative flex-1 min-h-[160px] h-full w-full overflow-hidden"
        style={{ background: meta.skyGradient }}
      >
        {readyBannerUrl ? (
          <img
            src={readyBannerUrl}
            alt={stageTheme.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <ThemeSceneSvg themeId={stageCfg.theme} />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#2B180E]/55 via-[#2B180E]/20 to-transparent"
        />

        {/* 좌측 상단: 단계 배지 (우측 [자세히 보기] 버튼과 좌우 균형) */}
        <span
          className="pointer-events-none absolute top-2.5 left-2.5 z-10 min-h-[44px] rounded-2xl bg-[#FFE066]/95 border-2 border-[#3D2314] border-b-[3.5px] px-3.5 py-1.5 flex items-center text-[16px] font-extrabold font-num text-[#2B180E] shadow-sm"
        >
          STAGE {currentStage}
        </span>

        <button
          type="button"
          data-testid="stage-detail-btn"
          onClick={(e) => {
            e.stopPropagation();
            playClickSound();
            setDetailOpen(true);
          }}
          className="absolute top-2.5 right-2.5 z-10 min-h-[44px] rounded-2xl bg-[#FFFDF7]/95 border-2 border-[#3D2314] border-b-[3.5px] px-3 py-1.5 flex items-center gap-1.5 text-[16px] font-extrabold text-[#2B180E] shadow-sm cursor-pointer"
        >
          <Info className="w-4 h-4 stroke-[2.6] text-[#0369A1]" />
          <span>자세히 보기</span>
        </button>

        {/* 하단 좌우: 출전 펫 vs 지역 보스 미니 구도 */}
        <div className="absolute bottom-1.5 inset-x-2 flex items-end justify-between pointer-events-none">
          <div className="flex items-center gap-1.5 bg-[#FFFDF7]/95 border-2 border-[#3D2314] rounded-xl px-1.5 py-0.5 shadow-[0_2px_0_#3D2314]">
            <div className="w-10 h-10 shrink-0">
              <PetIllustration
                speciesId={adventurePet.speciesId}
                stage={adventurePet.stage}
                showShadow={false}
              />
            </div>
            <div className="text-left pr-1">
              <div className="text-[17px] font-extrabold text-[#2B180E] leading-tight font-display">
                {adventurePet.nickname}
              </div>
            </div>
          </div>

          <span className="cartoon-badge bg-[#FFE066] px-1.5 py-0.5 text-[10px] font-extrabold text-[#2B180E] mb-0.5">
            <Swords className="w-3 h-3 inline -mt-0.5 mr-0.5" />
            VS
          </span>

          <div className="flex items-center gap-1.5 bg-[#FFFDF7]/95 border-2 border-[#3D2314] rounded-xl px-1.5 py-0.5 shadow-[0_2px_0_#3D2314]">
            <div className="text-right pl-1 max-w-[96px]">
              <div className="text-[10px] font-extrabold text-[#2B180E] leading-tight truncate">
                {stageCfg.boss.name}
              </div>
            </div>
            <div className="w-7 h-7 sm:w-8 sm:h-8 shrink-0">
              <img
                src={stageCfg.boss.imageUrl}
                alt={stageCfg.boss.name}
                className="w-full h-full object-contain"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. 스테이지 정보 모달 */}
    </div>
    {detailOpen &&
      createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#2B180E]/65 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="스테이지 정보"
          onClick={() => {
            playClickSound();
            setDetailOpen(false);
          }}
        >
          <div
            className="game-modal-frame w-full max-w-[390px] max-h-[85dvh] flex flex-col overflow-hidden animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="game-modal-header flex items-center justify-between bg-[#FFE066] px-4 py-3 shrink-0">
              <h2 className="text-[22px] font-extrabold font-display text-[#2B180E] truncate">
                {currentStage}단계 {stageTheme.name}
              </h2>
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setDetailOpen(false);
                }}
                aria-label="닫기"
                className="game-btn game-btn-secondary w-11 h-11 rounded-xl p-0 shrink-0"
              >
                <X className="w-6 h-6 stroke-[3]" />
              </button>
            </div>
            <div className="p-4 space-y-3.5 overflow-y-auto">
              <div className="rounded-2xl bg-[#FFF8E7] border-2 border-[#3D2314]/30 p-3 space-y-1">
                <div className="text-[19px] font-extrabold text-[#2B180E]">{stageCfg.areaName}</div>
                <p className="text-[16px] font-bold text-[#5C3D28]">{meta.subtitle}</p>
                {highestStageCleared > 0 && (
                  <div className="text-[16px] font-extrabold text-[#B45309]">
                    내 최고 기록: {highestStageCleared}단계 돌파
                  </div>
                )}
              </div>
              <div className="kid-panel p-3.5 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#FFF8E7] border-2 border-[#3D2314] p-1 shrink-0">
                    <img src={stageCfg.boss.imageUrl} alt={stageCfg.boss.name} className="w-full h-full object-contain" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[16px] font-extrabold text-[#BE123C]">지역 보스</div>
                    <div className="text-[20px] font-extrabold text-[#2B180E] truncate">{stageCfg.boss.name}</div>
                  </div>
                </div>
                <p className="text-[16px] font-bold text-[#3D2314] leading-snug">• 1페이즈: {stageCfg.boss.phase1Desc}</p>
                <p className="text-[16px] font-bold text-[#5C3D28] leading-snug">• 2페이즈: {stageCfg.boss.phase2Desc}</p>
              </div>
              <div className="kid-panel p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-[18px] font-extrabold text-[#2B180E]">
                  <Sparkles className="w-5 h-5 text-[#D97706] shrink-0" />
                  <span>전투 보상 및 필드 안내</span>
                </div>
                <p className="text-[16px] font-extrabold" style={{ color: meta.accentText }}>{meta.lootHint}</p>
                <p className="text-[16px] font-bold text-[#5C3D28]">
                  대형 필드 4방 · 적 {stageCfg.baseEnemyCount}마리+ · 방 클리어 보물상자
                </p>
              </div>
              <div className="kid-panel p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[18px] font-extrabold text-[#2B180E] flex items-center gap-1.5">
                    <Compass className="w-5 h-5 text-[#B45309]" />
                    5대 모험 월드 여정
                  </span>
                  <span className="text-[15px] font-extrabold text-[#B45309]">
                    다음 [{nextWorldName}]까지 {stagesUntilNextWorld}단계
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {WORLD_ORDER.map((wId, idx) => {
                    const wTheme = STAGE_THEMES[wId];
                    const isCurrent = idx === worldIdx;
                    const isPassed = idx < worldIdx;
                    return (
                      <div
                        key={wId}
                        className={`rounded-xl px-3 py-2 text-[16px] font-extrabold border-2 text-center ${
                          isCurrent
                            ? 'border-[#3D2314] text-[#2B180E]'
                            : isPassed
                              ? 'border-[#16A34A]/60 bg-[#DCFCE7] text-[#14532D]'
                              : 'border-[#3D2314]/25 bg-[#F5EFE2] text-[#7D6E60]'
                        }`}
                        style={isCurrent ? { backgroundColor: wTheme.badgeBg } : undefined}
                      >
                        {idx + 1}. {wTheme.name}
                        {isCurrent ? ' (현재)' : isPassed ? ' ✓' : ''}
                      </div>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setDetailOpen(false);
                }}
                className="game-btn game-btn-gold w-full text-[18px]"
              >
                확인했어요
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
