import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crown,
  Flame,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { getPetCombatAbilityTag } from '../../data/pets';
import {
  TOWER_ACT_META,
  TOWER_DAILY_FREE_ATTEMPTS,
  TOWER_MAX_FLOOR,
  getUnlockedTowerCheckpoints,
} from '../../data/tower';
import {
  TOWER_BOSSES,
  getTowerBossImageUrl,
  type TowerBossMeta,
} from '../../data/towerBosses';
import { useGameStore } from '../../store/useGameStore';
import { playClickSound } from '../../utils/sound';

interface TowerLobbyProps {
  onStartTower: (startFloor: number) => void;
  isEggLocked: boolean;
}

/** 별빛 도전의 탑 (100층 무한 모드) 전용 로비: 2버튼 단순 시작(처음부터 / 이어서) */
export function TowerLobby({ onStartTower, isEggLocked }: TowerLobbyProps) {
  const [showBossCodex, setShowBossCodex] = useState(false);

  const towerHighestFloor = useGameStore((s) => s.towerHighestFloor);
  const towerTotalRuns = useGameStore((s) => s.towerTotalRuns);
  const towerDefeatedBossIds = useGameStore((s) => s.towerDefeatedBossIds);
  const remainingAttempts = useGameStore((s) => s.getTowerRemainingAttempts());
  const dailyAdventureLimit = useGameStore((s) => s.parentSettings.dailyAdventureLimit);
  const todayRecord = useGameStore((s) => s.getTodayRecord());
  const adventurePet = useGameStore((s) => s.getAdventurePet());
  const adventurePetTag = getPetCombatAbilityTag(
    adventurePet.stage,
    adventurePet.level ?? 1,
  );

  // 해금된 최고 체크포인트 계산 (5층 보스 미돌파 시 1층뿐이므로 '이어서 도전' 비활성화)
  const unlockedCheckpoints = getUnlockedTowerCheckpoints(towerHighestFloor);
  const highestCheckpoint =
    unlockedCheckpoints[unlockedCheckpoints.length - 1] ?? 1;
  const hasContinueCheckpoint = highestCheckpoint > 1;

  const parentLimitReached =
    dailyAdventureLimit !== null &&
    todayRecord.adventuresPlayed + (TOWER_DAILY_FREE_ATTEMPTS - remainingAttempts) >=
      dailyAdventureLimit;
  const canStart = !isEggLocked && remainingAttempts > 0 && !parentLimitReached;
  const canContinue = canStart && hasContinueCheckpoint;

  const progressPct = Math.min(
    100,
    Math.round((towerHighestFloor / TOWER_MAX_FLOOR) * 100),
  );

  const bossesByAct: Record<1 | 2 | 3 | 4, TowerBossMeta[]> = {
    1: TOWER_BOSSES.filter((b) => b.act === 1),
    2: TOWER_BOSSES.filter((b) => b.act === 2),
    3: TOWER_BOSSES.filter((b) => b.act === 3),
    4: TOWER_BOSSES.filter((b) => b.act === 4),
  };

  const blockedReason = isEggLocked
    ? '부화한 펫을 선택해 주세요'
    : parentLimitReached
      ? '오늘 설정된 모험 횟수를 모두 사용했어요'
      : remainingAttempts <= 0
        ? '오늘 무료 도전 3회를 모두 사용했어요'
        : null;

  return (
    <div className="space-y-2">
      {/* 탑 히어로 요약 카드 */}
      <div className="cartoon-card bg-gradient-to-br from-[#2B1F4E] via-[#3B2B6E] to-[#1E1638] text-white px-3 py-2.5 space-y-2 relative overflow-hidden">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#FACC15]/20 border border-[#FACC15]/60 text-[#FEF08A] text-[9.5px] font-extrabold">
                <Sparkles className="w-2.5 h-2.5" />
                별빛 도전의 탑 · 100층 무한 도전
              </span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[#FFFDF7] text-[9px] font-extrabold">
                {adventurePet.nickname} · {adventurePetTag}
              </span>
            </div>
            <h3 className="font-display text-base font-extrabold mt-1 leading-tight">
              최고 도달 {towerHighestFloor} / {TOWER_MAX_FLOOR}층{' '}
              <span className="text-[10px] font-bold text-[#DDD6FE]">
                · 하루 3회 무료 · 0★
              </span>
            </h3>
          </div>

          <div className="text-right shrink-0">
            <div className="cartoon-badge bg-[#FEF08A] text-[#2B180E] px-2 py-0.5 text-[10px] font-extrabold font-num">
              오늘 {remainingAttempts} / {TOWER_DAILY_FREE_ATTEMPTS}회
            </div>
          </div>
        </div>

        {/* 100층 진행률 바 + 4막 컴팩트 스트립 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[9.5px] font-extrabold text-[#EDE9FE]">
            <span>진행률 {progressPct}%</span>
            <span>
              보스 도감 {towerDefeatedBossIds.length}/20 · 누적 {towerTotalRuns}회
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#150E2A] border border-white/25 overflow-hidden">
            <div
              className="game-progress-fill bg-gradient-to-r from-[#38BDF8] via-[#A78BFA] to-[#FACC15]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="grid grid-cols-4 gap-1">
            {([1, 2, 3, 4] as const).map((act) => {
              const actStart = (act - 1) * 25 + 1;
              const actEnd = act * 25;
              const reached = towerHighestFloor >= actStart - 1 || act === 1;
              return (
                <div
                  key={act}
                  className={`rounded-lg px-1 py-0.5 text-center border leading-tight ${
                    reached
                      ? 'bg-white/12 border-white/30 text-white'
                      : 'bg-black/25 border-white/10 text-white/45'
                  }`}
                >
                  <span className="text-[8.5px] font-extrabold">
                    {act}막 ({actStart}~{actEnd})
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 간결한 보상 안내 (장비 등급 확률표 제거) */}
        <div className="rounded-xl bg-white/10 border border-white/20 px-2.5 py-1.5 text-[10px] font-bold text-[#EDE9FE] flex items-center gap-1.5">
          <Flame className="w-3.5 h-3.5 text-[#FDE047] shrink-0" />
          <span>보스 돌파 시 특별 장비 1개 획득 · 강화 카드 5회 · 매일 00:00(KST) 초기화</span>
        </div>
      </div>

      {/* 보스 20종 도감 (접기/펼치기) */}
      <div className="cartoon-card overflow-hidden">
        <button
          type="button"
          onClick={() => {
            playClickSound();
            setShowBossCodex((prev) => !prev);
          }}
          className="w-full px-3 py-2 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="text-xs font-extrabold text-[#3D2314] flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-[#D97706]" />
            도전의 탑 보스 도감 ({towerDefeatedBossIds.length} / 20)
          </span>
          {showBossCodex ? (
            <ChevronUp className="w-4 h-4 text-[#7D5A44]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#7D5A44]" />
          )}
        </button>

        {showBossCodex && (
          <div className="px-3 pb-3 space-y-2.5 border-t-2 border-[#EFE3CC] pt-2.5">
            {([1, 2, 3, 4] as const).map((act) => (
              <div key={act} className="space-y-1.5">
                <div className="text-[10.5px] font-extrabold text-[#6B4630]">
                  {TOWER_ACT_META[act].name}
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {bossesByAct[act].map((boss) => {
                    const defeated = towerDefeatedBossIds.includes(boss.id);
                    return (
                      <div
                        key={boss.id}
                        className={`rounded-xl border-2 p-1.5 text-center flex flex-col items-center gap-0.5 ${
                          defeated
                            ? 'bg-[#FFF8E7] border-[#3D2314]'
                            : 'bg-[#F3EFE6] border-[#D6CBB8] opacity-75'
                        }`}
                      >
                        <div
                          className="w-11 h-11 rounded-lg border flex items-center justify-center p-0.5 relative"
                          style={{
                            borderColor: defeated
                              ? boss.customAssetReady
                                ? '#3D2314'
                                : boss.fallbackTint
                              : '#C4B7A3',
                            backgroundColor: defeated
                              ? boss.customAssetReady
                                ? '#FFFDF7'
                                : `${boss.fallbackTint}22`
                              : '#E7E0D3',
                          }}
                        >
                          <img
                            src={getTowerBossImageUrl(boss)}
                            alt={boss.name}
                            loading="lazy"
                            className={`w-full h-full object-contain ${
                              defeated ? '' : 'brightness-0 opacity-35'
                            }`}
                          />
                          {defeated && (
                            <Trophy className="w-3 h-3 text-[#D97706] absolute -top-1 -right-1 fill-[#FACC15]" />
                          )}
                        </div>
                        <span className="text-[9px] font-extrabold font-num text-[#6B4630]">
                          {boss.floor}F
                        </span>
                        <span className="text-[8.5px] font-bold text-[#3D2314] leading-tight line-clamp-2">
                          {defeated ? boss.name : '???'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 도전 시작 2버튼 고정 액션 영역 (처음부터 도전 시작 / 이어서 도전 시작) */}
      <div className="sticky bottom-0 z-20 -mx-2.5 px-2.5 pt-2 pb-1 bg-gradient-to-t from-[#FFF6E2] via-[#FFF6E2]/95 to-transparent space-y-1.5">
        {blockedReason && (
          <p className="text-center text-[10.5px] font-extrabold text-[#BE123C]">
            {blockedReason}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          {/* 1) 처음부터 도전 시작 (항상 1층 시작) */}
          <button
            type="button"
            onClick={() => {
              playClickSound();
              onStartTower(1);
            }}
            disabled={!canStart}
            className={`game-btn flex-col py-2.5 px-2 gap-0.5 font-display shadow-[0_5px_12px_rgba(61,35,20,0.18)] ${
              canStart ? 'game-btn-sky' : 'bg-[#E5DFD0] text-[#8E83A3]'
            }`}
          >
            <span className="flex items-center gap-1 text-xs sm:text-sm font-extrabold leading-tight">
              {canStart ? (
                <RotateCcw className="w-4 h-4 stroke-[2.6] shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 stroke-[2.6] shrink-0" />
              )}
              <span>처음부터 도전 시작</span>
            </span>
            <span className="text-[9.5px] font-bold opacity-85 leading-none font-num">
              1층부터 · 무료
            </span>
          </button>

          {/* 2) 이어서 도전 시작 (최고 해금 체크포인트 층 즉시 시작) */}
          <button
            type="button"
            onClick={() => {
              playClickSound();
              onStartTower(highestCheckpoint);
            }}
            disabled={!canContinue}
            className={`game-btn flex-col py-2.5 px-2 gap-0.5 font-display shadow-[0_5px_12px_rgba(61,35,20,0.2)] ${
              canContinue ? 'game-btn-violet' : 'bg-[#E5DFD0] text-[#7D748E]'
            }`}
          >
            <span className="flex items-center gap-1 text-xs sm:text-sm font-extrabold leading-tight">
              {canContinue ? (
                <Play className="w-4 h-4 fill-current stroke-[2.4] shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 stroke-[2.6] shrink-0" />
              )}
              <span>
                {hasContinueCheckpoint
                  ? `이어서 도전 시작 (${highestCheckpoint}층)`
                  : '이어서 도전 시작'}
              </span>
            </span>
            <span className="text-[9.5px] font-bold opacity-90 leading-none">
              {hasContinueCheckpoint
                ? `${highestCheckpoint}층 체크포인트 즉시 출발`
                : '5층 보스 돌파 시 해금'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
