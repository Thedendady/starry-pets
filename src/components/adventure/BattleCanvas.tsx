import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Heart,
  LogOut,
  Pause,
  Play,
  Shield,
  Skull,
  Sparkles,
  Trophy,
  Wind,
  Zap,
} from 'lucide-react';
import {
  RARITY_META,
  getGearIconUrl,
  getRarityVisualClasses,
} from '../../data/gears';
import { getPetSpeciesById } from '../../data/pets';
import { getStageConfig } from '../../data/stages';
import type { StageThemeId } from '../../types/game';

const THEME_WRAPPER_BG: Record<StageThemeId, string> = {
  meadow: '#2D5A2D',
  toy_castle: '#4B89C8',
  candy_forest: '#9358B0',
  volcano_canyon: '#69342C',
  space_station: '#1F1B4A',
};
import { AdventureEngine } from '../../engine/AdventureEngine';
import type {
  BattleEndResult,
  BattleHudSnapshot,
  SynergyCardOffer,
} from '../../engine/types';
import { useGameStore } from '../../store/useGameStore';
import type { StageLevel, TrophyTier } from '../../types/game';
import { playClickSound } from '../../utils/sound';
import { SynergyModal } from './SynergyModal';

interface BattleCanvasProps {
  stageLevel: StageLevel;
  onExit: () => void;
}

interface VictorySummary {
  clearCount: number;
  trophyTier: TrophyTier;
  isNewFigure: boolean;
  isTrophyUpgraded: boolean;
  nextStage: number;
}

const TROPHY_LABEL: Record<TrophyTier, string> = {
  none: '없음',
  bronze: '동 트로피',
  silver: '은 트로피',
  gold: '금 트로피',
};

const TROPHY_IMG: Record<TrophyTier, string | null> = {
  none: null,
  bronze: '/assets/items/trophy_bronze.webp',
  silver: '/assets/items/trophy_silver.webp',
  gold: '/assets/items/trophy_gold.webp',
};

/** 반응형 2D Canvas 탑뷰 전투 래퍼 + 상단 HUD + 대시/스킬 버튼 + 결과 화면 */
export function BattleCanvas({ stageLevel, onExit }: BattleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<AdventureEngine | null>(null);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);

  const adventurePet = useGameStore((s) => s.getAdventurePet());
  const isAdult = adventurePet.stage === 'adult';
  const statUpgrades = useGameStore((s) => s.statUpgrades);
  const petSkillLevel = useGameStore((s) => s.getPetSkillLevel(adventurePet.id));
  const equipmentInventory = useGameStore((s) => s.equipmentInventory);
  const equippedGear = useGameStore((s) => s.equippedGear);
  const completeAdventureVictory = useGameStore((s) => s.completeAdventureVictory);
  const completeAdventureDefeat = useGameStore((s) => s.completeAdventureDefeat);
  const setBattleInProgress = useGameStore((s) => s.setBattleInProgress);

  // 전투 진행 중에는 PWA 자동 새로고침 보류
  useEffect(() => {
    setBattleInProgress(true);
    return () => {
      setBattleInProgress(false);
    };
  }, [setBattleInProgress]);

  const speciesMeta = getPetSpeciesById(adventurePet.speciesId);
  const stageCfg = getStageConfig(stageLevel);

  const [hud, setHud] = useState<BattleHudSnapshot>({
    hp: 100,
    maxHp: 100,
    shieldCharges: 0,
    roomIndex: 1,
    totalRooms: 4,
    skillCharge: 0,
    dashCooldownRatio: 0,
    bossName: null,
    bossHp: 0,
    bossMaxHp: 0,
    bossPhase2: false,
    doorOpen: false,
    enemiesLeft: 0,
    activeSynergies: [],
    lootCount: 0,
    bannerText: null,
  });
  const [synergyChoices, setSynergyChoices] = useState<SynergyCardOffer[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [battleResult, setBattleResult] = useState<BattleEndResult | null>(null);
  const [victoryMeta, setVictoryMeta] = useState<VictorySummary | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const hat =
      equipmentInventory.find((g) => g.id === equippedGear.hat) ?? null;
    const cape =
      equipmentInventory.find((g) => g.id === equippedGear.cape) ?? null;
    const charm =
      equipmentInventory.find((g) => g.id === equippedGear.charm) ?? null;

    const engine = new AdventureEngine(canvas, {
      stageLevel,
      speciesId: adventurePet.speciesId,
      petStage: adventurePet.stage,
      petLevel: adventurePet.level ?? 1,
      petNickname: adventurePet.nickname,
      isAdult,
      statUpgrades,
      petSkillLevel,
      equippedHat: hat,
      equippedCape: cape,
      equippedCharm: charm,
      onHudUpdate: (nextHud) => setHud(nextHud),
      onRequestSynergy: (choices) => setSynergyChoices(choices),
      onBattleEnd: (res) => {
        setBattleResult(res);
        if (res.victory) {
          const summary = completeAdventureVictory(res.stageLevel, res.droppedGears);
          setVictoryMeta(summary);
        } else {
          completeAdventureDefeat(res.droppedGears);
        }
      },
    });

    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageLevel]);

  const handleSelectSynergy = (card: SynergyCardOffer) => {
    setSynergyChoices([]);
    engineRef.current?.applySynergy(card);
  };

  const togglePause = () => {
    playClickSound();
    const next = !isPaused;
    setIsPaused(next);
    engineRef.current?.setPaused(next);
  };

  const hpPercent = Math.max(0, Math.min(100, Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100)));
  const bossPercent =
    hud.bossMaxHp > 0
      ? Math.max(0, Math.min(100, Math.round((hud.bossHp / hud.bossMaxHp) * 100)))
      : 0;
  const skillReady = hud.skillCharge >= 100;
  const dashReady = hud.dashCooldownRatio <= 0.01;

  return (
    <div
      className="relative w-full h-full flex flex-col select-none overflow-hidden"
      style={{ backgroundColor: THEME_WRAPPER_BG[stageCfg.theme] }}
    >
      {/* 상단 전투 HUD */}
      <div className="shrink-0 bg-gradient-to-b from-[#FFFDF7] to-[#FFF6E0] border-b-[3px] border-[#3D2314] px-2.5 py-2 space-y-1.5 z-20">
        <div className="flex items-center justify-between gap-2">
          {/* 체력 바 + 보호막 */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-[#3D2314]">
              <span className="flex items-center gap-1 font-num">
                <Heart className="w-3.5 h-3.5 fill-[#FF6B9D] text-[#3D2314]" />
                {hud.hp} / {hud.maxHp}
                {hud.shieldCharges > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#0284C7] ml-1">
                    <Shield className="w-3.5 h-3.5 fill-[#4CC9F0] text-[#3D2314]" />
                    {hud.shieldCharges}
                  </span>
                )}
              </span>
              <span className="text-[#6B4630] font-num">
                STAGE {stageLevel} · 방 {hud.roomIndex}/{hud.totalRooms} · 적 {hud.enemiesLeft}
              </span>
            </div>
            <div className="mt-1 h-2.5 w-full bg-[#EFE3CC] border-2 border-[#3D2314] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#FF6B9D] to-[#FB7185] transition-all duration-150 rounded-full"
                style={{ width: `${hpPercent}%` }}
              />
            </div>
          </div>

          {/* 일시정지 버튼 */}
          <button
            type="button"
            onClick={togglePause}
            aria-label="일시정지"
            className="cartoon-btn w-9 h-9 flex items-center justify-center bg-[#FFD84D] text-[#3D2314] shrink-0"
          >
            {isPaused ? <Play className="w-4 h-4 stroke-[2.8]" /> : <Pause className="w-4 h-4 stroke-[2.8]" />}
          </button>
        </div>

        {/* 보스 체력 바 */}
        {hud.bossName && (
          <div className="space-y-0.5">
            <div className="flex items-center justify-between text-[11px] font-extrabold">
              <span className="text-[#BE123C] flex items-center gap-1 font-display">
                <Skull className="w-3.5 h-3.5" />
                {hud.bossName}
                {hud.bossPhase === 3 ? (
                  <span className="bg-[#7C3AED] text-[#FEF08A] px-1.5 py-0.2 rounded-full text-[9px] animate-pulse">
                    ⚡ 3페이즈 광폭화!
                  </span>
                ) : hud.bossPhase2 ? (
                  <span className="bg-[#EF4444] text-white px-1.5 py-0.2 rounded-full text-[9px]">
                    🔥 2페이즈 분노!
                  </span>
                ) : null}
              </span>
              <span className="text-[#7D5A44] tabular-nums font-num">
                {hud.bossHp} / {hud.bossMaxHp}
              </span>
            </div>
            <div className="h-2.5 w-full bg-[#FFE4E6] border-2 border-[#3D2314] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-100 rounded-full ${
                  hud.bossPhase === 3
                    ? 'bg-gradient-to-r from-[#7C3AED] via-[#EF4444] to-[#FACC15]'
                    : hud.bossPhase2
                      ? 'bg-[#EF4444]'
                      : 'bg-gradient-to-r from-[#A78BFA] to-[#F472B6]'
                }`}
                style={{ width: `${bossPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* 중앙 2D Canvas 영역 */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center p-1.5">
        <canvas
          ref={canvasRef}
          width={400}
          height={520}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragOriginRef.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            if (!dragOriginRef.current) return;
            const dx = e.clientX - dragOriginRef.current.x;
            const dy = e.clientY - dragOriginRef.current.y;
            const maxR = 44;
            const dist = Math.hypot(dx, dy);
            if (dist < 4) {
              engineRef.current?.setJoystick(0, 0);
            } else {
              const clamped = Math.min(maxR, dist) / maxR;
              engineRef.current?.setJoystick((dx / dist) * clamped, (dy / dist) * clamped);
            }
          }}
          onPointerUp={() => {
            dragOriginRef.current = null;
            engineRef.current?.setJoystick(0, 0);
          }}
          onPointerCancel={() => {
            dragOriginRef.current = null;
            engineRef.current?.setJoystick(0, 0);
          }}
          className="h-full max-w-full aspect-[400/520] rounded-2xl border-[3px] border-[#3D2314] shadow-[0_6px_20px_rgba(30,20,10,0.4)] touch-none"
          style={{ backgroundColor: THEME_WRAPPER_BG[stageCfg.theme] }}
        />

        {/* 상단 알림 배너 (보스 등장 시 경고 리본 스타일 강조) */}
        {hud.bannerText && !battleResult && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none animate-pop-in">
            <div
              className={`cartoon-badge px-3.5 py-1 text-xs font-extrabold whitespace-nowrap font-display ${
                hud.bannerText.includes('BOSS')
                  ? 'bg-gradient-to-r from-[#FB7185] via-[#EF4444] to-[#F59E0B] text-white shadow-[0_3px_0_#3D2314]'
                  : 'bg-[#FFF3B0] text-[#3D2314]'
              }`}
            >
              {hud.bannerText}
            </div>
          </div>
        )}

        {/* 우측 하단 대형 대시 & 수동 스킬 버튼 */}
        {!battleResult && (
          <div className="absolute bottom-4 right-4 z-20 flex flex-col items-end gap-2.5">
            {/* 수동 스킬 버튼 (100% 충전 시 활성) */}
            <button
              type="button"
              onClick={() => engineRef.current?.triggerSkill()}
              disabled={!skillReady}
              className={`cartoon-btn w-16 h-16 rounded-full flex flex-col items-center justify-center text-center relative overflow-hidden ${
                skillReady
                  ? 'bg-gradient-to-b from-[#FFE375] to-[#FFC43D] text-[#3D2314] animate-bounce'
                  : 'bg-[#FFFDF7]/92 text-[#7D5A44]'
              }`}
            >
              <div
                className="absolute bottom-0 inset-x-0 bg-[#FFD84D]/45 pointer-events-none"
                style={{ height: `${hud.skillCharge}%` }}
              />
              <Zap className="w-5 h-5 stroke-[2.6] relative z-10" />
              <span className="text-[10px] font-extrabold relative z-10 leading-none mt-0.5 font-display">
                {skillReady ? speciesMeta.skillName : `${hud.skillCharge}%`}
              </span>
            </button>

            {/* 대시(무적 구르기) 버튼 */}
            <button
              type="button"
              onClick={() => engineRef.current?.triggerDash()}
              disabled={!dashReady}
              className={`cartoon-btn w-14 h-14 rounded-full flex flex-col items-center justify-center ${
                dashReady
                  ? 'bg-gradient-to-b from-[#72DCFF] to-[#38BDF8] text-[#3D2314]'
                  : 'bg-[#EFE3CC]/90 text-[#8A7060]'
              }`}
            >
              <Wind className="w-5 h-5 stroke-[2.6]" />
              <span className="text-[10px] font-extrabold leading-none mt-0.5 font-display">
                대시
              </span>
            </button>
          </div>
        )}

        {/* 조작 힌트 (좌측 하단) */}
        {!battleResult && (
          <div className="absolute bottom-3 left-3 z-10 pointer-events-none bg-[#3D2314]/78 text-[#FFFDF7] border border-white/20 rounded-full px-2.5 py-1 text-[10px] font-bold">
            드래그/WASD 이동 · Space 대시 · E 스킬
          </div>
        )}
      </div>

      {/* 시너지 카드 3택 1 모달 */}
      <SynergyModal choices={synergyChoices} onSelect={handleSelectSynergy} />

      {/* 일시정지 오버레이 */}
      {isPaused && !battleResult && synergyChoices.length === 0 && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#3D2314]/65 backdrop-blur-[2px] p-4">
          <div className="cartoon-card w-full max-w-xs bg-[#FFFDF7] p-5 text-center space-y-3 animate-pop-in">
            <h3 className="text-lg font-extrabold text-[#3D2314] font-display">잠시 멈춤</h3>
            <p className="text-xs font-bold text-[#7D5A44]">
              {stageCfg.title} · 방 {hud.roomIndex}/4
            </p>
            <button
              type="button"
              onClick={togglePause}
              className="cartoon-btn w-full bg-[#52E082] text-[#3D2314] py-2.5 text-sm font-extrabold"
            >
              계속 모험하기
            </button>
            <button
              type="button"
              onClick={() => {
                playClickSound();
                onExit();
              }}
              className="cartoon-btn w-full bg-[#FFE4EC] text-[#BE123C] py-2.5 text-xs font-extrabold flex items-center justify-center gap-1"
            >
              <LogOut className="w-4 h-4" />
              로비로 돌아가기
            </button>
          </div>
        </div>
      )}

      {/* 승리 / 패배 결과 화면 */}
      {battleResult && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#3D2314]/75 backdrop-blur-[2px] p-4">
          <div className="cartoon-card w-full max-w-sm bg-[#FFFDF7] overflow-hidden text-center animate-pop-in">
            <div
              className={`relative border-b-[3px] border-[#3D2314] px-4 py-3.5 overflow-hidden ${
                battleResult.victory
                  ? 'bg-gradient-to-r from-[#FFE375] via-[#FFD447] to-[#FFC43D]'
                  : 'bg-gradient-to-r from-[#FECDD3] to-[#FDA4AF]'
              }`}
            >
              {battleResult.victory && (
                <>
                  <span className="pointer-events-none absolute top-2 left-4 text-sm animate-star-twinkle">
                    ✨
                  </span>
                  <span
                    className="pointer-events-none absolute bottom-1.5 right-4 text-sm animate-star-twinkle"
                    style={{ animationDelay: '0.6s' }}
                  >
                    🌟
                  </span>
                </>
              )}
              <h2 className="text-xl font-extrabold text-[#3D2314] font-display flex items-center justify-center gap-1.5">
                {battleResult.victory ? (
                  <>
                    <Trophy className="w-6 h-6 stroke-[2.5]" />
                    보스 격파! 모험 승리!
                  </>
                ) : (
                  <>
                    <Sparkles className="w-6 h-6 stroke-[2.5]" />
                    아쉬워요! 다음엔 이길 수 있어요!
                  </>
                )}
              </h2>
              <p className="text-xs font-bold text-[#6B4630] mt-0.5">
                {stageCfg.title}
              </p>
            </div>

            <div className="p-4 space-y-3">
              {/* 승리 명예 보상 (별 대신 피규어 & 트로피!) */}
              {battleResult.victory && victoryMeta && (
                <div className="cartoon-card-sm bg-[#FFF8E7] p-3 space-y-2">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold text-[#3D2314]">
                    <Award className="w-4 h-4 text-[#FF944D] stroke-[2.5]" />
                    <span>명예 진열장 보상 획득!</span>
                  </div>
                  <div className="flex items-center justify-center gap-3">
                    {stageCfg.boss.imageUrl && (
                      <div className="w-20 h-20 rounded-2xl bg-[#FFFDF7] border-[2.5px] border-[#3D2314] p-1.5 shadow-[0_3px_0_#3D2314]">
                        <img
                          src={stageCfg.boss.imageUrl}
                          alt={stageCfg.boss.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                    {TROPHY_IMG[victoryMeta.trophyTier] && (
                      <div className="w-20 h-20 rounded-2xl bg-[#FFF3B0] border-[2.5px] border-[#3D2314] p-1.5 shadow-[0_3px_0_#3D2314]">
                        <img
                          src={TROPHY_IMG[victoryMeta.trophyTier]!}
                          alt={TROPHY_LABEL[victoryMeta.trophyTier]}
                          className="w-full h-full object-contain animate-star-twinkle"
                        />
                      </div>
                    )}
                  </div>
                  <div className="text-xs font-bold text-[#6B4630]">
                    보스 피규어:{' '}
                    <span className="font-extrabold text-[#3D2314]">{stageCfg.boss.name}</span>{' '}
                    {victoryMeta.isNewFigure && (
                      <span className="text-[#16A34A] font-extrabold">(NEW!)</span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-[#6B4630]">
                    누적 클리어 {victoryMeta.clearCount}회 ·{' '}
                    <span className="font-extrabold text-[#D97706]">
                      {TROPHY_LABEL[victoryMeta.trophyTier]}
                    </span>
                    {victoryMeta.isTrophyUpgraded && ' 승급!'}
                  </div>
                  <div className="cartoon-badge inline-block bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-extrabold text-[#15803D]">
                    🎉 STAGE {victoryMeta.nextStage} 열림!
                  </div>
                </div>
              )}

              {/* 획득한 전투 장비 목록 */}
              <div className="space-y-1.5">
                <div className="text-xs font-extrabold text-[#5C4F73]">
                  획득한 전투 장비 ({battleResult.droppedGears.length}개)
                </div>
                {battleResult.droppedGears.length === 0 ? (
                  <p className="text-xs font-bold text-[#8E83A3]">
                    이번 모험에서는 장비를 얻지 못했어요.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {battleResult.droppedGears.map((gear) => {
                      const rm = RARITY_META[gear.rarity] ?? RARITY_META.common;
                      const vis = getRarityVisualClasses(gear.rarity);
                      return (
                        <div
                          key={gear.id}
                          className={`rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2 text-left border-2 ${vis.cardClass}`}
                          style={{ borderColor: rm.border }}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-lg border p-1 flex items-center justify-center shrink-0 ${vis.iconFrameClass}`}
                            >
                              <img
                                src={getGearIconUrl(gear)}
                                alt={gear.name}
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <div className="min-w-0">
                              <span
                                className="text-[10px] font-extrabold mr-1"
                                style={{ color: rm.text }}
                              >
                                [{rm.label}]
                              </span>
                              <span className="text-xs font-extrabold text-[#2B2338] truncate">
                                {gear.name}
                              </span>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-[#5C4F73] shrink-0">
                            공+{gear.attackBonus} 체+{gear.hpBonus}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  onExit();
                }}
                className="cartoon-btn w-full bg-[#4ADE80] text-[#2B2338] py-3 text-sm font-extrabold"
              >
                모험 로비로 돌아가기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
