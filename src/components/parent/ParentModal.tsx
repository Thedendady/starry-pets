import { useFloatingToast } from '../layout/FloatingToast';
import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronDown,
  Cloud,
  CloudOff,
  Download,
  Gift,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Star,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import {
  changeFamilySyncCode,
  triggerManualCloudSync,
} from '../../lib/cloudSync';
import {
  DEFAULT_FAMILY_SYNC_CODE,
  isSupabaseConfigured,
} from '../../lib/supabase';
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

/** 학부모 설정 모달: 구구단 잠금 + 오늘 학습 리포트 + 난이도 고정 + 모험 제한 + JSON 백업/복원 */
export function ParentModal({ isOpen, onClose }: ParentModalProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [quiz, setQuiz] = useState(createMultiplicationQuiz);
  const [quizInput, setQuizInput] = useState('');
  const { show: flashMsg, toast } = useFloatingToast('bg-[#DCFCE7]');
  const [confirmReset, setConfirmReset] = useState(false);
  const [familyCodeInput, setFamilyCodeInput] = useState(DEFAULT_FAMILY_SYNC_CODE);
  const [bonusCodeInput, setBonusCodeInput] = useState('');
  const [isSyncBusy, setIsSyncBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parentSettings = useGameStore((s) => s.parentSettings);
  const todayRecord = useGameStore((s) => s.getTodayRecord());
  const cloudSyncStatus = useGameStore((s) => s.cloudSyncStatus);
  const cloudLastSyncedAt = useGameStore((s) => s.cloudLastSyncedAt);
  const familySyncCode = useGameStore((s) => s.familySyncCode);
  const setFixedGrade = useGameStore((s) => s.setFixedGrade);
  const updateParentSettings = useGameStore((s) => s.updateParentSettings);
  const exportSaveJson = useGameStore((s) => s.exportSaveJson);
  const importSaveJson = useGameStore((s) => s.importSaveJson);
  const resetAllData = useGameStore((s) => s.resetAllData);
  const redeemBonusCode = useGameStore((s) => s.redeemBonusCode);
  const devGrantTestStars = useGameStore((s) =>
    import.meta.env.DEV ? s.devGrantTestStars : undefined,
  );
  const devUnlockStages = useGameStore((s) =>
    import.meta.env.DEV ? s.devUnlockStages : undefined,
  );

  useEffect(() => {
    if (isOpen) {
      setUnlocked(false);
      setQuiz(createMultiplicationQuiz());
      setQuizInput('');
      setConfirmReset(false);
      setBonusCodeInput('');
      setFamilyCodeInput(familySyncCode);
    }
  }, [isOpen, familySyncCode]);

  if (!isOpen) return null;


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

  const handleExport = () => {
    playClickSound();
    const json = exportSaveJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `starry-pets-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashMsg('백업 JSON 파일을 저장했어요!');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importSaveJson(String(reader.result ?? ''));
      if (ok) {
        playPurchaseSound();
        flashMsg('백업 데이터를 성공적으로 복원했어요!');
      } else {
        playWrongSound();
        flashMsg('올바른 Starry Pets 백업 파일이 아닙니다.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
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

            {/* 가족 클라우드 실시간 동기화 (스마트폰·태블릿 연동) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-[#5C4F73] flex items-center gap-1.5">
                  {cloudSyncStatus === 'synced' ? (
                    <Cloud className="w-4 h-4 text-[#16A34A] stroke-[2.5]" />
                  ) : cloudSyncStatus === 'syncing' ? (
                    <RefreshCw className="w-4 h-4 text-[#0284C7] stroke-[2.5] animate-spin" />
                  ) : (
                    <CloudOff className="w-4 h-4 text-[#78716C] stroke-[2.5]" />
                  )}
                  <span>가족 클라우드 동기화</span>
                </h3>
                <span
                  className={`cartoon-badge px-2 py-0.5 text-[10px] font-extrabold ${
                    cloudSyncStatus === 'synced'
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : cloudSyncStatus === 'syncing'
                        ? 'bg-[#E0F2FE] text-[#0369A1]'
                        : 'bg-[#F3EFE6] text-[#78716C]'
                  }`}
                >
                  {cloudSyncStatus === 'synced'
                    ? '동기화 완료'
                    : cloudSyncStatus === 'syncing'
                      ? '동기화 중...'
                      : '오프라인 대기'}
                </span>
              </div>

              <div className="cartoon-card-sm bg-white p-2.5 space-y-2">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={familyCodeInput}
                    onChange={(e) => setFamilyCodeInput(e.target.value)}
                    placeholder={DEFAULT_FAMILY_SYNC_CODE}
                    aria-label="가족 동기화 코드"
                    className="flex-1 min-w-0 bg-[#FFF8E7] border-2 border-[#2B2338] rounded-xl px-2.5 py-1.5 text-xs font-extrabold text-[#2B2338]"
                  />
                  <button
                    type="button"
                    disabled={isSyncBusy}
                    onClick={async () => {
                      playClickSound();
                      setIsSyncBusy(true);
                      try {
                        const applied = await changeFamilySyncCode(familyCodeInput);
                        setFamilyCodeInput(applied);
                        flashMsg(`가족 코드 '${applied}'로 연결했어요!`);
                      } finally {
                        setIsSyncBusy(false);
                      }
                    }}
                    className="cartoon-btn bg-[#4CC9F0] text-[#2B2338] px-3 py-1.5 text-[11px] font-extrabold shrink-0"
                  >
                    코드 적용
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-[#6B5E80]">
                  <span className="truncate">
                    {!isSupabaseConfigured
                      ? `로컬 저장 모드 (코드: ${familySyncCode})`
                      : cloudLastSyncedAt
                        ? `최근 동기화: ${new Date(cloudLastSyncedAt).toLocaleTimeString('ko-KR')}`
                        : `자동 연결 코드: ${familySyncCode}`}
                  </span>
                  <button
                    type="button"
                    disabled={isSyncBusy || !isSupabaseConfigured}
                    onClick={async () => {
                      playClickSound();
                      setIsSyncBusy(true);
                      try {
                        const ok = await triggerManualCloudSync();
                        flashMsg(ok ? '클라우드와 최신 상태로 동기화했어요!' : '오프라인 대기 상태입니다.');
                      } finally {
                        setIsSyncBusy(false);
                      }
                    }}
                    className={`cartoon-btn px-2 py-1 text-[10px] font-extrabold flex items-center gap-1 shrink-0 ${
                      isSupabaseConfigured
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#E5DFD0] text-[#8E83A3] cursor-not-allowed'
                    }`}
                  >
                    <RefreshCw className={`w-3 h-3 ${isSyncBusy ? 'animate-spin' : ''}`} />
                    지금 동기화
                  </button>
                </div>
              </div>
            </div>

            {/* 데이터 백업 / 복원 / 초기화 */}
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[#5C4F73]">
                데이터 백업 및 초기화
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExport}
                  className="cartoon-btn bg-[#4CC9F0] text-[#2B2338] py-2 text-xs font-extrabold flex items-center justify-center gap-1"
                >
                  <Download className="w-3.5 h-3.5 stroke-[2.5]" />
                  JSON 내보내기
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="cartoon-btn bg-[#FFF8E7] text-[#2B2338] py-2 text-xs font-extrabold flex items-center justify-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5 stroke-[2.5]" />
                  JSON 불러오기
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </div>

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
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
