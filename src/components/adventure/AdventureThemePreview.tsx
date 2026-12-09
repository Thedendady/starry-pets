import { Compass, Sparkles, Swords } from 'lucide-react';
import { getStageConfig, STAGE_THEMES } from '../../data/stages';
import { getReadyLobbyBannerUrl } from '../../engine/themes/themeAssetManifest';
import type { OwnedPet, StageLevel, StageThemeId } from '../../types/game';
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
    skyGradient: 'linear-gradient(180deg, #BCEBFF 0%, #E7F9FF 52%, #A6E878 52%, #7CC950 100%)',
    lootHint: '일반 · 고급 · 희귀 장비 드랍',
  },
  toy_castle: {
    subtitle: '나무 블록 성탑과 장난감 기차의 왕국',
    frameBg: '#FFFBEB',
    accentBg: '#E0F2FE',
    accentText: '#0369A1',
    chipBorder: '#4CC9F0',
    skyGradient: 'linear-gradient(180deg, #9AD8FF 0%, #DDF3FF 54%, #FBE6AE 54%, #F5CE7A 100%)',
    lootHint: '고급 · 희귀 · 영웅 장비 드랍',
  },
  candy_forest: {
    subtitle: '마시멜로 나무와 롤리팝이 가득한 과자 숲',
    frameBg: '#FFF5F9',
    accentBg: '#FCE7F3',
    accentText: '#BE185D',
    chipBorder: '#F472B6',
    skyGradient: 'linear-gradient(180deg, #FFD8EB 0%, #FFF2F8 54%, #F9D9E5 54%, #F3B8CE 100%)',
    lootHint: '희귀 · 영웅 · 전설 장비 드랍',
  },
  volcano_canyon: {
    subtitle: '따뜻한 호박빛 수정이 흐르는 신비로운 협곡',
    frameBg: '#FFF7ED',
    accentBg: '#FFEDD5',
    accentText: '#C2410C',
    chipBorder: '#FB923C',
    skyGradient: 'linear-gradient(180deg, #FDBA8C 0%, #FFE4C4 54%, #D99B7E 54%, #B57056 100%)',
    lootHint: '희귀 · 영웅 · 전설 장비 강화 드랍',
  },
  space_station: {
    subtitle: '파스텔 행성과 별자리가 빛나는 별빛 여행',
    frameBg: '#F5F3FF',
    accentBg: '#EDE9FE',
    accentText: '#5B21B6',
    chipBorder: '#A78BFA',
    skyGradient: 'linear-gradient(180deg, #252058 0%, #423A8A 56%, #5B52A8 56%, #3D367A 100%)',
    lootHint: '영웅 · 전설 최상급 세트 장비 드랍',
  },
};

/** 테마별 동화책 일러스트 배경 SVG (외부 PNG 배너 미준비 시 즉시 표시) */
function ThemeSceneSvg({ themeId }: { themeId: StageThemeId }) {
  if (themeId === 'meadow') {
    return (
      <svg viewBox="0 0 360 118" className="w-full h-full object-cover" aria-hidden="true">
        <defs>
          <linearGradient id="mSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9CE0FF" />
            <stop offset="100%" stopColor="#E6F9FF" />
          </linearGradient>
        </defs>
        <rect width="360" height="118" fill="url(#mSky)" />
        {/* 햇살과 구름 */}
        <circle cx="48" cy="28" r="14" fill="#FFE066" stroke="#3D2314" strokeWidth="2.5" />
        <g fill="#FFFDF7" opacity="0.92">
          <ellipse cx="140" cy="26" rx="22" ry="10" />
          <ellipse cx="156" cy="24" rx="14" ry="8" />
          <ellipse cx="290" cy="24" rx="24" ry="10" />
        </g>
        {/* 겹겹이 동화 언덕 */}
        <ellipse cx="90" cy="108" rx="135" ry="52" fill="#89DC66" stroke="#3D2314" strokeWidth="2.5" />
        <ellipse cx="275" cy="112" rx="145" ry="56" fill="#6AC351" stroke="#3D2314" strokeWidth="2.5" />
        {/* 구불구불 오솔길 */}
        <path d="M165 118 Q185 88 175 68" stroke="#F4DFB7" strokeWidth="24" fill="none" strokeLinecap="round" />
        {/* 숲 나무 & 버섯 & 꽃 */}
        <g stroke="#3D2314" strokeWidth="2.2">
          <rect x="26" y="66" width="8" height="18" rx="3" fill="#9C6644" />
          <circle cx="30" cy="56" r="15" fill="#53B346" />
          <rect x="318" y="62" width="9" height="20" rx="3" fill="#9C6644" />
          <circle cx="322" cy="52" r="16" fill="#4C9D42" />
          {/* 빨간 버섯 */}
          <rect x="86" y="88" width="6" height="8" rx="2" fill="#FFF5E1" />
          <ellipse cx="89" cy="87" rx="9" ry="5.5" fill="#F25C66" />
        </g>
        <circle cx="118" cy="96" r="3.5" fill="#FFFDF7" />
        <circle cx="242" cy="92" r="3.5" fill="#FFE066" />
        <circle cx="256" cy="98" r="3" fill="#FFD1E3" />
      </svg>
    );
  }

  if (themeId === 'toy_castle') {
    return (
      <svg viewBox="0 0 360 118" className="w-full h-full object-cover" aria-hidden="true">
        <rect width="360" height="118" fill="#BCE6FF" />
        <ellipse cx="75" cy="24" rx="22" ry="9" fill="#FFFDF7" opacity="0.92" />
        <ellipse cx="285" cy="26" rx="24" ry="9" fill="#FFFDF7" opacity="0.92" />
        {/* 장난감 성 실루엣 */}
        <g stroke="#3D2314" strokeWidth="2.4">
          <rect x="122" y="42" width="116" height="50" rx="6" fill="#FFE066" />
          <rect x="96" y="28" width="36" height="64" rx="6" fill="#72C8FA" />
          <polygon points="114,6 92,30 136,30" fill="#FF6B9D" />
          <rect x="228" y="28" width="36" height="64" rx="6" fill="#8CE3A2" />
          <polygon points="246,6 224,30 268,30" fill="#A78BFA" />
          <rect x="164" y="60" width="32" height="32" rx="14" fill="#9C6644" />
          {/* 깃발 */}
          <line x1="114" y1="6" x2="114" y2="1" />
          <polygon points="114,2 128,6 114,10" fill="#FFE066" />
        </g>
        {/* 파스텔 블록 바닥 & 장난감 기차 레일 */}
        <rect x="0" y="84" width="360" height="34" fill="#FCEBC2" stroke="#3D2314" strokeWidth="2.5" />
        <path d="M0 102 Q180 90 360 104" stroke="#C98A4B" strokeWidth="10" fill="none" />
        <path d="M0 102 Q180 90 360 104" stroke="#FFFDF7" strokeWidth="2" strokeDasharray="8 8" fill="none" />
        {/* 선물 상자 */}
        <g stroke="#3D2314" strokeWidth="2">
          <rect x="34" y="72" width="22" height="20" rx="4" fill="#FF8FAB" />
          <rect x="42" y="72" width="6" height="20" fill="#FFE066" />
        </g>
      </svg>
    );
  }

  if (themeId === 'candy_forest') {
    return (
      <svg viewBox="0 0 360 118" className="w-full h-full object-cover" aria-hidden="true">
        <rect width="360" height="118" fill="#FFE3F1" />
        {/* 딸기 크림 언덕 */}
        <ellipse cx="95" cy="108" rx="135" ry="48" fill="#FFFDF7" stroke="#3D2314" strokeWidth="2.4" />
        <ellipse cx="270" cy="112" rx="145" ry="52" fill="#FFD1E3" stroke="#3D2314" strokeWidth="2.4" />
        {/* 진저브레드 과자집 */}
        <g stroke="#3D2314" strokeWidth="2.2">
          <rect x="150" y="54" width="60" height="36" rx="6" fill="#D6945A" />
          <polygon points="180,30 142,56 218,56" fill="#FF8FAB" />
          <rect x="172" y="68" width="16" height="22" rx="8" fill="#6F4229" />
          {/* 롤리팝 나무 */}
          <rect x="52" y="56" width="6" height="34" rx="2" fill="#FFFDF7" />
          <circle cx="55" cy="46" r="16" fill="#6EE7B7" />
          <circle cx="55" cy="46" r="9" fill="none" stroke="#FFFDF7" strokeWidth="3" />
          <rect x="302" y="54" width="6" height="36" rx="2" fill="#FFFDF7" />
          <circle cx="305" cy="44" r="16" fill="#FF8FAB" />
          <circle cx="305" cy="44" r="9" fill="none" stroke="#FFFDF7" strokeWidth="3" />
        </g>
        {/* 웨이퍼 길 */}
        <path d="M168 118 Q182 96 180 88" stroke="#E8B87D" strokeWidth="24" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  if (themeId === 'volcano_canyon') {
    return (
      <svg viewBox="0 0 360 118" className="w-full h-full object-cover" aria-hidden="true">
        <defs>
          <linearGradient id="vSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FDBA8C" />
            <stop offset="100%" stopColor="#FFE9C7" />
          </linearGradient>
        </defs>
        <rect width="360" height="118" fill="url(#vSky)" />
        {/* 둥글고 귀여운 화산 봉우리 */}
        <g stroke="#3D2314" strokeWidth="2.4">
          <path d="M98 92 Q145 20 180 28 Q215 20 262 92 Z" fill="#9E5E4F" />
          <ellipse cx="180" cy="30" rx="22" ry="8" fill="#FFB347" />
          <path d="M168 34 Q178 58 170 86" stroke="#FFD447" strokeWidth="8" fill="none" strokeLinecap="round" />
        </g>
        {/* 협곡 지반 & 돌다리 */}
        <rect x="0" y="84" width="360" height="34" fill="#DFAD91" stroke="#3D2314" strokeWidth="2.4" />
        <ellipse cx="82" cy="102" rx="34" ry="11" fill="#FFB347" stroke="#B85D3B" strokeWidth="2" />
        <ellipse cx="82" cy="101" rx="20" ry="6" fill="#FFE066" />
        {/* 황금 & 붉은 수정 */}
        <g stroke="#3D2314" strokeWidth="2">
          <polygon points="282,58 292,76 286,90 276,90 270,76" fill="#FFD447" />
          <polygon points="300,66 308,80 303,92 295,92 291,80" fill="#FF7B54" />
          <polygon points="40,64 49,80 44,92 35,92 30,80" fill="#FF7B54" />
        </g>
      </svg>
    );
  }

  // space_station
  return (
    <svg viewBox="0 0 360 118" className="w-full h-full object-cover" aria-hidden="true">
      <defs>
        <linearGradient id="sSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#231E54" />
          <stop offset="100%" stopColor="#463E91" />
        </linearGradient>
      </defs>
      <rect width="360" height="118" fill="url(#sSky)" />
      {/* 반짝 별과 별자리 */}
      <g stroke="#C4B5FD" strokeWidth="1.2" opacity="0.6">
        <line x1="42" y1="22" x2="66" y2="34" />
        <line x1="66" y1="34" x2="90" y2="20" />
      </g>
      <g fill="#FFF3B0">
        <circle cx="42" cy="22" r="2.6" />
        <circle cx="66" cy="34" r="2.6" />
        <circle cx="90" cy="20" r="2.6" />
        <circle cx="210" cy="18" r="2.2" />
        <circle cx="322" cy="26" r="2.6" />
      </g>
      {/* 파스텔 토성 행성 */}
      <circle cx="272" cy="38" r="18" fill="#FFB3C6" stroke="#3D2314" strokeWidth="2.2" />
      <ellipse cx="272" cy="38" rx="32" ry="8" fill="none" stroke="#FFE066" strokeWidth="3.5" transform="rotate(-14 272 38)" />
      {/* 미니 UFO */}
      <g stroke="#3D2314" strokeWidth="2">
        <ellipse cx="118" cy="44" rx="11" ry="8" fill="#A5F3FC" />
        <ellipse cx="118" cy="48" rx="20" ry="7" fill="#FFE066" />
      </g>
      {/* 우주 정거장 데크 바닥 */}
      <rect x="0" y="84" width="360" height="34" fill="#524B96" stroke="#3D2314" strokeWidth="2.4" />
      <line x1="0" y1="98" x2="360" y2="98" stroke="#A5F3FC" strokeWidth="2" strokeDasharray="10 10" opacity="0.65" />
    </svg>
  );
}

/** 모험 로비 전용 현재 월드 테마 일러스트 미리보기 카드 */
export function AdventureThemePreview({
  currentStage,
  highestStageCleared,
  adventurePet,
}: AdventureThemePreviewProps) {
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
    <div
      className="cartoon-card overflow-hidden"
      style={{ backgroundColor: meta.frameBg }}
    >
      {/* 1. 테마 일러스트 배너 (외부 PNG 등록 시 자동 교체, 미준비 시 동화 SVG 씬 표시) */}
      <div
        className="relative h-28 sm:h-32 w-full border-b-[3px] border-[#3D2314] overflow-hidden"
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

        {/* 상단 좌측: STAGE & 지역 테마 배지 */}
        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          <span
            className="cartoon-badge px-2.5 py-0.5 text-[11px] font-extrabold text-[#3D2314] font-num"
            style={{ backgroundColor: stageTheme.badgeBg }}
          >
            STAGE {currentStage}
          </span>
          <span className="cartoon-badge bg-[#FFFDF7]/95 px-2 py-0.5 text-[10px] font-extrabold text-[#3D2314]">
            {stageTheme.name} ({stepInWorld}/2)
          </span>
        </div>

        {/* 상단 우측: 최고 기록 */}
        {highestStageCleared > 0 && (
          <div className="absolute top-2 right-2 cartoon-badge bg-[#FFF3B0]/95 px-2 py-0.5 text-[10px] font-extrabold text-[#92400E] font-num">
            최고 STAGE {highestStageCleared}
          </div>
        )}

        {/* 하단 좌우: 출전 펫 vs 지역 보스 미니 구도 */}
        <div className="absolute bottom-1.5 inset-x-2.5 flex items-end justify-between pointer-events-none">
          <div className="flex items-center gap-1.5 bg-[#FFFDF7]/92 border-2 border-[#3D2314] rounded-xl px-1.5 py-1 shadow-[0_2px_0_#3D2314]">
            <div className="w-8 h-8 shrink-0">
              <PetIllustration
                speciesId={adventurePet.speciesId}
                stage={adventurePet.stage}
                showShadow={false}
              />
            </div>
            <div className="text-left pr-1">
              <div className="text-[9px] font-bold text-[#7D5A44] leading-none">출전 펫</div>
              <div className="text-[11px] font-extrabold text-[#3D2314] leading-tight">
                {adventurePet.nickname}
              </div>
            </div>
          </div>

          <span className="cartoon-badge bg-[#FFE066] px-1.5 py-0.5 text-[10px] font-extrabold text-[#3D2314] mb-1">
            <Swords className="w-3 h-3 inline -mt-0.5 mr-0.5" />
            VS
          </span>

          <div className="flex items-center gap-1.5 bg-[#FFFDF7]/92 border-2 border-[#3D2314] rounded-xl px-1.5 py-1 shadow-[0_2px_0_#3D2314]">
            <div className="text-right pl-1 max-w-[96px]">
              <div className="text-[9px] font-bold text-[#BE123C] leading-none">BOSS</div>
              <div className="text-[10.5px] font-extrabold text-[#3D2314] leading-tight truncate">
                {stageCfg.boss.name}
              </div>
            </div>
            <div className="w-8 h-8 shrink-0">
              <img
                src={stageCfg.boss.imageUrl}
                alt={stageCfg.boss.name}
                className="w-full h-full object-contain"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. 하단 상세 정보: 지역 소개 + 보스 패턴 + 획득 장비 + 5대 월드 로드맵 */}
      <div className="p-3 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="font-display text-sm font-extrabold text-[#3D2314] truncate">
              {stageCfg.areaName}
            </div>
            <p className="text-[11px] font-bold text-[#7D5A44] mt-0.5">
              {meta.subtitle}
            </p>
          </div>
          <span
            className="shrink-0 rounded-xl px-2 py-1 text-[10px] font-extrabold border-2"
            style={{
              backgroundColor: meta.accentBg,
              color: meta.accentText,
              borderColor: meta.chipBorder,
            }}
          >
            <Sparkles className="w-3 h-3 inline -mt-0.5 mr-0.5" />
            {meta.lootHint}
          </span>
        </div>

        {/* 보스 패턴 & 필드 안내 */}
        <div className="cartoon-card-sm bg-[#FFFDF7] px-2.5 py-2 flex items-center gap-2.5">
          <div className="w-12 h-12 rounded-xl bg-[#FFF8E7] border-2 border-[#3D2314] p-1 shrink-0">
            <img
              src={stageCfg.boss.imageUrl}
              alt={stageCfg.boss.name}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="text-[11px] font-extrabold text-[#BE123C] truncate">
              BOSS · {stageCfg.boss.name}
            </div>
            <p className="text-[10.5px] font-bold text-[#6B4630] leading-snug">
              1페이즈: {stageCfg.boss.phase1Desc}
            </p>
            <p className="text-[10px] font-bold text-[#8B6B53]">
              대형 필드 4방 · 적 {stageCfg.baseEnemyCount}마리+ · 방 클리어 보물상자
            </p>
          </div>
        </div>

        {/* 5대 모험 월드 진행도 & 다음 지역 기대감 안내 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] font-extrabold text-[#6B4630]">
            <span className="flex items-center gap-1">
              <Compass className="w-3.5 h-3.5 text-[#D97706]" />
              5대 모험 월드 여정
            </span>
            <span className="text-[#92400E]">
              다음 지역 [{nextWorldName}]까지 {stagesUntilNextWorld}스테이지!
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {WORLD_ORDER.map((wId, idx) => {
              const wTheme = STAGE_THEMES[wId];
              const isCurrent = idx === worldIdx;
              const isPassed = idx < worldIdx;
              return (
                <div
                  key={wId}
                  className={`rounded-lg px-1 py-1 text-center text-[9.5px] font-extrabold border-[1.5px] truncate transition-all ${
                    isCurrent
                      ? 'border-[#3D2314] text-[#3D2314] shadow-[0_2px_0_#3D2314] -translate-y-0.5'
                      : isPassed
                        ? 'border-[#3D2314]/35 bg-[#FFF8E7] text-[#6B4630]'
                        : 'border-[#3D2314]/20 bg-[#F5EFE2] text-[#9A8574]'
                  }`}
                  style={isCurrent ? { backgroundColor: wTheme.badgeBg } : undefined}
                >
                  {wTheme.name.replace(' ', '')}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
