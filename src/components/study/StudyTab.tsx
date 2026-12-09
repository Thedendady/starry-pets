import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Home,
  Languages,
  Lock,
  Play,
  RotateCcw,
  Snail,
  Sparkles,
  Star,
  Swords,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  buildQuizSet,
  countUniqueSolvedInStage,
  getQuestionById,
  shuffleArray,
} from '../../data/quizzes';
import {
  DAILY_NEXT_DAY_REVIEW_STAR_CAP,
  NEXT_DAY_REVIEW_BONUS_PER_CORRECT,
  STUDY_PET_EXP_PER_CORRECT,
  STUDY_SET_COMPLETE_BONUS,
  STUDY_STARS_PER_CORRECT,
  useGameStore,
} from '../../store/useGameStore';
import type {
  ActiveQuizSession,
  StudyGradeLevel,
  StudySubject,
} from '../../types/game';
import { STUDY_GRADE_LABELS, type QuizQuestion } from '../../types/quiz';
import {
  playClickSound,
  playCorrectSound,
  playQuizCompleteSound,
  playWrongSound,
} from '../../utils/sound';
import { quizSpeech } from '../../data/englishSpeech';
import { speakEnglish, speakText, stopSpeech } from '../../utils/tts';
import { QuizInput } from './QuizInput';
import { QuizMultiple } from './QuizMultiple';
import { QuizOrder } from './QuizOrder';
import { PetIllustration } from '../room/PetIllustration';

const COMBO_CHEER_LINES = [
  '와! 별빛이 반짝반짝! 정말 잘한다!',
  '대단해! 연속 정답 최고야!',
  '우와~ 척척 박사님 같아!',
];

const WRONG_ENCOURAGE_LINES = [
  '괜찮아! 다시 풀면 꼭 맞힐 수 있어!',
  '조금 아쉽지만 금방 기억할 수 있어! 힘내!',
  '틀려도 괜찮아! 복습에서 꼭 별을 따자!',
];

type StudyPhase = 'setup' | 'playing' | 'review_intro' | 'review' | 'complete';

const SUBJECT_META: {
  id: StudySubject;
  label: string;
  desc: string;
  bg: string;
  icon: typeof BookOpen;
}[] = [
  {
    id: 'english',
    label: '영어',
    desc: '파닉스·단어·회화·영문법',
    bg: 'bg-[#4CC9F0]',
    icon: Languages,
  },
  {
    id: 'math',
    label: '수학',
    desc: '수 세기·연산·시계·도형',
    bg: 'bg-[#FFCE31]',
    icon: Calculator,
  },
  {
    id: 'korean',
    label: '한글',
    desc: '자모음·맞춤법·속담·문해력',
    bg: 'bg-[#FF6B9D]',
    icon: BookOpen,
  },
];

const GRADE_LEVELS: StudyGradeLevel[] = [1, 2, 3, 4, 5, 6];
const STARS_PER_CORRECT = STUDY_STARS_PER_CORRECT;
const SET_COMPLETE_BONUS = STUDY_SET_COMPLETE_BONUS;

interface FeedbackState {
  isCorrect: boolean;
  answerText: string;
  explanation: string;
  grantedStars?: number;
  cappedOut?: boolean;
}

function generateQuizSessionId(prefix: 'std' | 'rev'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function hydrateQuestionsFromIds(ids: string[]): QuizQuestion[] {
  const out: QuizQuestion[] = [];
  for (const id of ids) {
    const q = getQuestionById(id);
    if (q) {
      out.push({
        ...q,
        choices: q.choices ? shuffleArray(q.choices) : undefined,
        orderWords: q.orderWords ? shuffleArray(q.orderWords) : undefined,
      });
    }
  }
  return out;
}

/** 학습(퀴즈) 탭: 시작 화면 -> 10문제 풀이 -> 오답 복습 루프 -> 완료 보상 화면 */
export function StudyTab() {
  const fixedGradeBySubject = useGameStore(
    (s) => s.parentSettings.fixedGradeBySubject,
  );
  const todayRecord = useGameStore((s) => s.getTodayRecord());
  const solvedQuestionIds = useGameStore((s) => s.solvedQuestionIds);
  const highScoreStreakByKey = useGameStore((s) => s.highScoreStreakByKey);
  const activeQuizSession = useGameStore((s) => s.activeQuizSession);
  const wrongHistory = useGameStore((s) => s.wrongHistory);
  const dailyRecords = useGameStore((s) => s.dailyRecords);
  const activeProfileKey = useGameStore((s) => s.activeProfileKey);
  const currentPet = useGameStore((s) => s.getCurrentPet());
  const recordQuizAnswer = useGameStore((s) => s.recordQuizAnswer);
  const recordStudySession = useGameStore((s) => s.recordStudySession);
  const saveActiveQuizSession = useGameStore((s) => s.saveActiveQuizSession);
  const recordWrongQuestion = useGameStore((s) => s.recordWrongQuestion);
  const getDueNextDayReviewItems = useGameStore((s) => s.getDueNextDayReviewItems);
  const getRemainingNextDayReviewStars = useGameStore(
    (s) => s.getRemainingNextDayReviewStars,
  );
  const completeNextDayReviewAnswer = useGameStore(
    (s) => s.completeNextDayReviewAnswer,
  );
  const finishNextDayReviewSession = useGameStore(
    (s) => s.finishNextDayReviewSession,
  );
  const addPetExp = useGameStore((s) => s.addPetExp);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const setQuizInProgress = useGameStore((s) => s.setQuizInProgress);
  const applyPendingAppUpdateIfSafe = useGameStore((s) => s.applyPendingAppUpdateIfSafe);

  const [subject, setSubject] = useState<StudySubject>('english');
  const [selectedGrade, setSelectedGrade] = useState<StudyGradeLevel>(1);
  const [phase, setPhase] = useState<StudyPhase>('setup');
  const [sessionMode, setSessionMode] = useState<'standard' | 'next_day_review'>('standard');
  const [sessionId, setSessionId] = useState<string>('');
  const [sessionStartedAt, setSessionStartedAt] = useState<string>('');
  const [answerLogs, setAnswerLogs] = useState<
    { questionId: string; isCorrect: boolean; isReview: boolean }[]
  >([]);

  // 퀴즈 세션 상태
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [initialSetIds, setInitialSetIds] = useState<string[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [wrongQueue, setWrongQueue] = useState<QuizQuestion[]>([]);
  const [firstTryCorrectCount, setFirstTryCorrectCount] = useState(0);
  const [earnedQuestionStars, setEarnedQuestionStars] = useState(0);
  const [reviewCappedNotice, setReviewCappedNotice] = useState(false);
  const [showPromoteModal, setShowPromoteModal] = useState(false);

  // 프로필이 전환되면 현재 화면을 setup으로 안전 복귀 (타 프로필 퀴즈 상태 혼입 방지)
  useEffect(() => {
    stopSpeech();
    setPhase('setup');
    setFeedback(null);
    setSelectedChoice(null);
    setSessionCombo(0);
  }, [activeProfileKey]);

  // 현재 문제 인터랙션 상태
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [starBurstKey, setStarBurstKey] = useState(0);
  const [sessionCombo, setSessionCombo] = useState(0);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  /** 모바일 자동 재생 차단 시 '눌러서 듣기' 펄스 힌트 표시 */
  const [audioBlockedHint, setAudioBlockedHint] = useState(false);

  // 퀴즈 풀이 도중에는 PWA 서비스 워커 자동 새로고침을 보류하도록 진행 상태 동기화
  useEffect(() => {
    const active = phase === 'playing' || phase === 'review_intro' || phase === 'review';
    setQuizInProgress(active);
    return () => {
      setQuizInProgress(false);
    };
  }, [phase, setQuizInProgress]);

  // 모바일 OS 가상 키보드 열림 감지 (visualViewport 기반 초압축 대응)
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const handleResize = () => {
      const open = vv.height < window.innerHeight * 0.78;
      setIsKeyboardOpen(open);
    };
    vv.addEventListener('resize', handleResize);
    handleResize();
    return () => vv.removeEventListener('resize', handleResize);
  }, []);

  const lockedGrade = fixedGradeBySubject[subject];
  const effectiveGrade: StudyGradeLevel = lockedGrade ?? selectedGrade;

  const currentQuestion =
    phase === 'playing' || phase === 'review' ? questions[currentIdx] : undefined;

  const autoTimer = useRef<number | undefined>(undefined);
  const feedbackCardRef = useRef<HTMLDivElement | null>(null);
  const graded = Boolean(feedback);

  // 채점 피드백 카드가 뜨면 모바일 화면에서도 [다음 문제] 버튼이 잘리지 않도록 자연스럽게 스크롤 확보
  useEffect(() => {
    if (!feedback) return;
    const raf = window.requestAnimationFrame(() => {
      feedbackCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [feedback]);
  const clip = quizSpeech(currentQuestion, graded);
  const speechText = clip?.text;
  const speechKey = clip?.key;
  const speechLang = clip?.lang;
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  useEffect(() => {
    setAudioBlockedHint(false);
    if (soundEnabled && speechText && (!graded || currentQuestion?.subject === 'english')) {
      autoTimer.current = window.setTimeout(() => {
        speakText(speechText, speechLang, 1, speechKey, {
          isAutoPlay: true,
          onAutoPlayBlocked: () => setAudioBlockedHint(true),
        });
      }, 180);
    }
    return () => {
      window.clearTimeout(autoTimer.current);
      stopSpeech();
    };
  }, [currentQuestion?.id, currentQuestion?.subject, graded, phase, speechText, speechKey, speechLang, soundEnabled]);

  const listen = (rate: number) => {
    if (!clip) return;
    window.clearTimeout(autoTimer.current);
    setAudioBlockedHint(false);
    if (clip.lang === 'en-US') {
      speakEnglish(clip.text, rate, clip.key);
    } else {
      speakText(clip.text, clip.lang, rate, clip.key);
    }
  };

  const persistSessionSnapshot = (snap: ActiveQuizSession) => {
    saveActiveQuizSession(snap);
  };

  const startQuizSet = () => {
    playClickSound();
    stopSpeech();
    const set10 = buildQuizSet(subject, effectiveGrade, solvedQuestionIds, 10);
    const newSessionId = generateQuizSessionId('std');
    const startedAt = new Date().toISOString();
    const ids = set10.map((q) => q.id);
    setSessionMode('standard');
    setSessionId(newSessionId);
    setSessionStartedAt(startedAt);
    setAnswerLogs([]);
    setQuestions(set10);
    setInitialSetIds(ids);
    setCurrentIdx(0);
    setWrongQueue([]);
    setFirstTryCorrectCount(0);
    setEarnedQuestionStars(0);
    setReviewCappedNotice(false);
    setSelectedChoice(null);
    setFeedback(null);
    setSessionCombo(0);
    setShowPromoteModal(false);
    setPhase('playing');

    persistSessionSnapshot({
      sessionId: newSessionId,
      mode: 'standard',
      subject,
      grade: effectiveGrade,
      phase: 'playing',
      questionIds: ids,
      initialSetIds: ids,
      currentIdx: 0,
      wrongQueueIds: [],
      answerLogs: [],
      firstTryCorrectCount: 0,
      earnedQuestionStars: 0,
      startedAt,
    });
  };

  const startNextDayReviewSet = () => {
    const dueItems = getDueNextDayReviewItems();
    const loaded = hydrateQuestionsFromIds(dueItems.map((i) => i.questionId));
    if (loaded.length === 0) return;

    playClickSound();
    stopSpeech();
    const newSessionId = generateQuizSessionId('rev');
    const startedAt = new Date().toISOString();
    const ids = loaded.map((q) => q.id);
    const leadSubject = loaded[0].subject;
    const leadGrade = loaded[0].grade;

    setSessionMode('next_day_review');
    setSubject(leadSubject);
    setSelectedGrade(leadGrade);
    setSessionId(newSessionId);
    setSessionStartedAt(startedAt);
    setAnswerLogs([]);
    setQuestions(loaded);
    setInitialSetIds(ids);
    setCurrentIdx(0);
    setWrongQueue([]);
    setFirstTryCorrectCount(0);
    setEarnedQuestionStars(0);
    setReviewCappedNotice(false);
    setSelectedChoice(null);
    setFeedback(null);
    setSessionCombo(0);
    setShowPromoteModal(false);
    setPhase('playing');

    persistSessionSnapshot({
      sessionId: newSessionId,
      mode: 'next_day_review',
      subject: leadSubject,
      grade: leadGrade,
      phase: 'playing',
      questionIds: ids,
      initialSetIds: ids,
      currentIdx: 0,
      wrongQueueIds: [],
      answerLogs: [],
      firstTryCorrectCount: 0,
      earnedQuestionStars: 0,
      startedAt,
    });
  };

  const resumeSavedSession = () => {
    if (!activeQuizSession) return;
    const restoredQuestions = hydrateQuestionsFromIds(activeQuizSession.questionIds);
    const restoredWrong = hydrateQuestionsFromIds(activeQuizSession.wrongQueueIds);
    if (restoredQuestions.length === 0 && restoredWrong.length === 0) {
      saveActiveQuizSession(null);
      return;
    }

    playClickSound();
    stopSpeech();
    setSessionMode(activeQuizSession.mode);
    setSubject(activeQuizSession.subject);
    setSelectedGrade(activeQuizSession.grade);
    setSessionId(activeQuizSession.sessionId);
    setSessionStartedAt(activeQuizSession.startedAt);
    setAnswerLogs(activeQuizSession.answerLogs ?? []);
    setQuestions(restoredQuestions);
    setInitialSetIds(activeQuizSession.initialSetIds);
    setWrongQueue(restoredWrong);
    setFirstTryCorrectCount(activeQuizSession.firstTryCorrectCount);
    setEarnedQuestionStars(activeQuizSession.earnedQuestionStars);
    setReviewCappedNotice(false);
    setSelectedChoice(null);
    setFeedback(null);
    setSessionCombo(0);
    setShowPromoteModal(false);

    if (activeQuizSession.phase === 'review_intro') {
      setCurrentIdx(0);
      setPhase('review_intro');
      return;
    }

    const safeIdx = Math.min(
      Math.max(0, activeQuizSession.currentIdx),
      Math.max(0, restoredQuestions.length - 1),
    );
    setCurrentIdx(safeIdx);
    setPhase(activeQuizSession.phase);
  };

  const discardSavedSession = () => {
    playClickSound();
    saveActiveQuizSession(null);
  };

  const finishSession = (finalQuestionStars: number, finalFirstCorrect: number) => {
    stopSpeech();
    playQuizCompleteSound();
    if (sessionMode === 'next_day_review') {
      finishNextDayReviewSession(sessionId);
      setPhase('complete');
      return;
    }
    const totalStars = finalQuestionStars + SET_COMPLETE_BONUS;
    const res = recordStudySession(
      subject,
      effectiveGrade,
      initialSetIds,
      finalFirstCorrect,
      totalStars,
      sessionId || undefined,
    );
    if (res.recommendNextGrade && lockedGrade === null) {
      setShowPromoteModal(true);
    }
    setPhase('complete');
  };

  const handleAnswerEvaluated = (isCorrect: boolean, pickedText?: string) => {
    if (!currentQuestion || feedback) return;

    if (pickedText !== undefined) {
      setSelectedChoice(pickedText);
    }

    const isReviewPhase = phase === 'review';
    const alreadyLogged = answerLogs.some(
      (log) => log.questionId === currentQuestion.id && log.isReview === isReviewPhase,
    );
    const nextLogs = alreadyLogged
      ? answerLogs
      : [
          ...answerLogs,
          { questionId: currentQuestion.id, isCorrect, isReview: isReviewPhase },
        ];
    setAnswerLogs(nextLogs);

    let nextEarnedStars = earnedQuestionStars;
    let nextFirstCorrect = firstTryCorrectCount;
    let nextWrongQueue = wrongQueue;
    let grantedStarsForFeedback: number | undefined;
    let cappedOutForFeedback = false;

    if (sessionMode === 'next_day_review') {
      // 다음 날 오답 복습 모드: 정답 시 일일 30★ 상한 내 보너스 별 지급 & 복습 완료 마킹
      if (isCorrect) {
        playCorrectSound();
        setStarBurstKey((k) => k + 1);
        if (!alreadyLogged) {
          const reward = completeNextDayReviewAnswer(currentQuestion.id);
          grantedStarsForFeedback = reward.starsGranted;
          cappedOutForFeedback = reward.cappedOut;
          if (reward.cappedOut) setReviewCappedNotice(true);
          nextEarnedStars = earnedQuestionStars + reward.starsGranted;
          setEarnedQuestionStars(nextEarnedStars);
          addPetExp(STUDY_PET_EXP_PER_CORRECT);
          if (phase === 'playing') {
            nextFirstCorrect = firstTryCorrectCount + 1;
            setFirstTryCorrectCount(nextFirstCorrect);
          }
        }
      } else {
        playWrongSound();
        nextWrongQueue = wrongQueue.some((q) => q.id === currentQuestion.id)
          ? wrongQueue
          : [...wrongQueue, currentQuestion];
        setWrongQueue(nextWrongQueue);
      }
    } else {
      // 일반 10문제 세트 모드
      if (!alreadyLogged) {
        recordQuizAnswer(isCorrect, isReviewPhase);
      }

      if (isCorrect) {
        playCorrectSound();
        setStarBurstKey((k) => k + 1);
        if (!alreadyLogged) {
          nextEarnedStars = earnedQuestionStars + STARS_PER_CORRECT;
          setEarnedQuestionStars(nextEarnedStars);
          // 학습 1문제 정답마다 현재 대표 펫에게 학습 EXP(+8) 직접 누적
          addPetExp(STUDY_PET_EXP_PER_CORRECT);
          if (phase === 'playing') {
            nextFirstCorrect = firstTryCorrectCount + 1;
            setFirstTryCorrectCount(nextFirstCorrect);
          }
        }
      } else {
        playWrongSound();
        // 1차 시도 오답은 다음 날 오답 복습 큐에도 기록
        if (phase === 'playing') {
          recordWrongQuestion(currentQuestion.id, currentQuestion.subject);
        }
        // 오답은 세트 내 복습 큐에 추가 (중복 방지)
        nextWrongQueue = wrongQueue.some((q) => q.id === currentQuestion.id)
          ? wrongQueue
          : [...wrongQueue, currentQuestion];
        setWrongQueue(nextWrongQueue);
      }
    }

    // 새로고침·종료 후에도 현재 진행 상태를 안전하게 이어할 수 있도록 즉시 스냅샷 저장
    const isLastInList = currentIdx + 1 >= questions.length;
    const savedPhase: ActiveQuizSession['phase'] =
      isLastInList && phase === 'playing' && nextWrongQueue.length > 0
        ? 'review_intro'
        : phase === 'review'
          ? 'review'
          : 'playing';
    const savedIdx = isLastInList ? currentIdx : currentIdx + 1;

    if (sessionId) {
      persistSessionSnapshot({
        sessionId,
        mode: sessionMode,
        subject,
        grade: effectiveGrade,
        phase: savedPhase,
        questionIds: questions.map((q) => q.id),
        initialSetIds,
        currentIdx: savedIdx,
        wrongQueueIds: nextWrongQueue.map((q) => q.id),
        answerLogs: nextLogs,
        firstTryCorrectCount: nextFirstCorrect,
        earnedQuestionStars: nextEarnedStars,
        startedAt: sessionStartedAt || new Date().toISOString(),
      });
    }

    setSessionCombo((prev) => (isCorrect ? prev + 1 : 0));

    setFeedback({
      isCorrect,
      answerText: currentQuestion.answer,
      explanation: currentQuestion.explanation,
      grantedStars: grantedStarsForFeedback,
      cappedOut: cappedOutForFeedback,
    });
  };

  const handleNextQuestion = () => {
    playClickSound();
    stopSpeech();

    const isLastInList = currentIdx + 1 >= questions.length;
    setSelectedChoice(null);
    setFeedback(null);

    if (!isLastInList) {
      const nextIdx = currentIdx + 1;
      setCurrentIdx(nextIdx);
      if (sessionId) {
        persistSessionSnapshot({
          sessionId,
          mode: sessionMode,
          subject,
          grade: effectiveGrade,
          phase: phase === 'review' ? 'review' : 'playing',
          questionIds: questions.map((q) => q.id),
          initialSetIds,
          currentIdx: nextIdx,
          wrongQueueIds: wrongQueue.map((q) => q.id),
          answerLogs,
          firstTryCorrectCount,
          earnedQuestionStars,
          startedAt: sessionStartedAt || new Date().toISOString(),
        });
      }
      return;
    }

    // 1차 문제 목록 완료 시
    if (phase === 'playing') {
      if (wrongQueue.length > 0) {
        setPhase('review_intro');
        if (sessionId) {
          persistSessionSnapshot({
            sessionId,
            mode: sessionMode,
            subject,
            grade: effectiveGrade,
            phase: 'review_intro',
            questionIds: questions.map((q) => q.id),
            initialSetIds,
            currentIdx: 0,
            wrongQueueIds: wrongQueue.map((q) => q.id),
            answerLogs,
            firstTryCorrectCount,
            earnedQuestionStars,
            startedAt: sessionStartedAt || new Date().toISOString(),
          });
        }
      } else {
        finishSession(earnedQuestionStars, firstTryCorrectCount);
      }
      return;
    }

    // 복습 라운드 완료 시
    if (phase === 'review') {
      if (wrongQueue.length > 0) {
        // 복습에서도 틀린 문제가 남아 있다면 다시 복습
        const retryQuestions = wrongQueue.map((q) => ({
          ...q,
          choices: q.choices ? shuffleArray(q.choices) : undefined,
          orderWords: q.orderWords ? shuffleArray(q.orderWords) : undefined,
        }));
        setQuestions(retryQuestions);
        setWrongQueue([]);
        setCurrentIdx(0);
        if (sessionId) {
          persistSessionSnapshot({
            sessionId,
            mode: sessionMode,
            subject,
            grade: effectiveGrade,
            phase: 'review',
            questionIds: retryQuestions.map((q) => q.id),
            initialSetIds,
            currentIdx: 0,
            wrongQueueIds: [],
            answerLogs,
            firstTryCorrectCount,
            earnedQuestionStars,
            startedAt: sessionStartedAt || new Date().toISOString(),
          });
        }
      } else {
        finishSession(earnedQuestionStars, firstTryCorrectCount);
      }
    }
  };

  const startReviewLoop = () => {
    playClickSound();
    const reviewQuestions = wrongQueue.map((q) => ({
      ...q,
      choices: q.choices ? shuffleArray(q.choices) : undefined,
      orderWords: q.orderWords ? shuffleArray(q.orderWords) : undefined,
    }));
    setQuestions(reviewQuestions);
    setWrongQueue([]);
    setCurrentIdx(0);
    setSelectedChoice(null);
    setFeedback(null);
    setPhase('review');
    if (sessionId) {
      persistSessionSnapshot({
        sessionId,
        mode: sessionMode,
        subject,
        grade: effectiveGrade,
        phase: 'review',
        questionIds: reviewQuestions.map((q) => q.id),
        initialSetIds,
        currentIdx: 0,
        wrongQueueIds: [],
        answerLogs,
        firstTryCorrectCount,
        earnedQuestionStars,
        startedAt: sessionStartedAt || new Date().toISOString(),
      });
    }
  };

  const exitToSetup = () => {
    playClickSound();
    stopSpeech();
    setQuizInProgress(false);
    setPhase('setup');
    setFeedback(null);
    setSelectedChoice(null);
    setSessionCombo(0);
    applyPendingAppUpdateIfSafe();
  };

  // ==================== 1. 시작 화면 (과목 및 1~6단계 선택) ====================
  if (phase === 'setup') {
    const activeSubjectMeta = SUBJECT_META.find((m) => m.id === subject)!;
    const todayStat = todayRecord.study[subject];
    // wrongHistory / dailyRecords 구독을 통해 날짜 변경 및 복습 완료 시 자동 갱신
    void wrongHistory;
    void dailyRecords;
    const dueReviewItems = getDueNextDayReviewItems();
    const remainingReviewStars = getRemainingNextDayReviewStars();
    const resumeSubjectLabel = activeQuizSession
      ? SUBJECT_META.find((m) => m.id === activeQuizSession.subject)?.label ?? '학습'
      : '';

    return (
      <section className="p-3.5 space-y-3.5">
        {/* 상단 배너 */}
        <div className="cartoon-card bg-gradient-to-r from-[#7CE0FF] via-[#4CC9F0] to-[#3ABAE3] p-3.5 text-[#3D2314]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold font-display">
                별 모으기 퀴즈 학습
              </h2>
              <p className="text-xs font-bold text-[#14394A] mt-0.5">
                1문제 +{STARS_PER_CORRECT}★ · 완주 +{SET_COMPLETE_BONUS}★ (총 60★) · 펫 +{STUDY_PET_EXP_PER_CORRECT} EXP
              </p>
            </div>
            <div className="game-hud-pill px-2.5 py-1 text-xs font-extrabold shrink-0 font-num">
              오늘 {todayStat.solved}문제
            </div>
          </div>
        </div>

        {/* 진행 중 퀴즈 이어 풀기 카드 */}
        {activeQuizSession && (
          <div className="cartoon-card bg-[#FFF3B0] p-3 space-y-2 border-[3px] border-[#3D2314]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-[#92400E]">
                  📌 풀던 문제가 저장되어 있어요!
                </div>
                <div className="text-[11px] font-bold text-[#3D2314] mt-0.5">
                  {activeQuizSession.mode === 'next_day_review'
                    ? '어제 틀린 문제 복습'
                    : `${resumeSubjectLabel} · ${STUDY_GRADE_LABELS[activeQuizSession.grade].short}`}{' '}
                  ({Math.min(activeQuizSession.currentIdx + 1, activeQuizSession.questionIds.length)} /{' '}
                  {activeQuizSession.questionIds.length}문제 · +{activeQuizSession.earnedQuestionStars}★ 누적)
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={resumeSavedSession}
                className="game-btn game-btn-mint py-2 text-xs"
              >
                이어 풀기 ▶
              </button>
              <button
                type="button"
                onClick={discardSavedSession}
                className="game-btn game-btn-secondary text-[#6B5E80] py-2 text-xs"
              >
                처음부터 다시
              </button>
            </div>
          </div>
        )}

        {/* 어제(이전 날짜) 틀린 문제 최대 3개 다음 날 복습 카드 */}
        {dueReviewItems.length > 0 && (
          <div className="cartoon-card bg-[#FFE4EC] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-[#9D174D] flex items-center gap-1">
                  <RotateCcw className="w-3.5 h-3.5 stroke-[2.6]" />
                  어제 틀린 문제 {dueReviewItems.length}개 복습하기
                </div>
                <p className="text-[11px] font-bold text-[#6B4630] mt-0.5">
                  다시 맞히면 문제당 +{NEXT_DAY_REVIEW_BONUS_PER_CORRECT}★ 보너스! (오늘 남은 한도{' '}
                  {remainingReviewStars}★/{DAILY_NEXT_DAY_REVIEW_STAR_CAP}★)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={startNextDayReviewSet}
              className="game-btn game-btn-primary w-full py-2.5 text-xs gap-1.5"
            >
              <RotateCcw className="w-4 h-4 stroke-[2.6]" />
              <span>어제 틀린 문제 {dueReviewItems.length}개 복습 시작</span>
            </button>
          </div>
        )}

        {/* 3개 대형 과목 카드 */}
        <div className="grid grid-cols-3 gap-2">
          {SUBJECT_META.map((item) => {
            const Icon = item.icon;
            const active = subject === item.id;
            const stat = todayRecord.study[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playClickSound();
                  setSubject(item.id);
                }}
                className={`cartoon-btn p-2.5 flex flex-col items-center text-center gap-1.5 ${
                  active ? `${item.bg} text-[#2B2338] -translate-y-0.5` : 'bg-[#FFFDF5] text-[#5C4F73]'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#FFFDF5] border-2 border-[#2B2338] flex items-center justify-center">
                  <Icon className="w-5 h-5 text-[#2B2338] stroke-[2.5]" />
                </div>
                <span className="text-sm font-extrabold leading-none">
                  {item.label}
                </span>
                <span className="text-[10px] font-bold opacity-80 leading-tight">
                  오늘 {stat.solved}문제
                </span>
              </button>
            );
          })}
        </div>

        {/* 1~6단계 난이도 선택 */}
        <div className="cartoon-card p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="game-section-ribbon game-ribbon-lavender">
              <Sparkles className="w-3 h-3 text-[#6D28D9]" />
              <span>{activeSubjectMeta.label} 난이도 선택 ({activeSubjectMeta.desc})</span>
            </h3>
            {lockedGrade !== null && (
              <span className="cartoon-badge bg-[#EDE9FE] px-2 py-0.5 text-[10px] font-extrabold text-[#6D28D9] flex items-center gap-1">
                <Lock className="w-3 h-3" />
                학부모 고정
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {GRADE_LEVELS.map((grade) => {
              const isSelected = effectiveGrade === grade;
              const isDisabled = lockedGrade !== null && lockedGrade !== grade;
              const uniqueSolved = countUniqueSolvedInStage(
                subject,
                grade,
                solvedQuestionIds,
              );
              const streak = highScoreStreakByKey[`${subject}_${grade}`] ?? 0;
              return (
                <button
                  key={grade}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    playClickSound();
                    setSelectedGrade(grade);
                  }}
                  className={`cartoon-btn py-2 px-2.5 text-xs font-extrabold text-left flex flex-col gap-0.5 ${
                    isSelected
                      ? 'bg-[#FFCF33] text-[#3D2314]'
                      : isDisabled
                        ? 'bg-[#EFECE4] text-[#9E95B0] opacity-60 cursor-not-allowed'
                        : 'bg-[#FFF8E7] text-[#5C4F73]'
                  }`}
                >
                  <div className="w-full flex items-center justify-between gap-1">
                    <span>{STUDY_GRADE_LABELS[grade].full}</span>
                    {isSelected && <CheckCircle2 className="w-4 h-4 stroke-[2.5] shrink-0" />}
                  </div>
                  <div className="text-[10px] font-bold opacity-80 flex items-center justify-between w-full">
                    <span className="font-num">풀이 {uniqueSolved}/100</span>
                    {streak > 0 && <span className="text-[#D97706]">90%↑ {streak}/3</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 10문제 시작 버튼 */}
        <button
          type="button"
          data-tutorial="study-start-btn"
          onClick={startQuizSet}
          className="game-btn game-btn-mint w-full py-3.5 px-4 text-base gap-2 font-display"
        >
          <Play className="w-5 h-5 fill-[#3D2314] stroke-[2.5]" />
          <span>10문제 시작하기 (완료 시 60★)</span>
        </button>
      </section>
    );
  }

  // ==================== 2. 오답 복습 타임 진입 안내 화면 ====================
  if (phase === 'review_intro') {
    return (
      <section className="p-4 flex flex-col items-center justify-center min-h-full">
        <div className="cartoon-card w-full bg-[#FFFDF5] p-5 text-center space-y-4 animate-pop-in">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-[#FF924C] border-[3.5px] border-[#2B2338] shadow-[0_5px_0_#2B2338] flex items-center justify-center">
            <RotateCcw className="w-10 h-10 text-[#FFFDF5] stroke-[2.5]" />
          </div>
          <div>
            <span className="cartoon-badge bg-[#FFF3B0] px-3 py-1 text-xs font-extrabold text-[#B45309]">
              오답 복습 타임!
            </span>
            <h2 className="text-xl font-extrabold text-[#2B2338] mt-2">
              틀린 {wrongQueue.length}문제만 다시 풀어볼까요?
            </h2>
            <p className="text-xs font-bold text-[#6B5E80] mt-1 leading-relaxed">
              복습에서 맞혀도 문제당 {STARS_PER_CORRECT}별을 똑같이 받을 수 있고,
              <br />
              모두 끝내면 완주 보너스 +{SET_COMPLETE_BONUS}별까지 받아요!
            </p>
          </div>
          <button
            type="button"
            onClick={startReviewLoop}
            className="cartoon-btn w-full bg-[#FFCE31] text-[#2B2338] py-3 text-base font-extrabold"
          >
            오답 복습 시작하기!
          </button>
        </div>
      </section>
    );
  }

  // ==================== 3. 학습 완료 보상 화면 ====================
  if (phase === 'complete') {
    const isNextDayReview = sessionMode === 'next_day_review';
    const totalCount = Math.max(1, initialSetIds.length);
    const accuracy = Math.round((firstTryCorrectCount / totalCount) * 100);
    const totalEarned = isNextDayReview
      ? earnedQuestionStars
      : earnedQuestionStars + SET_COMPLETE_BONUS;

    return (
      <section className="p-4 flex flex-col items-center justify-center min-h-full">
        <div className="cartoon-card w-full bg-[#FFFDF5] overflow-hidden text-center animate-pop-in">
          <div className="bg-[#FFCE31] border-b-[3px] border-[#2B2338] p-4">
            <div className="flex items-center justify-center gap-1.5 text-[#2B2338]">
              <Sparkles className="w-6 h-6 stroke-[2.5]" />
              <h2 className="text-xl font-extrabold">
                {isNextDayReview ? '어제 오답 복습 완료!' : '10문제 완주 성공!'}
              </h2>
            </div>
            <p className="text-xs font-extrabold text-[#5C4F73] mt-0.5">
              {isNextDayReview
                ? `틀렸던 ${totalCount}문제를 다시 정복했어요!`
                : `${SUBJECT_META.find((m) => m.id === subject)?.label} · ${STUDY_GRADE_LABELS[effectiveGrade].full}`}
            </p>
          </div>

          <div className="p-4 space-y-3.5">
            {/* 1차 정답률 & 획득 별 요약 */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="cartoon-card-sm bg-[#FFF8E7] p-3">
                <div className="text-[11px] font-bold text-[#7A6F8E]">1차 정답률</div>
                <div className="text-xl font-extrabold text-[#2B2338] mt-0.5">
                  {accuracy}%
                </div>
                <div className="text-[11px] font-extrabold text-[#4ADE80]">
                  {totalCount}문제 중 {firstTryCorrectCount}개 바로 정답
                </div>
              </div>
              <div className="cartoon-card-sm bg-[#FFF3B0] p-3">
                <div className="text-[11px] font-bold text-[#92400E]">총 획득 별</div>
                <div className="text-xl font-extrabold text-[#3D2314] mt-0.5 flex items-center justify-center gap-1 font-num">
                  <img
                    src="/assets/items/star_coin.webp"
                    alt="별"
                    className="w-6 h-6 object-contain animate-star-twinkle"
                  />
                  +{totalEarned}
                </div>
                <div className="text-[10px] font-extrabold text-[#92400E]">
                  {isNextDayReview
                    ? reviewCappedNotice
                      ? `일일 복습 보너스 상한(${DAILY_NEXT_DAY_REVIEW_STAR_CAP}★) 도달`
                      : `복습 보너스 +${totalEarned}★`
                    : `정답 ${earnedQuestionStars}★ + 보너스 ${SET_COMPLETE_BONUS}★`}
                </div>
              </div>
            </div>

            {/* 이동 버튼 */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setActiveTab('room');
                }}
                className="cartoon-btn bg-[#4CC9F0] text-[#2B2338] py-3 text-sm font-extrabold flex items-center justify-center gap-1.5"
              >
                <Home className="w-4 h-4 stroke-[2.5]" />
                내 방으로 가기
              </button>
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setActiveTab('adventure');
                }}
                className="cartoon-btn bg-[#FF6B9D] text-[#FFFDF5] py-3 text-sm font-extrabold flex items-center justify-center gap-1.5"
              >
                <Swords className="w-4 h-4 stroke-[2.5]" />
                모험 출발하기
              </button>
            </div>

            <button
              type="button"
              onClick={exitToSetup}
              className="cartoon-btn w-full bg-[#FFF8E7] text-[#3D2314] py-2.5 text-xs font-extrabold"
            >
              다른 과목 / 단계 더 풀기
            </button>
          </div>
        </div>

        {/* 90% 이상 3회 연속 달성 시 다음 단계 도전 추천 팝업 (자동 승급 없음) */}
        {showPromoteModal && effectiveGrade < 6 && createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#3D2314]/65 p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="cartoon-card w-full max-w-sm bg-[#FFFDF7] overflow-hidden text-center animate-pop-in">
              <div className="bg-[#FFCF33] border-b-[3px] border-[#3D2314] px-4 py-3">
                <h3 className="text-lg font-extrabold text-[#3D2314]">
                  🎖️ 단계 마스터 달성!
                </h3>
              </div>
              <div className="p-5 space-y-3">
                <p className="text-sm font-extrabold text-[#3D2314]">
                  90% 이상을 3회 연속 달성했어요!
                </p>
                <p className="text-xs font-bold text-[#6B4630] leading-relaxed">
                  이제{' '}
                  <span className="text-[#E04F82] font-extrabold">
                    {STUDY_GRADE_LABELS[(effectiveGrade + 1) as StudyGradeLevel].full}
                  </span>
                  에 도전해 볼까요? (원할 때 언제든 단계를 바꿀 수 있어요)
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setShowPromoteModal(false);
                    }}
                    className="cartoon-btn bg-[#FFF8E7] text-[#3D2314] py-2.5 text-xs font-extrabold"
                  >
                    현재 단계 유지
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setSelectedGrade((effectiveGrade + 1) as StudyGradeLevel);
                      setShowPromoteModal(false);
                      setPhase('setup');
                    }}
                    className="cartoon-btn bg-[#52E082] text-[#3D2314] py-2.5 text-xs font-extrabold"
                  >
                    다음 단계 도전!
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
      </section>
    );
  }

  // ==================== 4. 문제 풀이 화면 (playing & review) ====================
  if (!currentQuestion) return null;

  const progressPercent = Math.round(((currentIdx + 1) / questions.length) * 100);
  const isReviewMode = phase === 'review';

  return (
    <section className={isKeyboardOpen ? 'p-2 pb-8 space-y-1.5' : 'p-2.5 pb-6 space-y-2'}>
      {/* 상단 진행 바 & 나가기 (키보드 열림 시 초압축) */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={exitToSetup}
          aria-label="학습 목록으로 나가기"
          className={`cartoon-btn flex items-center justify-center bg-[#FFFDF5] text-[#2B2338] shrink-0 ${
            isKeyboardOpen ? 'w-7 h-7' : 'w-8 h-8'
          }`}
        >
          <ArrowLeft className="w-4 h-4 stroke-[3]" />
        </button>

        <div className="flex-1 space-y-0.5">
          <div className="flex items-center justify-between text-[11px] font-extrabold">
            <span className={isReviewMode ? 'text-[#EA580C]' : 'text-[#2B2338]'}>
              {isReviewMode
                ? `오답 복습 ${currentIdx + 1} / ${questions.length}`
                : `${currentIdx + 1} / ${questions.length} 문제`}
            </span>
            <span className="text-[#D97706] flex items-center gap-1 tabular-nums font-num">
              <img
                src="/assets/items/star_coin.webp"
                alt="별"
                className="w-3.5 h-3.5 object-contain"
              />
              +{earnedQuestionStars}★
            </span>
          </div>
          <div
            className={`w-full bg-[#EFE3CC] border-2 border-[#3D2314] rounded-full overflow-hidden ${
              isKeyboardOpen ? 'h-2' : 'h-3'
            }`}
          >
            <div
              className={`h-full transition-all duration-300 rounded-full relative ${
                isReviewMode
                  ? 'bg-gradient-to-r from-[#FF944D] to-[#F97316]'
                  : 'bg-gradient-to-r from-[#52E082] to-[#22C55E]'
              }`}
              style={{ width: `${progressPercent}%` }}
            >
              <div className="absolute inset-x-1 top-0.5 h-1 rounded-full bg-white/45" />
            </div>
          </div>
        </div>
      </div>

      {/* 질문 카드 (스토리북/칠판 입체 보드 프레임 · 키보드 열림 시 상단 고정 컴팩트 헤더) */}
      <div
        className={`study-board-card ${
          isKeyboardOpen
            ? 'sticky top-0 z-10 p-2.5 space-y-1.5 shadow-md'
            : 'p-3 space-y-2'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          <div className="flex items-center gap-1">
            <span className="cartoon-badge bg-[#FFF8E7] px-2 py-0.5 text-[10px] font-extrabold text-[#5C4F73]">
              {STUDY_GRADE_LABELS[currentQuestion.grade].short} ·{' '}
              {currentQuestion.type === 'multiple'
                ? '객관식'
                : currentQuestion.type === 'input'
                  ? '단답 입력'
                  : '순서 조합'}
            </span>
            <span
              className={`cartoon-badge px-2 py-0.5 text-[10px] font-extrabold ${
                currentQuestion.tier === 3
                  ? 'bg-[#FFE4E6] text-[#BE123C]'
                  : currentQuestion.tier === 2
                    ? 'bg-[#FEF3C7] text-[#B45309]'
                    : 'bg-[#DCFCE7] text-[#15803D]'
              }`}
            >
              {currentQuestion.tier === 3 ? '심화' : currentQuestion.tier === 2 ? '응용' : '기초'}
            </span>
          </div>

          {/* TTS 듣기 버튼 (상단 음소거 여부와 무관하게 동기 즉시 재생 + 자동재생 차단 시 펄스 힌트) */}
          {clip && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => listen(1)}
                className={`cartoon-btn px-2 py-0.5 text-[10px] font-extrabold flex items-center gap-1 ${
                  audioBlockedHint
                    ? 'bg-[#FF6B9D] text-[#FFFDF7] animate-pulse ring-2 ring-[#FFCE31]'
                    : 'bg-[#4CC9F0] text-[#3D2314]'
                }`}
              >
                <Volume2 className="w-3 h-3 stroke-[2.5]" />
                {audioBlockedHint ? '눌러서 듣기' : graded ? '모범 발음' : '다시 듣기'}
              </button>

              {clip.lang === 'en-US' && (
                <button
                  type="button"
                  onClick={() => listen(0.7)}
                  className="cartoon-btn bg-[#FFCF33] text-[#3D2314] px-2 py-0.5 text-[10px] font-extrabold flex items-center gap-1"
                >
                  <Snail className="w-3 h-3 stroke-[2.5]" />
                  느리게
                </button>
              )}
            </div>
          )}
        </div>

        {/* 문제 텍스트 */}
        <h3
          className={`font-extrabold text-[#2B2338] leading-snug break-keep ${
            isKeyboardOpen ? 'text-sm' : 'text-base sm:text-lg'
          }`}
        >
          {currentQuestion.prompt}
        </h3>

        {/* 보조 제시문 / 이모지 / 예문 */}
        {currentQuestion.subPrompt && (
          <div
            className={`cartoon-card-sm bg-[#FFF8E7] text-center font-extrabold text-[#4A3F5C] break-keep ${
              isKeyboardOpen ? 'px-2 py-1 text-xs' : 'px-3 py-2 text-sm sm:text-base'
            }`}
          >
            {currentQuestion.subPrompt}
          </div>
        )}
      </div>

      {/* 유형별 풀이 컴포넌트 */}
      {currentQuestion.type === 'multiple' && (
        <QuizMultiple
          question={currentQuestion}
          selectedChoice={selectedChoice}
          isLocked={Boolean(feedback)}
          onSelect={(choice) =>
            handleAnswerEvaluated(choice === currentQuestion.answer, choice)
          }
        />
      )}

      {currentQuestion.type === 'input' && (
        <QuizInput
          question={currentQuestion}
          isLocked={Boolean(feedback)}
          isKeyboardOpen={isKeyboardOpen}
          onSubmit={(_ans, isCorrect) => handleAnswerEvaluated(isCorrect)}
        />
      )}

      {currentQuestion.type === 'order' && (
        <QuizOrder
          question={currentQuestion}
          isLocked={Boolean(feedback)}
          onSubmit={(_sentence, isCorrect) => handleAnswerEvaluated(isCorrect)}
        />
      )}

      {/* 정답 / 오답 즉시 피드백 카드 */}
      {feedback && (
        <div
          ref={feedbackCardRef}
          className={`cartoon-card p-3 space-y-2 animate-pop-in relative overflow-visible ${
            feedback.isCorrect ? 'bg-[#DCFCE7]' : 'bg-[#FFE4E6]'
          }`}
        >
          {/* 정답 시 별 폭죽 축하 이펙트 */}
          {feedback.isCorrect && starBurstKey > 0 && (
            <div
              key={starBurstKey}
              className="absolute -top-2 left-1/2 -translate-x-1/2 pointer-events-none z-30"
            >
              {[
                { bx: '-52px', by: '-34px' },
                { bx: '-22px', by: '-48px' },
                { bx: '0px', by: '-54px' },
                { bx: '24px', by: '-46px' },
                { bx: '54px', by: '-32px' },
              ].map((pt, idx) => (
                <Star
                  key={idx}
                  className="w-5 h-5 fill-[#FFCF33] text-[#3D2314] stroke-[2.4] absolute animate-star-burst"
                  style={
                    {
                      '--bx': pt.bx,
                      '--by': pt.by,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}
          {/* 연속 정답 별빛 콤보 배너 (2연속 이상 시 짧게 표시, 문제/보기 미가림) */}
          {feedback.isCorrect && sessionCombo >= 2 && (
            <div className="rounded-xl bg-gradient-to-r from-[#FFF3B0] via-[#FFE066] to-[#FFF3B0] border-2 border-[#3D2314] px-3 py-1.5 flex items-center justify-between gap-2 animate-pop-in">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#3D2314]">
                <Sparkles className="w-4 h-4 text-[#D97706] stroke-[2.6] shrink-0" />
                <span>{sessionCombo}연속 정답! 별빛 콤보 반짝!</span>
              </div>
              <span className="font-num text-[10px] font-extrabold bg-[#FFFDF7] border border-[#3D2314] rounded-full px-2 py-0.5 text-[#D97706] shrink-0">
                x{sessionCombo}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-extrabold text-sm">
              {feedback.isCorrect ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-[#15803D] stroke-[2.8] shrink-0" />
                  <span className="text-[#14532D]">
                    {sessionMode === 'next_day_review'
                      ? feedback.cappedOut
                        ? `정답이에요! (오늘 복습 별 상한 완료 · 펫 +${STUDY_PET_EXP_PER_CORRECT} EXP)`
                        : `복습 성공! (+${feedback.grantedStars ?? NEXT_DAY_REVIEW_BONUS_PER_CORRECT}별 · 펫 +${STUDY_PET_EXP_PER_CORRECT} EXP)`
                      : `정답이에요! (+${STARS_PER_CORRECT}별 · 펫 +${STUDY_PET_EXP_PER_CORRECT} EXP)`}
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-[#BE123C] stroke-[2.8] shrink-0" />
                  <span className="text-[#881337]">
                    아쉬워요! 정답: {feedback.answerText}
                  </span>
                </>
              )}
            </div>
          </div>

          <p className="text-xs font-bold text-[#3F3351] leading-relaxed">
            {feedback.explanation}
          </p>

          {/* 펫 응원 / 따뜻한 재도전 격려 카드 (키보드 닫힘 시 컴팩트 노출, 다음 버튼 위치 고정) */}
          {!isKeyboardOpen && (
            <div
              className={`rounded-xl border-2 px-2.5 py-1.5 flex items-center gap-2 ${
                feedback.isCorrect
                  ? 'bg-[#FFFDF7]/90 border-[#86EFAC]'
                  : 'bg-[#FFFDF7]/90 border-[#FDA4AF]'
              }`}
            >
              <div className="w-9 h-9 shrink-0 pointer-events-none select-none">
                <PetIllustration
                  speciesId={currentPet.speciesId}
                  stage={currentPet.stage}
                  showShadow={false}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-extrabold text-[#3D2314] leading-snug break-keep">
                  {currentPet.nickname}:{' '}
                  {feedback.isCorrect
                    ? sessionCombo >= 2
                      ? COMBO_CHEER_LINES[sessionCombo % COMBO_CHEER_LINES.length]
                      : '잘했어! 별빛이 하나 더 모였어!'
                    : WRONG_ENCOURAGE_LINES[currentIdx % WRONG_ENCOURAGE_LINES.length]}
                </p>
                {!feedback.isCorrect && (
                  <p className="text-[10px] font-extrabold text-[#BE123C] mt-0.5">
                    세트 마지막 오답 복습에서 다시 맞히면 {STARS_PER_CORRECT}별을 받을 수 있어요!
                  </p>
                )}
              </div>
            </div>
          )}

          {!feedback.isCorrect && isKeyboardOpen && (
            <p className="text-[11px] font-extrabold text-[#BE123C]">
              세트 마지막 오답 복습에서 다시 맞히면 {STARS_PER_CORRECT}별을 받을 수 있어요!
            </p>
          )}

          <button
            type="button"
            onClick={handleNextQuestion}
            className="game-btn game-btn-gold w-full py-2.5 text-sm font-extrabold gap-1.5"
          >
            <span>
              {currentIdx + 1 >= questions.length ? '결과 확인하기' : '다음 문제'}
            </span>
            <ArrowRight className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
      )}
    </section>
  );
}
