import { useFloatingToast } from '../layout/FloatingToast';
import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  Check,
  ChevronDown,
  Cloud,
  Download,
  FileText,
  Gift,
  History,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Unlock,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  resolveBackupConflict,
  restorePreviousBackupPoint,
  triggerManualBackupSync,
} from '../../lib/cloudSync';
import {
  PRIVACY_APP_NAME,
  PRIVACY_EFFECTIVE_DATE,
  PRIVACY_POLICY_SECTIONS,
  getSupportEmail,
} from '../../data/privacyPolicy';
import { isSupabaseConfigured } from '../../lib/supabase';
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

function formatKoreanTime(iso: string | null): string {
  if (!iso) return '기록 없음';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '기록 없음';
  return d.toLocaleString('ko-KR', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** 학부모 설정 모달: 구구단/선택형 4자리 PIN 잠금 + 리포트 + 난이도·모험 제한 + 백업·복원 + 튜토리얼 다시 보기 */
export function ParentModal({ isOpen, onClose }: ParentModalProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [quiz, setQuiz] = useState(createMultiplicationQuiz);
  const [quizInput, setQuizInput] = useState('');
  const [pinAuthInput, setPinAuthInput] = useState('');
  const [pinDraft, setPinDraft] = useState('');
  const [showPinEditor, setShowPinEditor] = useState(false);
  const { show: flashMsg, toast } = useFloatingToast('bg-[#DCFCE7]');
  const [confirmReset, setConfirmReset] = useState(false);
  const [bonusCodeInput, setBonusCodeInput] = useState('');
  const [swStatus, setSwStatus] = useState<string>('미등록');
  const [isCheckingSw, setIsCheckingSw] = useState(false);
  const [isSyncBusy, setIsSyncBusy] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [editingProfileName, setEditingProfileName] = useState('');
  const [showRenameForm, setShowRenameForm] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [activeParentTab, setActiveParentTab] = useState<'settings' | 'report'>('settings');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parentSettings = useGameStore((s) => s.parentSettings);
  const dailyRecords = useGameStore((s) => s.dailyRecords);
  const profiles = useGameStore((s) => s.profiles);
  const activeProfileKey = useGameStore((s) => s.activeProfileKey);
  const switchProfile = useGameStore((s) => s.switchProfile);
  const addProfile = useGameStore((s) => s.addProfile);
  const renameProfile = useGameStore((s) => s.renameProfile);
  const getWeeklyReport = useGameStore((s) => s.getWeeklyReport);
  const focusedWeakAreas = useGameStore((s) => s.focusedWeakAreas ?? []);
  const toggleFocusedWeakArea = useGameStore((s) => s.toggleFocusedWeakArea);
  const todayRecord = useGameStore((s) => s.getTodayRecord());
  const pendingBackup = useGameStore((s) => s.pendingBackup);
  const isBackupSyncing = useGameStore((s) => s.isBackupSyncing);
  const lastCloudBackupAt = useGameStore((s) => s.lastCloudBackupAt);
  const backupConflict = useGameStore((s) => s.backupConflict);
  const setFixedGrade = useGameStore((s) => s.setFixedGrade);
  const updateParentSettings = useGameStore((s) => s.updateParentSettings);
  const exportSaveJson = useGameStore((s) => s.exportSaveJson);
  const importSaveJson = useGameStore((s) => s.importSaveJson);
  const resetAllData = useGameStore((s) => s.resetAllData);
  const startTutorialReplay = useGameStore((s) => s.startTutorialReplay);
  const redeemBonusCode = useGameStore((s) =>
    import.meta.env.DEV ? s.redeemBonusCode : undefined,
  );
  const devGrantTestStars = useGameStore((s) =>
    import.meta.env.DEV ? s.devGrantTestStars : undefined,
  );
  const devUnlockStages = useGameStore((s) =>
    import.meta.env.DEV ? s.devUnlockStages : undefined,
  );

  const isPinLockActive =
    Boolean(parentSettings.pinEnabled) &&
    typeof parentSettings.pinCode === 'string' &&
    /^\d{4}$/.test(parentSettings.pinCode);

  useEffect(() => {
    if (!isOpen) return;
    setUnlocked(false);
    setQuiz(createMultiplicationQuiz());
    setQuizInput('');
    setPinAuthInput('');
    setPinDraft('');
    setShowPinEditor(false);
    setConfirmReset(false);
    setBonusCodeInput('');
    setIsCheckingSw(false);
    setIsSyncBusy(false);
    setNewProfileName('');
    setEditingProfileName('');
    setShowRenameForm(false);
    setShowPrivacyModal(false);
    setActiveParentTab('settings');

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
    if (isPinLockActive) {
      if (pinAuthInput.trim() === parentSettings.pinCode) {
        playCorrectSound();
        setUnlocked(true);
      } else {
        playWrongSound();
        flashMsg('4자리 PIN 번호가 일치하지 않아요.');
        setPinAuthInput('');
      }
      return;
    }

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

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinDraft.replace(/\D/g, '').slice(0, 4);
    if (cleaned.length !== 4) {
      playWrongSound();
      flashMsg('숫자 4자리를 입력해 주세요.');
      return;
    }
    playPurchaseSound();
    updateParentSettings({ pinEnabled: true, pinCode: cleaned });
    setPinDraft('');
    setShowPinEditor(false);
    flashMsg('4자리 PIN 잠금이 켜졌어요!');
  };

  const handleTogglePin = () => {
    playClickSound();
    if (isPinLockActive) {
      updateParentSettings({ pinEnabled: false });
      setShowPinEditor(false);
      flashMsg('구구단 인증으로 되돌렸어요.');
    } else if (
      typeof parentSettings.pinCode === 'string' &&
      /^\d{4}$/.test(parentSettings.pinCode)
    ) {
      updateParentSettings({ pinEnabled: true });
      flashMsg('설정된 4자리 PIN 잠금을 켰어요.');
    } else {
      setShowPinEditor(true);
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

  const handleManualSync = async () => {
    if (isSyncBusy) return;
    playClickSound();
    setIsSyncBusy(true);
    try {
      const res = await triggerManualBackupSync();
      if (res.offline) {
        flashMsg(
          isSupabaseConfigured
            ? '현재 오프라인 상태입니다. 기기에 안전하게 저장되어 있어요.'
            : '기기에 안전하게 저장 중입니다. (로컬 저장 모드)',
        );
      } else if (res.conflict) {
        flashMsg('서버 데이터와 충돌이 감지되었어요! 아래에서 선택해 주세요.');
      } else if (res.ok) {
        playPurchaseSound();
        flashMsg('클라우드 백업 동기화를 완료했어요!');
      } else {
        playWrongSound();
        flashMsg('동기화에 실패했어요. 잠시 후 다시 시도해 주세요.');
      }
    } finally {
      setIsSyncBusy(false);
    }
  };

  const handleResolveConflict = async (
    choice: 'keep-local' | 'use-server' | 'restore-previous',
  ) => {
    if (isSyncBusy) return;
    playClickSound();
    setIsSyncBusy(true);
    try {
      const ok = await resolveBackupConflict(choice);
      if (ok) {
        playPurchaseSound();
        flashMsg(
          choice === 'keep-local'
            ? '현재 기기 데이터로 클라우드를 갱신했어요!'
            : choice === 'use-server'
              ? '서버 최신 데이터로 복원했어요!'
              : '직전 백업 지점으로 복원했어요!',
        );
      } else {
        playWrongSound();
        flashMsg('충돌 해결에 실패했어요.');
      }
    } finally {
      setIsSyncBusy(false);
    }
  };

  const handleRestorePreviousPoint = async () => {
    if (isSyncBusy) return;
    playClickSound();
    setIsSyncBusy(true);
    try {
      const res = await restorePreviousBackupPoint();
      if (res.ok) {
        playPurchaseSound();
        flashMsg('직전 백업 지점으로 복원했어요!');
      } else {
        playWrongSound();
        flashMsg(res.reason ?? '복원 지점을 불러오지 못했어요.');
      }
    } finally {
      setIsSyncBusy(false);
    }
  };

  const handleRedeemBonusCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!import.meta.env.DEV || !redeemBonusCode) return;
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

  // dailyRecords 구독을 통해 프로필 전환 및 학습 후 7일 리포트 즉시 갱신
  void dailyRecords;
  const activeProfile =
    profiles.find((p) => p.id === activeProfileKey) ??
    profiles[0] ?? { id: activeProfileKey, name: activeProfileKey, createdAt: '' };
  const weeklyReport = getWeeklyReport(7);

  const handleAddProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const created = addProfile(newProfileName);
    if (created) {
      playPurchaseSound();
      setNewProfileName('');
      switchProfile(created.id);
      flashMsg(`'${created.name}' 프로필을 추가하고 전환했어요!`);
    } else {
      playWrongSound();
      flashMsg('프로필 이름을 입력해 주세요.');
    }
  };

  const handleRenameActiveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = renameProfile(activeProfile.id, editingProfileName);
    if (ok) {
      playPurchaseSound();
      setShowRenameForm(false);
      setEditingProfileName('');
      flashMsg('프로필 이름을 변경했어요!');
    } else {
      playWrongSound();
      flashMsg('올바른 이름을 입력해 주세요.');
    }
  };

  const backupBadge = !isSupabaseConfigured
    ? { label: '기기 내 안전 저장', cls: 'bg-[#DCFCE7] text-[#15803D]' }
    : backupConflict
      ? { label: '충돌 확인 필요', cls: 'bg-[#FFE4E6] text-[#BE123C]' }
      : isBackupSyncing || isSyncBusy
        ? { label: '동기화 중...', cls: 'bg-[#E0F2FE] text-[#0369A1]' }
        : pendingBackup
          ? { label: '업로드 대기', cls: 'bg-[#FEF3C7] text-[#B45309]' }
          : { label: '기기에 저장됨', cls: 'bg-[#DCFCE7] text-[#15803D]' };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#2B2338]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-modal-title"
    >
      {toast}
      <div className="game-modal-frame w-full max-w-sm max-h-[86dvh] flex flex-col overflow-hidden animate-pop-in">
        {/* 헤더 */}
        <div className="game-modal-header flex items-center justify-between bg-gradient-to-r from-[#A78BFA] to-[#8B5CF6] px-4 py-3 text-[#FFFDF7] shrink-0">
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
            className="game-btn game-btn-secondary w-10 h-10 rounded-xl p-0 shrink-0"
          >
            <X className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* 1. 구구단(기본) 또는 선택형 4자리 PIN 잠금 화면 */}
        {!unlocked ? (
          <form onSubmit={handleUnlockSubmit} className="p-5 space-y-4 text-center">
            {isPinLockActive ? (
              <>
                <p className="text-xs font-bold text-[#5C4F73]">
                  설정한 학부모 4자리 PIN 번호를 입력해 주세요.
                </p>
                <div className="cartoon-card-sm bg-[#FFF8E7] py-3.5 text-lg font-extrabold text-[#2B2338] flex items-center justify-center gap-2">
                  <KeyRound className="w-5 h-5 text-[#7C3AED]" />
                  <span>4자리 PIN 잠금 사용 중</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    autoFocus
                    value={pinAuthInput}
                    onChange={(e) => setPinAuthInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="••••"
                    aria-label="4자리 PIN 입력"
                    className="flex-1 min-w-0 bg-white border-[3px] border-[#2B2338] rounded-2xl px-3.5 py-2.5 text-center text-lg tracking-[0.5em] font-extrabold text-[#2B2338] focus:outline-none focus:ring-4 focus:ring-[#A78BFA]/40"
                  />
                  <button
                    type="submit"
                    className="cartoon-btn bg-[#4ADE80] text-[#2B2338] px-4 py-2.5 text-sm font-extrabold flex items-center gap-1"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    확인
                  </button>
                </div>
              </>
            ) : (
              <>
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
              </>
            )}
          </form>
        ) : (
          /* 2. 인증 완료 후 학부모 설정 & 주간 학습 리포트 본문 */
          <div className="p-4 space-y-4 scroll-area">
            {/* 상단 전환 탭: [학부모 설정] / [주간 학습 리포트] */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setActiveParentTab('settings');
                }}
                className={`cartoon-btn py-2 text-xs font-extrabold ${
                  activeParentTab === 'settings'
                    ? 'bg-[#FFCE31] text-[#2B2338]'
                    : 'bg-[#FFF8E7] text-[#5C4F73]'
                }`}
              >
                학부모 설정
              </button>
              <button
                type="button"
                data-testid="parent-weekly-report-tab"
                onClick={() => {
                  playClickSound();
                  setActiveParentTab('report');
                }}
                className={`cartoon-btn py-2 text-xs font-extrabold flex items-center justify-center gap-1 ${
                  activeParentTab === 'report'
                    ? 'bg-[#4CC9F0] text-[#2B2338]'
                    : 'bg-[#FFF8E7] text-[#5C4F73]'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5 stroke-[2.6]" />
                주간 학습 리포트
              </button>
            </div>

            {activeParentTab === 'report' ? (
              <div className="space-y-3">
                {/* 자녀 프로필 선택 바 */}
                <div className="flex flex-wrap gap-1.5">
                  {profiles.map((prof) => {
                    const isActive = prof.id === activeProfileKey;
                    return (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={() => {
                          playClickSound();
                          switchProfile(prof.id);
                        }}
                        className={`cartoon-btn px-2.5 py-1 text-xs font-extrabold ${
                          isActive
                            ? 'bg-[#FFCE31] text-[#2B2338]'
                            : 'bg-[#FFF8E7] text-[#5C4F73]'
                        }`}
                      >
                        {prof.name}
                      </button>
                    );
                  })}
                </div>

                {/* 경량 HTML 숫자 표: 최근 7일 총 풀이 수 및 과목별 풀이 수·정답률(%) */}
                <div className="cartoon-card-sm bg-white p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#2B2338]">
                    <span>{activeProfile.name} 최근 7일 요약</span>
                    <span className="text-[#0369A1] font-num">
                      총 {weeklyReport.totalSolved}문제 ({weeklyReport.firstTryAccuracyPct}%)
                    </span>
                  </div>

                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b-2 border-[#3D2314]/25 text-[#6B4630]">
                        <th className="py-1.5 text-left font-extrabold">과목</th>
                        <th className="py-1.5 text-right font-extrabold">풀이 수</th>
                        <th className="py-1.5 text-right font-extrabold">정답률</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE3CC] font-bold text-[#2B2338]">
                      {SUBJECT_LIST.map((sub) => {
                        const solved = weeklyReport.solvedBySubject[sub.id];
                        const correct = weeklyReport.correctBySubject[sub.id];
                        const pct = solved > 0 ? Math.round((correct / solved) * 100) : 0;
                        return (
                          <tr key={sub.id}>
                            <td className="py-2 font-extrabold">{sub.label}</td>
                            <td className="py-2 text-right font-num">{solved}문제</td>
                            <td className="py-2 text-right font-num">{pct}%</td>
                          </tr>
                        );
                      })}
                      <tr className="bg-[#FFF8E7] font-extrabold">
                        <td className="py-2">전체 합계</td>
                        <td className="py-2 text-right font-num">{weeklyReport.totalSolved}문제</td>
                        <td className="py-2 text-right font-num">
                          {weeklyReport.firstTryAccuracyPct}%
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* 오답률 상위 취약 영역 최대 2개 + [집중 연습 켜기] 토글 */}
                <div className="cartoon-card-sm bg-white p-3 space-y-2">
                  <h4 className="text-xs font-extrabold text-[#2B2338]">
                    오답률 상위 취약 영역 (최대 2개)
                  </h4>
                  {!weeklyReport.weakAreas || weeklyReport.weakAreas.length === 0 ? (
                    <p className="text-[11px] font-bold text-[#6B5E80]">
                      최근 7일간 집계된 오답 영역이 아직 없어요. 문제를 풀면 자동으로 표시됩니다.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {weeklyReport.weakAreas.map((area) => {
                        const enabled = focusedWeakAreas.includes(area.areaKey);
                        return (
                          <div
                            key={area.areaKey}
                            className="rounded-xl bg-[#FFF8E7] border border-[#3D2314]/25 p-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-[#2B2338] truncate">
                                {area.label}
                              </div>
                              <div className="text-[11px] font-bold text-[#BE123C] font-num">
                                오답률 {area.wrongRatePct}% ({area.wrong}/{area.solved})
                              </div>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={enabled}
                              onClick={() => {
                                playClickSound();
                                toggleFocusedWeakArea(area.areaKey);
                                flashMsg(
                                  enabled
                                    ? `${area.label} 집중 연습을 껐어요.`
                                    : `${area.label} 집중 연습을 켰어요! 다음 세트에 더 자주 출제됩니다.`,
                                );
                              }}
                              className={`cartoon-btn px-2.5 py-1.5 text-[11px] font-extrabold shrink-0 ${
                                enabled
                                  ? 'bg-[#4ADE80] text-[#14532D]'
                                  : 'bg-white text-[#5C4F73]'
                              }`}
                            >
                              {enabled ? '집중 연습 켜짐' : '집중 연습 켜기'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <p className="text-[10px] font-bold text-[#7A6F8E]">
                    모든 학습 통계는 기기 내부에만 저장되며 외부 서버로 전송되지 않습니다.
                  </p>
                </div>
              </div>
            ) : (
              <>
            {/* 자녀 프로필 관리 (전환 / 추가 / 이름 수정) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-[#5C4F73] flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#7C3AED] stroke-[2.5]" />
                  <span>자녀 프로필 관리 (현재: {activeProfile.name})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setEditingProfileName(activeProfile.name);
                    setShowRenameForm((prev) => !prev);
                  }}
                  className="cartoon-btn bg-[#FFF8E7] text-[#5C4F73] px-2 py-0.5 text-[10px] font-extrabold flex items-center gap-1"
                >
                  <Pencil className="w-3 h-3 stroke-[2.5]" />
                  이름 수정
                </button>
              </div>

              <div className="cartoon-card-sm bg-white p-2.5 space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {profiles.map((prof) => {
                    const isActive = prof.id === activeProfileKey;
                    return (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={() => {
                          playClickSound();
                          switchProfile(prof.id);
                          setShowRenameForm(false);
                          flashMsg(`'${prof.name}' 프로필로 전환했어요.`);
                        }}
                        className={`cartoon-btn px-2.5 py-1 text-xs font-extrabold flex items-center gap-1 ${
                          isActive
                            ? 'bg-[#FFCE31] text-[#2B2338]'
                            : 'bg-[#FFF8E7] text-[#5C4F73]'
                        }`}
                      >
                        <span>{prof.name}</span>
                        {isActive && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </button>
                    );
                  })}
                </div>

                {showRenameForm && (
                  <form
                    onSubmit={handleRenameActiveProfile}
                    className="flex items-center gap-1.5 pt-1 border-t border-[#EFE3CC]"
                  >
                    <input
                      type="text"
                      maxLength={16}
                      value={editingProfileName}
                      onChange={(e) => setEditingProfileName(e.target.value)}
                      placeholder="새 프로필 이름"
                      aria-label="프로필 이름 수정"
                      className="flex-1 min-w-0 bg-[#FFF8E7] border-2 border-[#2B2338] rounded-xl px-2.5 py-1 text-xs font-extrabold text-[#2B2338]"
                    />
                    <button
                      type="submit"
                      className="cartoon-btn bg-[#4ADE80] text-[#2B2338] px-2.5 py-1 text-[11px] font-extrabold shrink-0"
                    >
                      저장
                    </button>
                  </form>
                )}

                <form
                  onSubmit={handleAddProfile}
                  className="flex items-center gap-1.5 pt-1 border-t border-[#EFE3CC]"
                >
                  <input
                    type="text"
                    maxLength={16}
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    placeholder="새 자녀 이름 추가 (예: Minji)"
                    aria-label="새 자녀 프로필 이름"
                    className="flex-1 min-w-0 bg-[#FFF8E7] border-2 border-[#2B2338] rounded-xl px-2.5 py-1 text-xs font-extrabold text-[#2B2338]"
                  />
                  <button
                    type="submit"
                    className="cartoon-btn bg-[#A78BFA] text-white px-2.5 py-1 text-[11px] font-extrabold flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[3]" />
                    추가
                  </button>
                </form>

                <p className="text-[10px] font-bold text-[#7A6F8E]">
                  각 프로필의 펫·별·방·장비·학습·오답·학년 설정이 완전히 분리 저장됩니다.
                </p>
              </div>
            </div>

            {/* 오늘의 학습 리포트 */}
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[#5C4F73] flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[#7C3AED] stroke-[2.5]" />
                <span>오늘의 학습 리포트 · {activeProfile.name} ({todayRecord.date})</span>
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

            {/* 최근 7일 주간 학습 리포트 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-[#5C4F73] flex items-center gap-1.5">
                  <CalendarDays className="w-4 h-4 text-[#0284C7] stroke-[2.5]" />
                  <span>최근 7일 주간 리포트 · {activeProfile.name}</span>
                </h3>
                <span className="text-[10px] font-bold text-[#7A6F8E] font-num">
                  {weeklyReport.startDate.slice(5)} ~ {weeklyReport.endDate.slice(5)}
                </span>
              </div>

              <div className="cartoon-card-sm bg-[#F8FAFC] p-2.5 space-y-2">
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  <div className="bg-white border-2 border-[#2B2338] rounded-xl p-2">
                    <div className="text-[10px] font-bold text-[#6B5E80]">공부한 날</div>
                    <div className="text-sm font-extrabold text-[#2B2338] font-num mt-0.5">
                      {weeklyReport.studyDays}일 / 7일
                    </div>
                  </div>
                  <div className="bg-white border-2 border-[#2B2338] rounded-xl p-2">
                    <div className="text-[10px] font-bold text-[#6B5E80]">첫 시도 정답률</div>
                    <div className="text-sm font-extrabold text-[#15803D] font-num mt-0.5">
                      {weeklyReport.firstTryAccuracyPct}%
                    </div>
                  </div>
                  <div className="bg-white border-2 border-[#2B2338] rounded-xl p-2">
                    <div className="text-[10px] font-bold text-[#6B5E80]">오답 복습 성공</div>
                    <div className="text-sm font-extrabold text-[#BE123C] font-num mt-0.5">
                      {weeklyReport.nextDayReviewCorrectCount}문제
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-center">
                  {SUBJECT_LIST.map((subj) => {
                    const solved = weeklyReport.solvedBySubject[subj.id];
                    const correct = weeklyReport.correctBySubject[subj.id];
                    const pct = solved > 0 ? Math.round((correct / solved) * 100) : 0;
                    return (
                      <div
                        key={subj.id}
                        className="bg-[#FFFDF5] border border-[#D8CEBE] rounded-xl px-2 py-1.5"
                      >
                        <div className="text-[10px] font-extrabold text-[#5C4F73]">
                          {subj.label}
                        </div>
                        <div className="text-xs font-extrabold text-[#2B2338] font-num">
                          {solved}문제
                        </div>
                        <div className="text-[9px] font-bold text-[#7A6F8E] font-num">
                          정답 {pct}%
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 과목별 기본 난이도 고정 */}
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[#5C4F73]">
                {activeProfile.name} 과목별 기본 난이도 고정 (프로필별 저장)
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

            {/* 선택형 4자리 PIN 잠금 토글 (기본값: 구구단 인증 유지) */}
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold text-[#5C4F73] flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-[#7C3AED] stroke-[2.5]" />
                <span>학부모 잠금 방식</span>
              </h3>
              <div className="cartoon-card-sm bg-white p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-[#2B2338]">
                      선택형 4자리 PIN 잠금
                    </div>
                    <div className="text-[10px] font-bold text-[#6B5E80]">
                      {isPinLockActive
                        ? 'PIN 잠금 사용 중 (끄면 구구단 인증)'
                        : '기본 구구단 인증 사용 중'}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isPinLockActive}
                    onClick={handleTogglePin}
                    className={`cartoon-btn px-3 py-1 text-[11px] font-extrabold shrink-0 ${
                      isPinLockActive
                        ? 'bg-[#4ADE80] text-[#2B2338]'
                        : 'bg-[#F3EFE6] text-[#5C4F73]'
                    }`}
                  >
                    {isPinLockActive ? '켜짐' : '꺼짐'}
                  </button>
                </div>

                {(showPinEditor || isPinLockActive) && (
                  <form onSubmit={handleSavePin} className="flex items-center gap-1.5 pt-1 border-t border-[#EFE3CC]">
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={pinDraft}
                      onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder={isPinLockActive ? '새 4자리 PIN 변경' : '4자리 숫자 입력'}
                      aria-label="새 4자리 PIN 입력"
                      className="flex-1 min-w-0 bg-[#FFF8E7] border-2 border-[#2B2338] rounded-xl px-2.5 py-1.5 text-xs font-extrabold text-[#2B2338]"
                    />
                    <button
                      type="submit"
                      className="cartoon-btn bg-[#A78BFA] text-white px-3 py-1.5 text-[11px] font-extrabold shrink-0"
                    >
                      PIN 저장
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* 저장·클라우드 백업 상태, 충돌 해결 및 수동 JSON 내보내기/가져오기 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-[#5C4F73] flex items-center gap-1.5">
                  <Cloud className="w-4 h-4 text-[#0284C7] stroke-[2.5]" />
                  <span>데이터 백업 및 복원</span>
                </h3>
                <span className={`cartoon-badge px-2 py-0.5 text-[10px] font-extrabold ${backupBadge.cls}`}>
                  {backupBadge.label}
                </span>
              </div>

              <div className="cartoon-card-sm bg-white p-2.5 space-y-2">
                {!isSupabaseConfigured ? (
                  <div className="rounded-xl bg-[#DCFCE7] border border-[#16A34A]/50 px-2.5 py-2 flex items-start gap-2 text-[10.5px] font-extrabold text-[#14532D] leading-snug">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D] stroke-[2.5]" />
                    <span>
                      기기 내 안전 저장 모드 (외부 서버 전송 없음 · Google Play 가족 정책 준수)
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-[#6B5E80]">
                      <span className="truncate">
                        마지막 클라우드 백업: {formatKoreanTime(lastCloudBackupAt)}
                      </span>
                      <button
                        type="button"
                        disabled={isSyncBusy}
                        onClick={handleManualSync}
                        className="cartoon-btn bg-[#E0F2FE] text-[#0369A1] px-2 py-1 text-[10px] font-extrabold flex items-center gap-1 shrink-0"
                      >
                        <RefreshCw className={`w-3 h-3 ${isSyncBusy || isBackupSyncing ? 'animate-spin' : ''}`} />
                        동기화 재시도
                      </button>
                    </div>

                    {/* 충돌 감지 시 3가지 복원 선택지 */}
                    {backupConflict && (
                      <div className="rounded-xl bg-[#FFE4E6] border-2 border-[#BE123C] p-2.5 space-y-2">
                        <div className="flex items-start gap-1.5 text-[11px] font-extrabold text-[#881337]">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>
                            서버에 더 최신 백업({formatKoreanTime(backupConflict.remoteUpdatedAt)})이 있어요. 덮어쓰지 않고 보관 중입니다.
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          <button
                            type="button"
                            disabled={isSyncBusy}
                            onClick={() => handleResolveConflict('keep-local')}
                            className="cartoon-btn bg-[#FFCE31] text-[#2B2338] py-1.5 text-[10px] font-extrabold"
                          >
                            로컬 유지
                          </button>
                          <button
                            type="button"
                            disabled={isSyncBusy}
                            onClick={() => handleResolveConflict('use-server')}
                            className="cartoon-btn bg-[#4CC9F0] text-[#2B2338] py-1.5 text-[10px] font-extrabold"
                          >
                            서버 복원
                          </button>
                          <button
                            type="button"
                            disabled={isSyncBusy || !backupConflict.previousState}
                            onClick={() => handleResolveConflict('restore-previous')}
                            className={`cartoon-btn py-1.5 text-[10px] font-extrabold ${
                              backupConflict.previousState
                                ? 'bg-white text-[#2B2338]'
                                : 'bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed'
                            }`}
                          >
                            이전 지점
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* 수동 JSON 백업/복원 + (클라우드 모드 전용) 직전 복원 지점 불러오기 */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={handleExport}
                    className="cartoon-btn bg-[#4CC9F0] text-[#2B2338] py-1.5 text-[11px] font-extrabold flex items-center justify-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5 stroke-[2.5]" />
                    JSON 내보내기
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="cartoon-btn bg-[#FFF8E7] text-[#2B2338] py-1.5 text-[11px] font-extrabold flex items-center justify-center gap-1"
                  >
                    <Upload className="w-3.5 h-3.5 stroke-[2.5]" />
                    JSON 가져오기
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                </div>

                {isSupabaseConfigured && (
                  <button
                    type="button"
                    disabled={isSyncBusy}
                    onClick={handleRestorePreviousPoint}
                    className="cartoon-btn w-full bg-[#F3EFE6] text-[#5C4F73] py-1.5 text-[11px] font-extrabold flex items-center justify-center gap-1"
                  >
                    <History className="w-3.5 h-3.5 stroke-[2.5]" />
                    직전 클라우드 복원 지점 불러오기
                  </button>
                )}
              </div>
            </div>

            {/* 개인정보처리방침 · 튜토리얼 다시 보기 · 전체 데이터 초기화 */}
            <div className="space-y-2">
              <button
                type="button"
                data-testid="parent-privacy-btn"
                onClick={() => {
                  playClickSound();
                  setShowPrivacyModal(true);
                }}
                className="cartoon-btn w-full bg-[#FFFDF7] text-[#3D2314] py-2 text-xs font-extrabold flex items-center justify-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 stroke-[2.5] text-[#7C3AED]" />
                개인정보처리방침 보기
              </button>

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

            {/* 개발 환경 전용 테스트 도구 (프로덕션 빌드에서는 치트 코드 포함 완전 격리·제거됨) */}
            {import.meta.env.DEV && devGrantTestStars && devUnlockStages && redeemBonusCode && (
              <details className="cartoon-card-sm bg-[#FFF8E7] px-3 py-2 space-y-2">
                <summary className="text-[11px] font-extrabold text-[#6B5E80] cursor-pointer flex items-center justify-between list-none">
                  <span>[개발 전용 테스트 도구] 검증용 치트 열기</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </summary>
                <div className="grid grid-cols-2 gap-2 mt-2">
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
                <form
                  onSubmit={handleRedeemBonusCode}
                  className="flex items-center gap-1.5 pt-1"
                >
                  <Gift className="w-4 h-4 text-[#EC4899] shrink-0" />
                  <input
                    type="text"
                    value={bonusCodeInput}
                    onChange={(e) => setBonusCodeInput(e.target.value)}
                    placeholder="개발 전용 보너스 코드"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    className="flex-1 min-w-0 bg-white border-2 border-[#2B2338] rounded-xl px-2 py-1 text-[11px] font-extrabold text-[#2B2338]"
                  />
                  <button
                    type="submit"
                    className="cartoon-btn bg-[#FFCE31] text-[#2B2338] px-2.5 py-1 text-[11px] font-extrabold shrink-0"
                  >
                    확인
                  </button>
                </form>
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
              </>
            )}
          </div>
        )}
      </div>

      {/* 앱 내 개인정보처리방침 전문 열람 모달 (외부 브라우저 이탈 없음) */}
      {showPrivacyModal && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#2B2338]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-policy-modal-title"
          onClick={() => {
            playClickSound();
            setShowPrivacyModal(false);
          }}
        >
          <div
            className="game-modal-frame w-full max-w-sm max-h-[84dvh] flex flex-col overflow-hidden animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="game-modal-header flex items-center justify-between bg-gradient-to-r from-[#52E082] to-[#34D399] px-4 py-3 text-[#2B180E] shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-5 h-5 stroke-[2.5] shrink-0" />
                <h2 id="privacy-policy-modal-title" className="text-sm font-extrabold font-display truncate">
                  개인정보처리방침
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setShowPrivacyModal(false);
                }}
                aria-label="개인정보처리방침 닫기"
                className="game-btn game-btn-secondary w-8 h-8 min-h-[32px] rounded-xl p-0 shrink-0"
              >
                <X className="w-4 h-4 stroke-[3]" />
              </button>
            </div>

            <div className="p-3.5 overflow-y-auto space-y-2.5 text-left">
              <div className="rounded-xl bg-[#DCFCE7] border border-[#16A34A]/50 p-2.5 space-y-1">
                <div className="text-xs font-extrabold text-[#14532D]">{PRIVACY_APP_NAME}</div>
                <div className="text-[10.5px] font-bold text-[#166534]">
                  시행일: {PRIVACY_EFFECTIVE_DATE} · 개인정보 무수집 원칙
                </div>
              </div>

              {PRIVACY_POLICY_SECTIONS.map((sec) => (
                <div key={sec.title} className="cartoon-card-sm bg-[#FFFDF7] p-2.5 space-y-1">
                  <h3 className="text-[11.5px] font-extrabold text-[#2B180E]">{sec.title}</h3>
                  {sec.body.map((paragraph, idx) => (
                    <p key={idx} className="text-[10.5px] font-bold text-[#5C4636] leading-relaxed">
                      {paragraph}
                    </p>
                  ))}
                </div>
              ))}

              <div className="cartoon-card-sm bg-[#FFF8E7] p-2.5 space-y-1">
                <h3 className="text-[11.5px] font-extrabold text-[#2B180E]">6. 보호자 문의처</h3>
                <p className="text-[10.5px] font-bold text-[#5C4636] leading-relaxed">
                  개인정보 보호 및 가족 정책과 관련된 문의는 아래 이메일로 연락해 주세요.
                </p>
                <div className="rounded-lg bg-white border border-[#3D2314]/30 px-2.5 py-1.5 text-[11px] font-extrabold text-[#3D2314] select-all">
                  {getSupportEmail()}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setShowPrivacyModal(false);
                }}
                className="game-btn game-btn-mint w-full py-2 text-xs font-extrabold"
              >
                확인했어요
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
