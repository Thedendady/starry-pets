import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Crown,
  Flame,
  Info,
  Lock,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import {
  TOWER_ACT_META,
  TOWER_DAILY_FREE_ATTEMPTS,
  TOWER_MAX_FLOOR,
  getTowerInitialPrepCardPicks,
  getUnlockedTowerCheckpoints,
} from '../../data/tower';
import { getPetCombatAbilityTag } from '../../data/pets';
import {
  TOWER_BOSSES,
  getTowerBossImageUrl,
  type TowerBossMeta,
} from '../../data/towerBosses';
import { useGameStore } from '../../store/useGameStore';
import { playClickSound } from '../../utils/sound';

interface TowerLobbyProps {
  selectedCheckpoint: number;
  onSelectCheckpoint: (floor: number) => void;
  onStartTower: (startFloor: number) => void;
  isEggLocked: boolean;
}

const RARITY_SUMMARY_ROWS = [
  { floors: '5~10층', rates: '일반 48 · 고급 28 · 희귀 16 · 영웅 6 · 전설 2%' },
  { floors: '15~25층', rates: '일반 40 · 고급 28 · 희귀 20 · 영웅 9 · 전설 3%' },
  { floors: '30~45층', rates: '일반 32 · 고급 27 · 희귀 24 · 영웅 12 · 전설 5%' },
  { floors: '50~70층', rates: '일반 23 · 고급 26 · 희귀 27 · 영웅 16 · 전설 8%' },
  { floors: '75~95층', rates: '일반 14 · 고급 23 · 희귀 29 · 영웅 22 · 전설 12%' },
  { floors: '100층 완주', rates: '일반 5 · 고급 19 · 희귀 32 · 영웅 28 · 전설 16%' },
];

/** 별빛 도전의 탑 (100층 무한 모드) 전용 로비 */
export function TowerLobby({
  selectedCheckpoint,
  onSelectCheckpoint,
  onStartTower,
  isEggLocked,
}: TowerLobbyProps) {
  const [showBossCodex, setShowBossCodex] = useState(false);
  const [showDropTable, setShowDropTable] = useState(false);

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

  const unlockedCheckpoints = getUnlockedTowerCheckpoints(towerHighestFloor);
  const safeCheckpoint = unlockedCheckpoints.includes(selectedCheckpoint)
    ? selectedCheckpoint
    : unlockedCheckpoints[unlockedCheckpoints.length - 1] ?? 1;

  const prepCards = getTowerInitialPrepCardPicks(safeCheckpoint);
  const parentLimitReached =
    dailyAdventureLimit !== null &&
    todayRecord.adventuresPlayed + (TOWER_DAILY_FREE_ATTEMPTS - remainingAttempts) >=
      dailyAdventureLimit;
  const canStart = !isEggLocked && remainingAttempts > 0 && !parentLimitReached;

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

  return (
    <div className="space-y-1.5">
      {/* 탑 히어로 요약 카드 (360×800 0px 겹침을 위한 초컴팩트 설계) */}
      <div className="cartoon-card bg-gradient-to-br from-[#2B1F4E] via-[#3B2B6E] to-[#1E1638] text-white px-2.5 py-2 space-y-1.5 relative overflow-hidden">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#FACC15]/20 border border-[#FACC15]/60 text-[#FEF08A] text-[9px] font-extrabold">
                <Sparkles className="w-2.5 h-2.5" />
                100층 무한 도전
              </span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[#FFFDF7] text-[9px] font-extrabold">
                {adventurePet.nickname} · {adventurePetTag}
              </span>
            </div>
            <h3 className="font-display text-sm sm:text-base font-extrabold mt-0.5 leading-tight">
              최고 도달 {towerHighestFloor} / {TOWER_MAX_FLOOR}층{' '}
              <span className="text-[9.5px] font-bold text-[#DDD6FE]">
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
          <div className="flex items-center justify-between text-[9px] font-extrabold text-[#EDE9FE]">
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
      </div>

      {/* 체크포인트 시작 층 선택 */}
      <div className="cartoon-card px-2.5 py-2 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <h4 className="game-section-ribbon game-ribbon-lavender">
            <Compass className="w-3 h-3 text-[#6D28D9] stroke-[2.6]" />
            시작 체크포인트 선택
          </h4>
          <span className="text-[9px] font-bold text-[#7D5A44]">
            보스 돌파 시 다음 층 해금
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {unlockedCheckpoints.map((cp) => {
            const active = safeCheckpoint === cp;
            return (
              <button
                key={cp}
                type="button"
                onClick={() => {
                  playClickSound();
                  onSelectCheckpoint(cp);
                }}
                className={`game-btn min-h-[32px] px-2.5 py-0.5 text-xs font-num ${
                  active ? 'game-btn-violet slot-selected-glow' : 'game-btn-secondary'
                }`}
              >
                {cp}층
              </button>
            );
          })}
        </div>

        {/* 강화 카드 5회 고정 규칙 & 보상 안내 */}
        <div className="rounded-xl bg-[#F5F3FF] border-[1.5px] border-[#C4B5FD] px-2 py-1 text-[9.5px] font-bold text-[#4C1D95] leading-snug">
          <span className="font-extrabold text-[#5B21B6]">
            <Flame className="w-3 h-3 inline -mt-0.5 mr-0.5 text-[#7C3AED]" />
            {prepCards > 0
              ? `${safeCheckpoint}층 시작: 입장 카드 3회 + 보스 2회(총 5회)`
              : '1층 시작: 1·3·5·10·15층 카드 1회씩(총 5회)'}
          </span>{' '}
          · 최고 돌파 보스 기준 최종 장비 1개 정산(0★)
        </div>
      </div>

      {/* 보스 20종 도감 (접기/펼치기) */}
      <div className="cartoon-card bg-[#FFFDF7] overflow-hidden">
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

      {/* 층수별 5등급 장비 확률 안내 (접기/펼치기) */}
      <div className="cartoon-card bg-[#FFFDF7] overflow-hidden">
        <button
          type="button"
          onClick={() => {
            playClickSound();
            setShowDropTable((prev) => !prev);
          }}
          className="w-full px-3 py-2 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="text-xs font-extrabold text-[#3D2314] flex items-center gap-1.5">
            <Info className="w-4 h-4 text-[#0284C7]" />
            돌파 보스 층별 최종 장비 등급 확률 (A안)
          </span>
          {showDropTable ? (
            <ChevronUp className="w-4 h-4 text-[#7D5A44]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#7D5A44]" />
          )}
        </button>

        {showDropTable && (
          <div className="px-3 pb-3 border-t-2 border-[#EFE3CC] pt-2 space-y-1">
            {RARITY_SUMMARY_ROWS.map((row) => (
              <div
                key={row.floors}
                className="flex items-center justify-between gap-2 text-[10px] py-1 border-b border-[#F3EBDC] last:border-b-0"
              >
                <span className="font-extrabold text-[#3D2314] shrink-0">
                  {row.floors}
                </span>
                <span className="font-bold text-[#6B4630] text-right">
                  {row.rates}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 도전의 탑 고정 출발 바 (360×800·390×844 첫 화면에서 스크롤 없이 즉시 노출) */}
      <div className="sticky bottom-0 z-20 -mx-2.5 px-2.5 pt-2 pb-1 bg-gradient-to-t from-[#FFF6E2] via-[#FFF6E2]/95 to-transparent">
        <button
          type="button"
          onClick={() => {
            playClickSound();
            onStartTower(safeCheckpoint);
          }}
          disabled={!canStart}
          className={`game-btn w-full py-3 text-sm sm:text-base gap-2 font-display shadow-[0_6px_14px_rgba(61,35,20,0.22)] ${
            canStart ? 'game-btn-violet' : 'bg-[#E5DFD0] text-[#8E83A3]'
          }`}
        >
          {canStart ? (
            <Swords className="w-5 h-5 stroke-[2.6]" />
          ) : (
            <Lock className="w-4 h-4 stroke-[2.6]" />
          )}
          <span>
            {isEggLocked
              ? '부화한 펫을 선택해 주세요'
              : parentLimitReached
                ? '오늘 설정된 모험 횟수 완료'
                : remainingAttempts <= 0
                  ? '오늘 무료 3회 모두 사용 완료'
                  : `${safeCheckpoint}층부터 도전 시작! (무료)`}
          </span>
        </button>
      </div>
    </div>
  );
}
