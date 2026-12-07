import { useFloatingToast } from '../layout/FloatingToast';
import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronDown,
  Gift,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Unlock,
  X,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import type { StudyGradeLevel, StudySubject } from '../../types/game';
import {
  playClickSound,
  playCorrectSound,
  playPurchaseSound,
  playWrongSound,
} from '../../utils/sound';

interface ParentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SUBJECT_LIST: { id: StudySubject; label: string; color: string }[] = [
  { id: 'english', label: '영어', color: '#4CC9F0' },
  { id: 'math', label: '수학', color: '#FFCE31' },
  { id: 'korean', label: '한글', color: '#FF6B9D' },
];

const LIMIT_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: '무제한' },
  { value: 1, label: '1회' },
  { value: 2, label: '2회' },
  { value: 3, label: '3회' },
  { value: 4, label: '4회' },
  { value: 5, label: '5회' },
];

function createMultiplicationQuiz() {
  const a = 3 + Math.floor(Math.random() * 7); // 3~9
  const b = 3 + Math.floor(Math.random() * 7); // 3~9
  return { a, b, answer: a * b };
}

/** 현재 브라우저의 PWA 서비스 워커 등록 상태 조회 */
async function readServiceWorkerStatus(): Promise<string> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return '미지원';
  }
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) return '미등록';
    if (registration.waiting) return '새 버전 대기 중';
    if (registration.installing) return '업데이트 설치 중';
    if (registration.active) return '최신 캐시 활성';
    return '미등록';
  } catch {
    return '미등록';
  }
}

/** 학부모 설정 모달: 구구단 잠금 + 오늘 학습 리포트 + 난이도 고정 + 모험 제한 + 보너스 코드 + 초기화 */
export function ParentModal({ isOpen, onClose }: ParentModalProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [quiz, setQuiz] = useState(createMultiplicationQuiz);
  const [quizInput, setQuizInput] = useState('');
  const { show: flashMsg, toast } = useFloatingToast('bg-[#DCFCE7]');
  const [confirmReset, setConfirmReset] = useState(false);
  const [bonusCodeInput, setBonusCodeInput] = useState('');
  const [swStatus, setSwStatus] = useState<string>('미등록');
  const [isCheckingSw, setIsCheckingSw] = useState(false);

  const parentSettings = useGameStore((s) => s.parentSettings);
  const todayRecord = useGameStore((s) => s.getTodayRecord());
  const setFixedGrade = useGameStore((s) => s.setFixedGrade);
  const updateParentSettings = useGameStore((s) => s.updateParentSettings);
  const resetAllData = useGameStore((s) => s.resetAllData);
  const redeemBonusCode = useGameStore((s) => s.redeemBonusCode);
  const startTutorialReplay = useGameStore((s) => s.startTutorialReplay);
  const devGrantTestStars = useGameStore((s) =>
    import.meta.env.DEV ? s.devGrantTestStars : undefined,
  );
  const devUnlockStages = useGameStore((s) =>
    import.meta.env.DEV ? s.devUnlockStages : undefined,
  );

  useEffect(() => {
    if (!isOpen) return;
    setUnlocked(false);
    setQuiz(createMultiplicationQuiz());
    setQuizInput('');
    setConfirmReset(false);
    setBonusCodeInput('');
    setIsCheckingSw(false);

    let active = true;
    void readServiceWorkerStatus().then((status) => {
      if (active) setSwStatus(status);
    });
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCheckSwUpdate = async () => {
    if (isCheckingSw) return;
    playClickSound();
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      setSwStatus('미지원');
      return;
    }
    setIsCheckingSw(true);
    setSwStatus('업데이트 확인 중...');
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.update().catch(() => {});
      }
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      const nextStatus = await readServiceWorkerStatus();
      setSwStatus(nextStatus);
    } catch {
      setSwStatus(await readServiceWorkerStatus());
    } finally {
      setIsCheckingSw(false);
    }
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(quizInput.trim()) === quiz.answer) {
      playCorrectSound();
      setUnlocked(true);
    } else {
      playWrongSound();
      flashMsg('정답이 틀렸어요! 새 문제를 다시 풀어주세요.');
      setQuizInput('');
      setQuiz(createMultiplicationQuiz());
    }
  };

  const handleRedeemBonusCode = (e: React.FormEvent) => {
    e.preventDefault();
    const result = redeemBonusCode(bonusCodeInput);
    if (result.success) {
      playPurchaseSound();
      setBonusCodeInput('');
      flashMsg('코드 적용 완료! +100,000 별이 지급되었습니다.');
    } else {
      playWrongSound();
      flashMsg('유효하지 않은 코드입니다.');
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#2B2338]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-modal-title"
    >
      {toast}
      <div className="cartoon-card w-full max-w-sm max-h-[86dvh] flex flex-col bg-[#FFFDF5] overflow-hidden animate-pop-in">
        {/* 헤더 */}
        <div className="flex items-center justify-between bg-[#A78BFA] border-b-[3px] border-[#2B2338] px-4 py-3 text-[#FFFDF5] shrink-0">
          <div className="flex items-center gap-2">
            {unlocked ? (
              <ShieldCheck className="w-5 h-5 stroke-[2.5]" />
            ) : (
              <Lock className="w-5 h-5 stroke-[2.5]" />
            )}
            <h2 id="parent-modal-title" className="text-base font-extrabold">
              {unlocked ? '학부모 설정 및 학습 리포트' : '학부모 인증 잠금'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              onClose();
            }}
            aria-label="닫기"
            className="cartoon-btn w-8 h-8 flex items-center justify-center bg-[#FFFDF5] text-[#2B2338]"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* 1. 구구단 인증 잠금 화면 */}
        {!unlocked ? (
          <form onSubmit={handleUnlockSubmit} className="p-5 space-y-4 text-center">
            <p className="text-xs font-bold text-[#5C4F73]">
              학부모님 전용 설정입니다. 아래 구구단 정답을 입력해 주세요.
            </p>
            <div className="cartoon-card-sm bg-[#FFF8E7] py-4 text-2xl font-extrabold text-[#2B2338] tracking-wide">
              {quiz.a} × {quiz.b} = ?
            </div>


            <div className="flex gap-2">
              <input
                type="number"
                inputMode="numeric"
                autoFocus
                value={quizInput}
                onChange={(e) => setQuizInput(e.target.value)}
                placeholder="정답 입력"
                className="flex-1 min-w-0 bg-white border-[3px] border-[#2B2338] rounded-2xl px-3.5 py-2.5 text-center text-lg font-extrabold text-[#2B2338] focus:outline-none focus:ring-4 focus:ring-[#A78BFA]/40"
              />
              <button
                type="submit"
                className="cartoon-btn bg-[#4ADE80] text-[#2B2338] px-4 py-2.5 text-sm font-extrabold flex items-center gap-1"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                확인
              </button>
            </div>
          </form>
        ) : (
          /* 2. 인증 완료 후 학부모 설정 본문 */
          <div className="p-4 space-y-4 scroll-area">

            {/* 오늘의 학습 리포트 */}
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[#5C4F73] flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[#7C3AED] stroke-[2.5]" />
                <span>오늘의 학습 리포트 ({todayRecord.date})</span>
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {SUBJECT_LIST.map((subj) => {
                  const st = todayRecord.study[subj.id];
                  const rate =
                    st.solved > 0 ? Math.round((st.correct / st.solved) * 100) : 0;
                  return (
                    <div
                      key={subj.id}
                      className="cartoon-card-sm bg-white p-2.5 text-center"
                    >
                      <span
                        className="inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold text-[#2B2338] border border-[#2B2338]"
                        style={{ backgroundColor: subj.color }}
                      >
                        {subj.label}
                      </span>
                      <div className="text-sm font-extrabold text-[#2B2338] mt-1">
                        {st.solved}문제
                      </div>
                      <div className="text-[10px] font-bold text-[#6B5E80]">
                        정답률 {rate}%
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="text-[11px] font-bold text-[#6B5E80] text-right">
                오늘 모험 플레이: {todayRecord.adventuresPlayed}회
              </div>
            </div>

            {/* 과목별 기본 난이도 고정 */}
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[#5C4F73]">
                과목별 기본 난이도 고정 (학습 탭 자동 반영)
              </h3>
              <div className="space-y-1.5">
                {SUBJECT_LIST.map((subj) => {
                  const val = parentSettings.fixedGradeBySubject[subj.id];
                  return (
                    <div
                      key={subj.id}
                      className="cartoon-card-sm bg-white px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-extrabold text-[#2B2338]">
                        {subj.label}
                      </span>
                      <select
                        value={val === null ? 'free' : String(val)}
                        onChange={(e) => {
                          playClickSound();
                          const v = e.target.value;
                          setFixedGrade(
                            subj.id,
                            v === 'free' ? null : (Number(v) as StudyGradeLevel),
                          );
                        }}
                        className="bg-[#FFF8E7] border-2 border-[#2B2338] rounded-xl px-2.5 py-1 text-xs font-extrabold text-[#2B2338]"
                      >
                        <option value="free">자유 선택</option>
                        <option value="1">1단계 (유치원)</option>
                        <option value="2">2단계 (초1)</option>
                        <option value="3">3단계 (초2)</option>
                        <option value="4">4단계 (초3~4)</option>
                        <option value="5">5단계 (초5)</option>
                        <option value="6">6단계 (초6)</option>
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 일일 모험 횟수 제한 */}
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[#5C4F73]">
                일일 모험 최대 횟수 제한
              </h3>
              <div className="grid grid-cols-3 gap-1.5">
                {LIMIT_OPTIONS.map((opt) => {
                  const active = parentSettings.dailyAdventureLimit === opt.value;
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      onClick={() => {
                        playClickSound();
                        updateParentSettings({ dailyAdventureLimit: opt.value });
                      }}
                      className={`cartoon-btn py-1.5 text-xs font-extrabold ${
                        active
                          ? 'bg-[#FFCE31] text-[#2B2338]'
                          : 'bg-white text-[#5C4F73]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 보너스 코드 입력 */}
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[#5C4F73] flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-[#EC4899] stroke-[2.5]" />
                <span>보너스 코드 입력</span>
              </h3>
              <form
                onSubmit={handleRedeemBonusCode}
                className="cartoon-card-sm bg-white p-2.5 flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={bonusCodeInput}
                  onChange={(e) => setBonusCodeInput(e.target.value)}
                  onFocus={(e) => {
                    const target = e.currentTarget;
                    window.setTimeout(() => {
                      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 180);
                  }}
                  placeholder="코드를 입력하세요"
                  aria-label="보너스 코드 입력"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="done"
                  className="flex-1 min-w-0 bg-[#FFF8E7] border-2 border-[#2B2338] rounded-xl px-2.5 py-1.5 text-xs font-extrabold text-[#2B2338] placeholder:text-[#9A8FB0] focus:outline-none focus:ring-2 focus:ring-[#A78BFA]/50"
                />
                <button
                  type="submit"
                  className="cartoon-btn bg-[#FFCE31] text-[#2B2338] px-3.5 py-1.5 text-xs font-extrabold shrink-0"
                >
                  확인
                </button>
              </form>
            </div>

            {/* 튜토리얼 다시 보기 & 전체 데이터 초기화 */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  startTutorialReplay();
                  onClose();
                }}
                className="cartoon-btn w-full bg-[#E0F2FE] text-[#0369A1] py-2 text-xs font-extrabold flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 stroke-[2.5]" />
                튜토리얼 다시 보기
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setConfirmReset(true);
                  }}
                  className="cartoon-btn w-full bg-[#FFE4E6] text-[#BE123C] py-2 text-xs font-extrabold flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5 stroke-[2.5]" />
                  전체 데이터 초기화
                </button>
              ) : (
                <div className="cartoon-card-sm bg-[#FFE4E6] p-2.5 space-y-2 text-center">
                  <p className="text-[11px] font-extrabold text-[#881337]">
                    정말 모든 펫·아이템·학습 기록을 초기화할까요?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="cartoon-btn bg-white text-[#2B2338] py-1.5 text-xs font-extrabold"
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound();
                        resetAllData();
                        onClose();
                      }}
                      className="cartoon-btn bg-[#EF4444] text-white py-1.5 text-xs font-extrabold"
                    >
                      네, 초기화
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 개발 환경 전용 테스트 도구 (정식 프로덕션 빌드에서는 UI와 실행 경로 모두 완전 제거됨) */}
            {import.meta.env.DEV && devGrantTestStars && devUnlockStages && (
              <details className="cartoon-card-sm bg-[#FFF8E7] px-3 py-2">
                <summary className="text-[11px] font-extrabold text-[#6B5E80] cursor-pointer flex items-center justify-between list-none">
                  <span>[개발 전용 테스트 도구] 검증용 치트 열기</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </summary>
                <div className="grid grid-cols-2 gap-2 mt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      devGrantTestStars(500);
                      playPurchaseSound();
                      flashMsg('테스트용 학습 별 +500 지급!');
                    }}
                    className="cartoon-btn bg-[#4ADE80] text-[#2B2338] py-1.5 text-[11px] font-extrabold flex items-center justify-center gap-1"
                  >
                    <Star className="w-3.5 h-3.5 fill-[#FFCE31] text-[#2B2338]" />
                    별 +500
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      devUnlockStages();
                      playPurchaseSound();
                      flashMsg('Lv.1~Lv.10 스테이지 전체 해금!');
                    }}
                    className="cartoon-btn bg-[#FFCE31] text-[#2B2338] py-1.5 text-[11px] font-extrabold flex items-center justify-center gap-1"
                  >
                    <Unlock className="w-3.5 h-3.5 stroke-[2.5]" />
                    스테이지 전체 해금
                  </button>
                </div>
              </details>
            )}

            {/* 현재 배포 버전 및 PWA 서비스 워커 상태 (터치 시 수동 업데이트 체크) */}
            <button
              type="button"
              onClick={handleCheckSwUpdate}
              disabled={isCheckingSw}
              title="눌러서 최신 버전 확인"
              className="w-full pt-1 text-[11px] font-bold text-[#5C4F73] opacity-60 hover:opacity-90 active:opacity-100 text-center transition-opacity cursor-pointer"
            >
              v{__APP_VERSION__} ({__BUILD_TIME__}) · SW: {swStatus}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
