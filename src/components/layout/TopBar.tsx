import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Check,
  ChevronDown,
  Heart,
  Lock,
  Sparkles,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getPetImageUrl, getPetSpeciesById } from '../../data/pets';
import {
  getPetGrowthProgress,
  getPetStageLabel,
  useGameStore,
} from '../../store/useGameStore';
import { playClickSound } from '../../utils/sound';
import { PetIllustration } from '../room/PetIllustration';

interface TopBarProps {
  onOpenParentModal: () => void;
}

/** 상용 2D 카툰 게임 스타일 상단 HUD 바 (프로필 전환 + 별 + 1탭 내 펫 카드) */
export function TopBar({ onOpenParentModal }: TopBarProps) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [petCardOpen, setPetCardOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const stars = useGameStore((s) => s.stars);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const profiles = useGameStore((s) => s.profiles);
  const activeProfileKey = useGameStore((s) => s.activeProfileKey);
  const switchProfile = useGameStore((s) => s.switchProfile);
  const isBattleInProgress = useGameStore((s) => s.isBattleInProgress);
  const pets = useGameStore((s) => s.pets);
  const setCurrentPet = useGameStore((s) => s.setCurrentPet);
  const currentPet = useGameStore((s) => s.getCurrentPet());
  const todayRecord = useGameStore((s) => s.getTodayRecord());
  const activeQuizSession = useGameStore((s) => s.activeQuizSession);
  const attendanceStreak = useGameStore((s) => s.attendanceStreak);

  // 완료된 오늘 학습 + 진행 중인 퀴즈 세션(1차 시도 풀이 문제 수)을 중복 없이 실시간 합산
  const todayCompletedStandard =
    todayRecord.study.english.solved +
    todayRecord.study.math.solved +
    todayRecord.study.korean.solved;
  const todayReviewCorrect = todayRecord.nextDayReviewCorrectCount ?? 0;
  const inProgressStandardSolved =
    activeQuizSession && activeQuizSession.mode === 'standard'
      ? new Set(
          (activeQuizSession.answerLogs ?? [])
            .filter((log) => !log.isReview)
            .map((log) => log.questionId),
        ).size
      : 0;
  const todaySolvedTotal =
    todayCompletedStandard + todayReviewCorrect + inProgressStandardSolved;
  const dailyStudyGoal = 10;
  const dailyStudyPct = Math.min(100, Math.round((todaySolvedTotal / dailyStudyGoal) * 100));
  const activeProfile =
    profiles.find((p) => p.id === activeProfileKey) ??
    profiles[0] ?? { id: activeProfileKey, name: activeProfileKey, createdAt: '' };
  const growth = getPetGrowthProgress(
    currentPet.exp,
    currentPet.level ?? 1,
    currentPet.levelExp ?? 0,
  );
  const speciesMeta = getPetSpeciesById(currentPet.speciesId);
  const petThumbUrl = getPetImageUrl(currentPet.speciesId, currentPet.stage);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [profileMenuOpen]);

  return (
    <header className="shrink-0 bg-gradient-to-b from-[#FFE985] via-[#FFD54F] to-[#F7BA22] border-b-[3px] border-[#3D2314] px-2 py-1 space-y-1 shadow-[0_4px_12px_rgba(61,35,20,0.14)] z-20">
      <div className="flex items-center justify-between gap-1.5">
        {/* 좌측: 자녀 프로필 알약 HUD + 보유 별(★) 알약 HUD */}
        <div className="flex items-center gap-1 shrink-0">
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              disabled={isBattleInProgress}
              onClick={() => {
                playClickSound();
                setProfileMenuOpen((prev) => !prev);
              }}
              aria-label={`자녀 프로필 전환 (현재 ${activeProfile.name})`}
              aria-expanded={profileMenuOpen}
              className="game-hud-pill min-h-[38px] flex items-center gap-0.5 text-[#3D2314] px-1.5 py-1 text-[11px] font-extrabold max-w-[92px] active:translate-y-[1px] transition-transform cursor-pointer disabled:opacity-60"
            >
              <span className="w-4 h-4 rounded-full bg-[#EDE9FE] border-[1.5px] border-[#7C3AED] flex items-center justify-center shrink-0">
                <User className="w-2.5 h-2.5 text-[#7C3AED] stroke-[2.8]" />
              </span>
              <span className="truncate">{activeProfile.name}</span>
              <ChevronDown className="w-3 h-3 stroke-[2.6] shrink-0 text-[#6B4630]" />
            </button>

            {profileMenuOpen && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-1.5 w-44 game-modal-frame p-2 space-y-1 z-50 animate-pop-in"
              >
                <div className="px-2 py-0.5 text-[10px] font-extrabold text-[#8B6B53]">
                  아이 프로필 선택
                </div>
                {profiles.map((prof) => {
                  const isCurrent = prof.id === activeProfileKey;
                  return (
                    <button
                      key={prof.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        playClickSound();
                        switchProfile(prof.id);
                        setProfileMenuOpen(false);
                      }}
                      className={`w-full min-h-[40px] flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-extrabold text-left border-2 transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#FFE066] border-[#3D2314] text-[#3D2314]'
                          : 'bg-[#FFF8E7] border-transparent text-[#6B4630] hover:border-[#3D2314]/30'
                      }`}
                    >
                      <span className="truncate">{prof.name}</span>
                      {isCurrent && <Check className="w-3.5 h-3.5 stroke-[3] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div
            className="game-hud-pill min-h-[38px] flex items-center gap-1 px-2.5 py-1 shrink-0"
            aria-label={`보유 학습 별 ${stars}개`}
          >
            <img
              src="/assets/items/star_coin.webp"
              alt="학습 별"
              className="w-4 h-4 object-contain animate-star-twinkle shrink-0"
            />
            <span className="font-num font-extrabold text-xs tracking-tight text-[#3D2314] tabular-nums">
              {stars.toLocaleString()}
            </span>
          </div>
        </div>

        {/* 중앙: 터치 가능한 대표 펫 알약 HUD */}
        <button
          type="button"
          disabled={isBattleInProgress}
          onClick={() => {
            playClickSound();
            setPetCardOpen(true);
          }}
          aria-label="내 펫 정보 및 대표 펫 교체 열기"
          className="game-hud-pill min-h-[38px] flex-1 min-w-0 px-1.5 py-0.5 flex items-center gap-1.5 text-left active:translate-y-[1px] transition-transform cursor-pointer disabled:cursor-default"
        >
          <div
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 border-[#3D2314] flex items-center justify-center shrink-0 overflow-hidden p-0.5"
            style={{ backgroundColor: speciesMeta.accentColor }}
          >
            <img
              src={petThumbUrl}
              alt={currentPet.nickname}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="flex-1 min-w-0 pr-1">
            <div className="flex items-center justify-between gap-1 text-[11px] font-extrabold text-[#3D2314]">
              <span className="truncate font-display text-[11px] sm:text-xs">
                {currentPet.nickname}
                <span className="hidden min-[420px]:inline text-[#E04F82]">
                  {' '}
                  ({growth.stageLabel})
                </span>
              </span>
              <span className="shrink-0 font-num text-[9.5px] text-[#7D5A44] tabular-nums">
                {growth.isMax
                  ? 'MAX'
                  : `${growth.currentInStage}/${growth.nextThreshold}`}
              </span>
            </div>
            <div className="mt-0.5 h-2 w-full bg-[#EFE3CC] border-[1.5px] border-[#3D2314] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#5AE68B] to-[#22C55E] transition-all duration-300 rounded-full"
                style={{ width: `${Math.max(growth.percent, 7)}%` }}
              />
            </div>
          </div>
        </button>

        {/* 우측: 입체 사운드 + 학부모 자물쇠 버튼 */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              toggleSound();
              playClickSound();
            }}
            aria-label={soundEnabled ? '사운드 끄기' : '사운드 켜기'}
            className={`game-btn w-9 h-9 min-h-[38px] rounded-xl p-0 ${
              soundEnabled
                ? 'game-btn-sky'
                : 'bg-[#E7DCC8] text-[#8A7060]'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 stroke-[2.6]" />
            ) : (
              <VolumeX className="w-4 h-4 stroke-[2.6]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playClickSound();
              onOpenParentModal();
            }}
            aria-label="학부모 설정 열기"
            className="game-btn game-btn-violet w-9 h-9 min-h-[38px] rounded-xl p-0"
          >
            <Lock className="w-4 h-4 stroke-[2.6]" />
          </button>
        </div>
      </div>

      {/* 일일 학습 진행률 슬림 알약 HUD 스트립 (진행 중 퀴즈 실시간 반영 · 전투 중 제외) */}
      {!isBattleInProgress && (
        <div className="bg-[#FFFDF7] border-[1.5px] border-[#3D2314] border-b-[2.5px] rounded-full shadow-[inset_0_1.5px_0_rgba(255,255,255,0.92)] px-2 py-[2px] flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 shrink-0">
            <span className="w-3.5 h-3.5 rounded-full bg-[#DBEAFE] border border-[#0284C7] flex items-center justify-center">
              <BookOpen className="w-2 h-2 text-[#0284C7] stroke-[3]" />
            </span>
            <span className="text-[9.5px] font-extrabold text-[#3D2314] leading-none whitespace-nowrap">
              오늘 학습
            </span>
          </div>
          <div className="flex-1 h-1.5 bg-[#EFE3CC] border border-[#3D2314] rounded-full overflow-hidden min-w-[56px]">
            <div
              className="h-full bg-gradient-to-r from-[#4CC9F0] via-[#52E082] to-[#FFCF33] rounded-full transition-all duration-300"
              style={{ width: `${Math.max(dailyStudyPct, todaySolvedTotal > 0 ? 10 : 0)}%` }}
            />
          </div>
          <div className="flex items-center gap-1 shrink-0 text-[9.5px] font-extrabold font-num leading-none">
            <span className="text-[#0369A1] tabular-nums">
              {todaySolvedTotal}/{dailyStudyGoal}문제
            </span>
            {attendanceStreak > 0 && (
              <span className="px-1 py-[1px] rounded-full bg-[#FEF3C7] border border-[#D97706]/60 text-[#B45309] text-[8.5px]">
                🔥{attendanceStreak}일
              </span>
            )}
          </div>
        </div>
      )}

      {/* 대표 펫 미니 프로필 & 빠른 교체 모달 */}
      {petCardOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#3D2314]/55 backdrop-blur-[2px] p-4"
            role="dialog"
            aria-modal="true"
            aria-label="내 펫 카드"
            onClick={() => {
              playClickSound();
              setPetCardOpen(false);
            }}
          >
            <div
              className="game-modal-frame w-full max-w-[360px] max-h-[82dvh] flex flex-col overflow-hidden animate-pop-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="game-modal-header flex items-center justify-between bg-gradient-to-r from-[#FFE066] to-[#FFCA3A] px-4 py-2.5">
                <div className="flex items-center gap-1.5 text-[#3D2314]">
                  <Heart className="w-4 h-4 fill-[#FF6B9D] text-[#3D2314] stroke-[2.4]" />
                  <h2 className="text-sm font-extrabold font-display">
                    우리 펫 친구 ({pets.length}마리)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setPetCardOpen(false);
                  }}
                  aria-label="닫기"
                  className="game-btn game-btn-secondary w-9 h-9 min-h-[36px] rounded-xl p-0"
                >
                  <X className="w-4 h-4 stroke-[3]" />
                </button>
              </div>

              <div className="p-4 space-y-3 overflow-y-auto">
                {/* 현재 대표 펫 하이라이트 */}
                <div className="cartoon-card-sm bg-gradient-to-b from-[#FFF9EA] to-[#FFFDF7] p-3 flex items-center gap-3">
                  <div
                    className="w-20 h-20 rounded-2xl border-2 border-[#3D2314] flex items-center justify-center p-1.5 shrink-0"
                    style={{ backgroundColor: `${speciesMeta.accentColor}55` }}
                  >
                    <PetIllustration
                      speciesId={currentPet.speciesId}
                      stage={currentPet.stage}
                      showShadow={false}
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-display text-base font-extrabold text-[#3D2314]">
                        {currentPet.nickname}
                      </span>
                      <span className="cartoon-badge bg-[#FFE0EC] px-2 py-0.5 text-[10px] font-extrabold text-[#C2255C]">
                        {growth.stageLabel}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-[#6B4630] leading-snug">
                      {speciesMeta.name} · 스킬 [{speciesMeta.skillName}]
                    </p>
                    <div className="space-y-0.5">
                      <div className="h-2.5 w-full bg-[#EFE3CC] border-[1.5px] border-[#3D2314] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#5AE68B] to-[#22C55E] rounded-full"
                          style={{ width: `${Math.max(growth.percent, 6)}%` }}
                        />
                      </div>
                      <div className="text-[10px] font-extrabold text-[#8B6B53] flex justify-between font-num">
                        <span>
                          {growth.isMax
                            ? '최대 레벨 달성!'
                            : growth.isAdult
                              ? `다음 Lv까지 ${growth.nextThreshold - growth.currentInStage} EXP`
                              : `다음 진화까지 ${growth.nextThreshold - currentPet.exp} EXP`}
                        </span>
                        <span>{growth.percent}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 보유 펫 빠른 대표 교체 */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-extrabold text-[#6B4630] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#E5A300]" />
                    <span>대표 펫 선택 (먹이·학습 경험치를 받아요)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {pets.map((p) => {
                      const active = p.id === currentPet.id;
                      const meta = getPetSpeciesById(p.speciesId);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            playClickSound();
                            setCurrentPet(p.id);
                          }}
                          className={`cartoon-btn p-2 flex flex-col items-center text-center relative ${
                            active ? 'bg-[#FFF3B0]' : 'bg-[#FFFDF7]'
                          }`}
                        >
                          {active && (
                            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#52E082] border-[1.5px] border-[#3D2314] flex items-center justify-center">
                              <Check className="w-2.5 h-2.5 text-[#3D2314] stroke-[3]" />
                            </span>
                          )}
                          <div className="w-11 h-11">
                            <PetIllustration
                              speciesId={p.speciesId}
                              stage={p.stage}
                              showShadow={false}
                            />
                          </div>
                          <span className="text-[11px] font-extrabold text-[#3D2314] truncate w-full mt-0.5">
                            {p.nickname}
                          </span>
                          <span className="text-[9px] font-bold text-[#7D5A44]">
                            {p.stage === 'adult'
                              ? `성체 Lv.${p.level ?? 1}`
                              : getPetStageLabel(p.stage)}
                          </span>
                          <span className="sr-only">{meta.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </header>
  );
}
