import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Gift,
  Home,
  Languages,
  Lightbulb,
  Lock,
  Play,
  RotateCcw,
  Snail,
  Sparkles,
  Swords,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  ENGLISH_TEST_MODE_META,
  buildEnglishPhonicsTestSet,
  buildKindergartenEnglishSet,
  type EnglishTestMode,
  type PhonicsLevel,
} from '../../data/englishPhonics';
import { quizSpeech } from '../../data/englishSpeech';
import {
  buildExpandedKoreanSet,
  type KoreanExpandedLevel,
} from '../../data/koreanExpanded';
import {
  buildExpandedMathSet,
  type MathExpandedLevel,
} from '../../data/mathExpanded';
import {
  buildQuizSet,
  getQuestionById,
  shuffleArray,
} from '../../data/quizzes';
import { inferAreaKeyFromQuestion } from '../../data/studyAreas';
import {
  DAILY_NEXT_DAY_REVIEW_STAR_CAP,
  NEXT_DAY_REVIEW_BONUS_PER_CORRECT,
  STUDY_PET_EXP_PER_CORRECT,
  STUDY_SET_COMPLETE_BONUS,
  STUDY_STARS_PER_CORRECT,
  getTodayDateString,
  useGameStore,
} from '../../store/useGameStore';
import type { StudyGradeLevel, StudySubject } from '../../types/game';
import type { QuizQuestion } from '../../types/quiz';
import {
  playClickSound,
  playCorrectSound,
  playPurchaseSound,
  playQuizCompleteSound,
  playWrongSound,
} from '../../utils/sound';
import { speakEnglish, speakText, stopSpeech } from '../../utils/tts';
import { EnglishWordbook } from './EnglishWordbook';
import { KoreanJamoLab } from './KoreanJamoLab';
import { MathConceptExplorer } from './MathVisuals';
import { QuizInput } from './QuizInput';
import { QuizMultiple } from './QuizMultiple';
import { QuizOrder } from './QuizOrder';

type StudyPhase = 'setup' | 'playing' | 'review_intro' | 'review' | 'complete';
type UnifiedLevel = 1 | 2 | 3 | 4;

const UNIFIED_LEVEL_META: Record<
  UnifiedLevel,
  { short: string; label: string; sub: string; mappedGrade: StudyGradeLevel }
> = {
  1: { short: '1단계', label: '1단계 · 유치원', sub: '처음 시작', mappedGrade: 1 },
  2: { short: '2단계', label: '2단계 · 7세·초1', sub: '기초 다지기', mappedGrade: 2 },
  3: { short: '3단계', label: '3단계 · 초2~3', sub: '실력 키우기', mappedGrade: 3 },
  4: { short: '4단계', label: '4단계 · 초4~6', sub: '심화 도전', mappedGrade: 5 },
};

function mapParentGradeToUnified(grade: StudyGradeLevel | null): UnifiedLevel | null {
  if (grade === null) return null;
  if (grade === 1) return 1;
  if (grade === 2) return 2;
  if (grade === 3) return 3;
  return 4;
}

const SUBJECT_META: {
  id: StudySubject;
  label: string;
  bg: string;
  icon: typeof BookOpen;
}[] = [
  { id: 'english', label: '영어', bg: 'bg-[#7EE1FF]', icon: Languages },
  { id: 'math', label: '수학', bg: 'bg-[#FFE066]', icon: Calculator },
  { id: 'korean', label: '한글', bg: 'bg-[#FF9EC2]', icon: BookOpen },
];

interface FeedbackState {
  isCorrect: boolean;
  answerText: string;
  explanation: string;
  grantedStars?: number;
  cappedOut?: boolean;
  mastered?: boolean;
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

/**
 * 학습 탭 (이중 난이도 통합 + 유치원 1단계 난이도 하향 + 3분 퀘스트 + 망각 곡선 복습)
 */
export function StudyTab() {
  const fixedGradeBySubject = useGameStore((s) => s.parentSettings.fixedGradeBySubject);
  const solvedQuestionIds = useGameStore((s) => s.solvedQuestionIds);
  const activeQuizSession = useGameStore((s) => s.activeQuizSession);
  const wrongHistory = useGameStore((s) => s.wrongHistory);
  const dailyRecords = useGameStore((s) => s.dailyRecords);
  const dailyQuest = useGameStore((s) => s.dailyQuest);
  const recentQuestionIds = useGameStore((s) => s.recentQuestionIds ?? []);
  const focusedWeakAreas = useGameStore((s) => s.focusedWeakAreas ?? []);
  const activeProfileKey = useGameStore((s) => s.activeProfileKey);
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  const recordQuizAnswer = useGameStore((s) => s.recordQuizAnswer);
  const recordStudySession = useGameStore((s) => s.recordStudySession);
  const saveActiveQuizSession = useGameStore((s) => s.saveActiveQuizSession);
  const recordWrongQuestion = useGameStore((s) => s.recordWrongQuestion);
  const recordRecentQuestionIds = useGameStore((s) => s.recordRecentQuestionIds);
  const recordAreaAttempt = useGameStore((s) => s.recordAreaAttempt);
  const incrementDailyQuest = useGameStore((s) => s.incrementDailyQuest);
  const claimDailyQuestReward = useGameStore((s) => s.claimDailyQuestReward);
  const getDueNextDayReviewItems = useGameStore((s) => s.getDueNextDayReviewItems);
  const completeNextDayReviewAnswer = useGameStore((s) => s.completeNextDayReviewAnswer);
  const finishNextDayReviewSession = useGameStore((s) => s.finishNextDayReviewSession);
  const addPetExp = useGameStore((s) => s.addPetExp);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const setQuizInProgress = useGameStore((s) => s.setQuizInProgress);
  const applyPendingAppUpdateIfSafe = useGameStore((s) => s.applyPendingAppUpdateIfSafe);

  const [subject, setSubject] = useState<StudySubject>('english');
  // 기본값: 1단계 유치원 (처음 시작)
  const [selectedLevel, setSelectedLevel] = useState<UnifiedLevel>(1);
  const [phase, setPhase] = useState<StudyPhase>('setup');
  const [sessionMode, setSessionMode] = useState<'standard' | 'next_day_review'>('standard');
  const [sessionId, setSessionId] = useState('');
  const [sessionStartedAt, setSessionStartedAt] = useState('');
  const [answerLogs, setAnswerLogs] = useState<
    { questionId: string; isCorrect: boolean; isReview: boolean }[]
  >([]);

  // 보조 체험 모드 상태 (단어장 / 개념 탐구 / 자모 놀이터)
  const [showEnglishWordbook, setShowEnglishWordbook] = useState(false);
  const [wordbookLevel, setWordbookLevel] = useState<PhonicsLevel>(1);
  const [englishTestMode, setEnglishTestMode] = useState<EnglishTestMode | 'mixed'>('mixed');
  const [speechRate, setSpeechRate] = useState<0.7 | 1>(1);
  const [showMathLab, setShowMathLab] = useState(false);
  const [showKoreanLab, setShowKoreanLab] = useState(false);
  const [questClaimMsg, setQuestClaimMsg] = useState<string | null>(null);

  // 퀴즈 진행 상태
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [initialSetIds, setInitialSetIds] = useState<string[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [wrongQueue, setWrongQueue] = useState<QuizQuestion[]>([]);
  const [firstTryCorrectCount, setFirstTryCorrectCount] = useState(0);
  const [earnedQuestionStars, setEarnedQuestionStars] = useState(0);
  const [reviewCappedNotice, setReviewCappedNotice] = useState(false);
  const [showPromoteModal, setShowPromoteModal] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [showHintBox, setShowHintBox] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [audioBlockedHint, setAudioBlockedHint] = useState(false);

  useEffect(() => {
    stopSpeech();
    setPhase('setup');
    setFeedback(null);
    setSelectedChoice(null);
    setShowEnglishWordbook(false);
    setShowMathLab(false);
    setShowKoreanLab(false);
  }, [activeProfileKey]);

  useEffect(() => {
    const active = phase === 'playing' || phase === 'review_intro' || phase === 'review';
    setQuizInProgress(active);
    return () => setQuizInProgress(false);
  }, [phase, setQuizInProgress]);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const handleResize = () => setIsKeyboardOpen(vv.height < window.innerHeight * 0.78);
    vv.addEventListener('resize', handleResize);
    handleResize();
    return () => vv.removeEventListener('resize', handleResize);
  }, []);

  const lockedParentGrade = fixedGradeBySubject[subject];
  const lockedUnifiedLevel = mapParentGradeToUnified(lockedParentGrade);
  const effectiveLevel: UnifiedLevel = lockedUnifiedLevel ?? selectedLevel;
  const effectiveMappedGrade: StudyGradeLevel =
    lockedParentGrade ?? UNIFIED_LEVEL_META[effectiveLevel].mappedGrade;

  const currentQuestion =
    phase === 'playing' || phase === 'review' ? questions[currentIdx] : undefined;

  const autoTimer = useRef<number | undefined>(undefined);
  const feedbackCardRef = useRef<HTMLDivElement | null>(null);
  const graded = Boolean(feedback);

  useEffect(() => {
    setShowHintBox(false);
  }, [currentQuestion?.id, phase]);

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

  useEffect(() => {
    setAudioBlockedHint(false);
    if (soundEnabled && speechText && (!graded || currentQuestion?.subject === 'english')) {
      autoTimer.current = window.setTimeout(() => {
        const rate = currentQuestion?.subject === 'english' ? speechRate : 1;
        speakText(speechText, speechLang, rate, speechKey, {
          isAutoPlay: true,
          onAutoPlayBlocked: () => setAudioBlockedHint(true),
        });
      }, 180);
    }
    return () => {
      window.clearTimeout(autoTimer.current);
      stopSpeech();
    };
  }, [
    currentQuestion?.id,
    currentQuestion?.subject,
    graded,
    phase,
    speechText,
    speechKey,
    speechLang,
    soundEnabled,
    speechRate,
  ]);

  const listen = (rate: number, overrideText?: string, overrideLang?: 'en-US' | 'ko-KR') => {
    window.clearTimeout(autoTimer.current);
    setAudioBlockedHint(false);
    if (overrideText) {
      if ((overrideLang ?? 'en-US') === 'en-US') {
        speakEnglish(overrideText, rate);
      } else {
        speakText(overrideText, overrideLang ?? 'ko-KR', rate);
      }
      return;
    }
    if (!clip) return;
    if (clip.lang === 'en-US') {
      speakEnglish(clip.text, rate, clip.key);
    } else {
      speakText(clip.text, clip.lang, rate, clip.key);
    }
  };

  const launchSet = (
    setQuestionsList: QuizQuestion[],
    mode: 'standard' | 'next_day_review',
    setSubjectVal: StudySubject,
    setGradeVal: StudyGradeLevel,
  ) => {
    if (setQuestionsList.length === 0) return;
    playClickSound();
    stopSpeech();
    const newSessionId = generateQuizSessionId(mode === 'standard' ? 'std' : 'rev');
    const startedAt = new Date().toISOString();
    const ids = setQuestionsList.map((q) => q.id);

    setSessionMode(mode);
    setSubject(setSubjectVal);
    setSessionId(newSessionId);
    setSessionStartedAt(startedAt);
    setAnswerLogs([]);
    setQuestions(setQuestionsList);
    setInitialSetIds(ids);
    setCurrentIdx(0);
    setWrongQueue([]);
    setFirstTryCorrectCount(0);
    setEarnedQuestionStars(0);
    setReviewCappedNotice(false);
    setSelectedChoice(null);
    setFeedback(null);
    setShowPromoteModal(false);
    setPhase('playing');

    recordRecentQuestionIds(ids);
    saveActiveQuizSession({
      sessionId: newSessionId,
      mode,
      subject: setSubjectVal,
      grade: setGradeVal,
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

  /** 통합 1~4단계 시작 버튼: 1단계는 유치원 맞춤, 2~4단계는 확장+기존 문제 풀 자동 통합 */
  const startUnifiedStudy = (customEnglishMode?: EnglishTestMode | 'mixed') => {
    const dueIds = getDueNextDayReviewItems()
      .filter((i) => i.subject === subject)
      .map((i) => i.questionId);

    if (subject === 'english') {
      if (effectiveLevel === 1) {
        const kSet = buildKindergartenEnglishSet(recentQuestionIds, 10);
        launchSet(kSet, 'standard', 'english', 1);
        return;
      }
      const modeToUse = customEnglishMode ?? englishTestMode;
      const phLv: PhonicsLevel = effectiveLevel === 2 ? 1 : effectiveLevel === 3 ? 2 : 3;
      const phonicsPart = buildEnglishPhonicsTestSet(phLv, modeToUse, recentQuestionIds, 6);
      const bankPart = buildQuizSet('english', effectiveMappedGrade, solvedQuestionIds, 4, {
        recentQuestionIds,
        dueWrongIds: dueIds,
        focusedWeakAreas,
      });
      launchSet(shuffleArray([...phonicsPart, ...bankPart]).slice(0, 10), 'standard', 'english', effectiveMappedGrade);
      return;
    }

    if (subject === 'math') {
      if (effectiveLevel === 1) {
        const kMath = buildExpandedMathSet(1, recentQuestionIds, focusedWeakAreas, 10);
        launchSet(kMath, 'standard', 'math', 1);
        return;
      }
      const expandedPart = buildExpandedMathSet(
        effectiveLevel as MathExpandedLevel,
        recentQuestionIds,
        focusedWeakAreas,
        6,
      );
      const bankPart = buildQuizSet('math', effectiveMappedGrade, solvedQuestionIds, 4, {
        recentQuestionIds,
        dueWrongIds: dueIds,
        focusedWeakAreas,
      });
      launchSet(shuffleArray([...expandedPart, ...bankPart]).slice(0, 10), 'standard', 'math', effectiveMappedGrade);
      return;
    }

    // korean
    if (effectiveLevel === 1) {
      const kKor = buildExpandedKoreanSet(1, recentQuestionIds, focusedWeakAreas, 10);
      launchSet(kKor, 'standard', 'korean', 1);
      return;
    }
    const expandedPart = buildExpandedKoreanSet(
      effectiveLevel as KoreanExpandedLevel,
      recentQuestionIds,
      focusedWeakAreas,
      6,
    );
    const bankPart = buildQuizSet('korean', effectiveMappedGrade, solvedQuestionIds, 4, {
      recentQuestionIds,
      dueWrongIds: dueIds,
      focusedWeakAreas,
    });
    launchSet(shuffleArray([...expandedPart, ...bankPart]).slice(0, 10), 'standard', 'korean', effectiveMappedGrade);
  };

  const startNextDayReviewSet = () => {
    const dueItems = getDueNextDayReviewItems();
    const loaded = hydrateQuestionsFromIds(dueItems.map((i) => i.questionId));
    if (loaded.length === 0) return;
    launchSet(loaded, 'next_day_review', loaded[0].subject, loaded[0].grade);
  };

  const resumeSavedSession = () => {
    if (!activeQuizSession) return;
    const loaded = hydrateQuestionsFromIds(activeQuizSession.questionIds);
    if (loaded.length === 0) {
      saveActiveQuizSession(null);
      return;
    }
    playClickSound();
    stopSpeech();
    setSessionMode(activeQuizSession.mode);
    setSubject(activeQuizSession.subject);
    setSessionId(activeQuizSession.sessionId);
    setSessionStartedAt(activeQuizSession.startedAt);
    setAnswerLogs(activeQuizSession.answerLogs ?? []);
    setQuestions(loaded);
    setInitialSetIds(activeQuizSession.initialSetIds);
    setCurrentIdx(Math.min(activeQuizSession.currentIdx, Math.max(0, loaded.length - 1)));
    setWrongQueue(hydrateQuestionsFromIds(activeQuizSession.wrongQueueIds));
    setFirstTryCorrectCount(activeQuizSession.firstTryCorrectCount);
    setEarnedQuestionStars(activeQuizSession.earnedQuestionStars);
    setSelectedChoice(null);
    setFeedback(null);
    setPhase(activeQuizSession.phase);
  };

  const discardSavedSession = () => {
    playClickSound();
    saveActiveQuizSession(null);
  };

  const handleAnswerEvaluated = (isCorrect: boolean, pickedChoice?: string) => {
    if (!currentQuestion || feedback) return;
    if (pickedChoice !== undefined) setSelectedChoice(pickedChoice);

    const isReview = phase === 'review';
    const areaKey = inferAreaKeyFromQuestion(
      currentQuestion.id,
      currentQuestion.subject,
      currentQuestion.areaKey,
    );

    if (!isReview) {
      recordAreaAttempt(areaKey, isCorrect);
    }

    let nextFirstTry = firstTryCorrectCount;
    let nextEarned = earnedQuestionStars;
    let nextWrongQueue = wrongQueue;
    let grantedStarsForFeedback: number | undefined;
    let cappedOutForFeedback = false;
    let masteredForFeedback = false;

    if (isCorrect) {
      playCorrectSound();
      addPetExp(STUDY_PET_EXP_PER_CORRECT);
      incrementDailyQuest(currentQuestion.subject);

      if (sessionMode === 'next_day_review') {
        const rev = completeNextDayReviewAnswer(currentQuestion.id);
        grantedStarsForFeedback = rev.starsGranted;
        cappedOutForFeedback = rev.cappedOut;
        masteredForFeedback = Boolean(rev.mastered);
        if (rev.cappedOut) setReviewCappedNotice(true);
        nextEarned += rev.starsGranted;
        if (!isReview) nextFirstTry += 1;
      } else {
        recordQuizAnswer(true, isReview);
        nextEarned += STUDY_STARS_PER_CORRECT;
        if (!isReview) nextFirstTry += 1;
      }
    } else {
      playWrongSound();
      if (sessionMode === 'standard') {
        recordQuizAnswer(false, isReview);
      }
      if (!isReview) {
        recordWrongQuestion(currentQuestion.id, currentQuestion.subject, undefined, areaKey);
      }
      if (!nextWrongQueue.some((q) => q.id === currentQuestion.id)) {
        nextWrongQueue = [...nextWrongQueue, currentQuestion];
      }
    }

    const nextLogs = [
      ...answerLogs,
      { questionId: currentQuestion.id, isCorrect, isReview },
    ];
    setFirstTryCorrectCount(nextFirstTry);
    setEarnedQuestionStars(nextEarned);
    setWrongQueue(nextWrongQueue);
    setAnswerLogs(nextLogs);

    setFeedback({
      isCorrect,
      answerText: currentQuestion.englishMeta?.word ?? currentQuestion.answer,
      explanation: currentQuestion.explanation,
      grantedStars: grantedStarsForFeedback,
      cappedOut: cappedOutForFeedback,
      mastered: masteredForFeedback,
    });

    if (sessionId) {
      saveActiveQuizSession({
        sessionId,
        mode: sessionMode,
        subject,
        grade: effectiveMappedGrade,
        phase: isReview ? 'review' : 'playing',
        questionIds: questions.map((q) => q.id),
        initialSetIds,
        currentIdx,
        wrongQueueIds: nextWrongQueue.map((q) => q.id),
        answerLogs: nextLogs,
        firstTryCorrectCount: nextFirstTry,
        earnedQuestionStars: nextEarned,
        startedAt: sessionStartedAt || new Date().toISOString(),
      });
    }
  };

  const finishSession = (finalEarned: number, finalFirstTry: number) => {
    stopSpeech();
    playQuizCompleteSound();
    if (sessionMode === 'next_day_review') {
      finishNextDayReviewSession(sessionId);
    } else {
      const res = recordStudySession(
        subject,
        effectiveMappedGrade,
        initialSetIds,
        finalFirstTry,
        finalEarned + STUDY_SET_COMPLETE_BONUS,
        sessionId,
      );
      if (res.recommendNextGrade && lockedUnifiedLevel === null && effectiveLevel < 4) {
        setShowPromoteModal(true);
      }
    }
    setPhase('complete');
    setFeedback(null);
    setSelectedChoice(null);
  };

  const handleNextQuestion = () => {
    playClickSound();
    stopSpeech();
    setFeedback(null);
    setSelectedChoice(null);

    if (currentIdx + 1 < questions.length) {
      const nextIdx = currentIdx + 1;
      setCurrentIdx(nextIdx);
      if (sessionId) {
        saveActiveQuizSession({
          sessionId,
          mode: sessionMode,
          subject,
          grade: effectiveMappedGrade,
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

    if (phase === 'playing') {
      if (wrongQueue.length > 0 && sessionMode === 'standard') {
        setPhase('review_intro');
        return;
      }
      finishSession(earnedQuestionStars, firstTryCorrectCount);
      return;
    }

    if (phase === 'review') {
      if (wrongQueue.length > 0) {
        const retry = wrongQueue.map((q) => ({
          ...q,
          choices: q.choices ? shuffleArray(q.choices) : undefined,
          orderWords: q.orderWords ? shuffleArray(q.orderWords) : undefined,
        }));
        setQuestions(retry);
        setWrongQueue([]);
        setCurrentIdx(0);
      } else {
        finishSession(earnedQuestionStars, firstTryCorrectCount);
      }
    }
  };

  const startReviewLoop = () => {
    playClickSound();
    stopSpeech();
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
  };

  const exitToSetup = () => {
    playClickSound();
    stopSpeech();
    setQuizInProgress(false);
    setPhase('setup');
    setFeedback(null);
    setSelectedChoice(null);
    applyPendingAppUpdateIfSafe();
  };

  // ==================== 1. 학습 첫 화면 (단순화 · 단일 1~4단계 통합) ====================
  if (phase === 'setup') {
    if (showEnglishWordbook) {
      return (
        <section className="h-full overflow-y-auto p-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="kid-title">영어 단어장</h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setSpeechRate((r) => (r === 1 ? 0.7 : 1));
                }}
                className="game-btn game-btn-secondary px-3 text-[16px] gap-1"
              >
                <Snail className="w-4 h-4" />
                {speechRate === 0.7 ? '0.7x' : '1.0x'}
              </button>
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setShowEnglishWordbook(false);
                }}
                className="game-btn game-btn-gold px-3.5 text-[18px]"
              >
                돌아가기
              </button>
            </div>
          </div>
          <EnglishWordbook
            level={wordbookLevel}
            onChangeLevel={setWordbookLevel}
            speechRate={speechRate}
          />
        </section>
      );
    }

    if (showMathLab) {
      return (
        <section className="h-full overflow-y-auto p-3 space-y-3">
          <MathConceptExplorer onClose={() => setShowMathLab(false)} />
        </section>
      );
    }

    if (showKoreanLab) {
      return (
        <section className="h-full overflow-y-auto p-3 space-y-3">
          <KoreanJamoLab onClose={() => setShowKoreanLab(false)} />
        </section>
      );
    }

    void wrongHistory;
    void dailyRecords;
    const dueReviewItems = getDueNextDayReviewItems();
    const todayStr = getTodayDateString();
    const qToday =
      dailyQuest && dailyQuest.date === todayStr
        ? dailyQuest
        : { date: todayStr, english: 0, math: 0, korean: 0, claimed: false };
    const questReady =
      !qToday.claimed && qToday.english >= 3 && qToday.math >= 3 && qToday.korean >= 3;

    const subjectLabel = SUBJECT_META.find((m) => m.id === subject)?.label ?? '학습';

    return (
      <section className="h-full flex flex-col justify-between gap-2 px-3 py-2 overflow-y-auto">
        {/* 1) 오늘의 3분 퀘스트 (1줄 슬림 바) */}
        <div className="shrink-0 kid-panel bg-gradient-to-r from-[#FFF6CC] to-[#FFE8B6] px-2.5 py-1.5 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[15px] font-extrabold font-display text-[#2B180E] flex items-center gap-1 shrink-0">
              <Sparkles className="w-4 h-4 text-[#D97706] shrink-0" />
              3분 퀘스트
            </span>
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'english', label: '영', cnt: qToday.english },
                  { id: 'math', label: '수', cnt: qToday.math },
                  { id: 'korean', label: '한', cnt: qToday.korean },
                ] as const
              ).map((row) => {
                const done = row.cnt >= 3;
                return (
                  <span
                    key={row.id}
                    className={`rounded-lg border px-1.5 py-0.5 text-[13px] font-extrabold font-num ${
                      done
                        ? 'bg-[#DCFCE7] border-[#16A34A] text-[#14532D]'
                        : 'bg-[#FFFDF7] border-[#3D2314]/30 text-[#2B180E]'
                    }`}
                  >
                    {row.label} {Math.min(3, row.cnt)}/3{done ? '✓' : ''}
                  </span>
                );
              })}
            </div>
          </div>

          {questReady && (
            <button
              type="button"
              onClick={() => {
                if (claimDailyQuestReward()) {
                  playPurchaseSound();
                  setQuestClaimMsg('3분 퀘스트 완주! +30별과 간식 1개를 받았어요!');
                }
              }}
              className="game-btn game-btn-mint w-full py-1.5 text-[16px] gap-1.5"
            >
              <Gift className="w-4 h-4" />
              완주 보상 받기 (+30별 · 간식 1개)
            </button>
          )}
          {questClaimMsg && (
            <p className="text-[14px] font-extrabold text-[#15803D]">{questClaimMsg}</p>
          )}
        </div>

        {/* 이어 풀기 카드 */}
        {activeQuizSession && (
          <div className="shrink-0 kid-panel bg-[#FFF3B0] px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-[16px] font-extrabold text-[#92400E] truncate">
              📌 이어 풀기 ({activeQuizSession.currentIdx + 1}/{activeQuizSession.questionIds.length})
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button type="button" onClick={resumeSavedSession} className="game-btn game-btn-mint px-2.5 py-1 text-[15px]">
                이어서
              </button>
              <button type="button" onClick={discardSavedSession} className="game-btn game-btn-secondary px-2.5 py-1 text-[15px]">
                새로
              </button>
            </div>
          </div>
        )}

        {/* 2) [영어 · 수학 · 한글] 큰 선택 버튼 */}
        <div className="shrink-0 grid grid-cols-3 gap-2">
          {SUBJECT_META.map((item) => {
            const Icon = item.icon;
            const active = subject === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playClickSound();
                  setSubject(item.id);
                }}
                className={`game-btn flex-col py-2 px-2 gap-0.5 text-[19px] font-display ${
                  active ? `${item.bg} text-[#2B180E]` : 'game-btn-secondary text-[#5C3D28]'
                }`}
              >
                <Icon className="w-5 h-5 stroke-[2.6]" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* 3) 통합 난이도 선택 1묶음 (1~4단계) + 큰 시작 버튼 1개 + 보조 체험 버튼 1개 */}
        <div className="kid-panel p-3 space-y-2 flex-1 min-h-0 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[18px] font-extrabold font-display text-[#2B180E]">
                {subjectLabel} 난이도
              </span>
              {lockedUnifiedLevel !== null ? (
                <span className="text-[15px] font-extrabold text-[#6D28D9] flex items-center gap-1">
                  <Lock className="w-4 h-4" />
                  학부모 고정
                </span>
              ) : subject === 'english' ? (
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setSpeechRate((r) => (r === 1 ? 0.7 : 1));
                  }}
                  className="px-2.5 py-0.5 rounded-full bg-[#FFF8E7] border-2 border-[#3D2314] text-[15px] font-extrabold text-[#2B180E] flex items-center gap-1 cursor-pointer"
                >
                  <Snail className="w-4 h-4" />
                  {speechRate === 0.7 ? '느리게 0.7x' : '보통 1.0x'}
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {([1, 2, 3, 4] as UnifiedLevel[]).map((lv) => {
                const meta = UNIFIED_LEVEL_META[lv];
                const isSelected = effectiveLevel === lv;
                const isDisabled = lockedUnifiedLevel !== null && lockedUnifiedLevel !== lv;
                return (
                  <button
                    key={lv}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => {
                      playClickSound();
                      setSelectedLevel(lv);
                    }}
                    className={`game-btn flex-col py-2 px-2 text-center ${
                      isSelected ? 'game-btn-gold' : 'game-btn-secondary'
                    }`}
                  >
                    <span className="text-[17px] font-extrabold leading-tight">
                      {meta.label}
                    </span>
                    <span className="text-[14px] font-bold opacity-80 leading-tight">
                      {meta.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 영어 2~4단계에서만 4대 테스트 유형 선택 칩 노출 (1단계 유치원은 알파벳·그림 듣기 전용) */}
            {subject === 'english' && effectiveLevel >= 2 && (
              <div className="flex gap-1.5 overflow-x-auto hide-scrollbar">
                {(['mixed', 'definition', 'blank', 'meaning', 'spelling'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setEnglishTestMode(m);
                    }}
                    className={`shrink-0 px-2.5 py-1 rounded-full border-2 border-[#3D2314] text-[15px] font-extrabold cursor-pointer ${
                      englishTestMode === m ? 'bg-[#7EE1FF] text-[#2B180E]' : 'bg-[#FFFDF7] text-[#5C3D28]'
                    }`}
                  >
                    {m === 'mixed' ? '전체 섞기' : ENGLISH_TEST_MODE_META[m].label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5 pt-1">
            {/* 큰 시작 버튼 1개 */}
            <button
              type="button"
              data-tutorial="study-start-btn"
              onClick={() => startUnifiedStudy()}
              className="game-btn game-btn-mint kid-cta w-full gap-2"
            >
              <Play className="w-6 h-6 fill-[#2B180E]" />
              <span>
                {subjectLabel} {UNIFIED_LEVEL_META[effectiveLevel].short} 시작!
              </span>
            </button>

            {/* 보조 체험 버튼 1개 (영어 단어장 / 수학 개념 탐구 / 한글 자모 놀이터) */}
            <button
              type="button"
              onClick={() => {
                playClickSound();
                if (subject === 'english') setShowEnglishWordbook(true);
                else if (subject === 'math') setShowMathLab(true);
                else setShowKoreanLab(true);
              }}
              className="game-btn game-btn-secondary w-full py-2 text-[17px]"
            >
              {subject === 'english'
                ? '📖 영어 단어장 구경하기'
                : subject === 'math'
                  ? '🧭 수학 개념 탐구 (시계·분수·도형)'
                  : '🔤 한글 자모 결합 놀이터'}
            </button>
          </div>
        </div>

        {/* 4) 오늘의 복습 (0개일 때는 부담 없는 한 줄 상태, 1개 이상일 때만 강조 버튼) */}
        {dueReviewItems.length > 0 ? (
          <button
            type="button"
            onClick={startNextDayReviewSet}
            className="shrink-0 game-btn game-btn-primary w-full py-2.5 px-3.5 text-[18px] justify-between"
          >
            <span className="flex items-center gap-2">
              <RotateCcw className="w-5 h-5 stroke-[2.6]" />
              <span>오늘의 복습 (별 1.5배)</span>
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#FFFDF7] text-[#2B180E] border-2 border-[#3D2314] font-num text-[16px]">
              {dueReviewItems.length}문제
            </span>
          </button>
        ) : (
          <div className="shrink-0 rounded-2xl bg-[#FFFDF7]/85 border border-[#3D2314]/25 px-3 py-2 flex items-center justify-between text-[15px] font-bold text-[#5C3D28]">
            <span className="flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4 shrink-0" />
              오늘의 복습
            </span>
            <span>0문제 · 복습할 오답이 없어요</span>
          </div>
        )}
      </section>
    );
  }

  // ==================== 2. 오답 복습 타임 안내 ====================
  if (phase === 'review_intro') {
    return (
      <section className="h-full overflow-y-auto p-4 flex flex-col items-center justify-center">
        <div className="kid-panel w-full p-5 text-center space-y-4 animate-pop-in">
          <h2 className="kid-title">틀린 {wrongQueue.length}문제 다시 풀기</h2>
          <p className="kid-body">
            다시 맞히면 문제당 {STUDY_STARS_PER_CORRECT}별을 똑같이 받을 수 있어요!
          </p>
          <button
            type="button"
            onClick={startReviewLoop}
            className="game-btn game-btn-gold kid-cta w-full"
          >
            오답 복습 시작!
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
      : earnedQuestionStars + STUDY_SET_COMPLETE_BONUS;

    return (
      <section className="h-full overflow-y-auto p-4 flex flex-col items-center justify-center">
        <div className="kid-panel w-full overflow-hidden text-center animate-pop-in">
          <div className="bg-[#FFE066] border-b-[3px] border-[#3D2314] p-4">
            <h2 className="kid-title">
              {isNextDayReview ? '오늘의 복습 완료!' : '학습 완주 성공!'}
            </h2>
          </div>

          <div className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="kid-panel bg-[#FFF8E7] p-3">
                <div className="kid-sub">정답률</div>
                <div className="text-[28px] font-extrabold font-num text-[#2B180E]">
                  {accuracy}%
                </div>
              </div>
              <div className="kid-panel bg-[#FFF3B0] p-3">
                <div className="kid-sub">받은 별</div>
                <div className="text-[28px] font-extrabold font-num text-[#B45309]">
                  +{totalEarned}★
                </div>
              </div>
            </div>

            {isNextDayReview && reviewCappedNotice && (
              <p className="kid-sub">
                오늘 복습 추가 별 상한({DAILY_NEXT_DAY_REVIEW_STAR_CAP}★)에 도달했어요.
              </p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setActiveTab('room');
                }}
                className="game-btn game-btn-sky text-[18px] gap-1.5"
              >
                <Home className="w-5 h-5" />
                내 방
              </button>
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setActiveTab('adventure');
                }}
                className="game-btn game-btn-primary text-[18px] gap-1.5"
              >
                <Swords className="w-5 h-5" />
                모험
              </button>
            </div>

            <button
              type="button"
              onClick={exitToSetup}
              className="game-btn game-btn-gold w-full text-[19px]"
            >
              다른 문제 더 풀기
            </button>
          </div>
        </div>

        {showPromoteModal &&
          effectiveLevel < 4 &&
          createPortal(
            <div
              className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#3D2314]/65 p-4"
              role="dialog"
              aria-modal="true"
            >
              <div className="game-modal-frame w-full max-w-sm p-5 text-center space-y-3 animate-pop-in">
                <h3 className="kid-title">단계 마스터 달성!</h3>
                <p className="kid-body">
                  90% 이상을 3번 연속 맞혔어요! 다음 단계에 도전할까요?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPromoteModal(false)}
                    className="game-btn game-btn-secondary text-[18px]"
                  >
                    유지
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLevel((effectiveLevel + 1) as UnifiedLevel);
                      setShowPromoteModal(false);
                      setPhase('setup');
                    }}
                    className="game-btn game-btn-mint text-[18px]"
                  >
                    다음 단계!
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )}
      </section>
    );
  }

  // ==================== 4. 문제 풀이 화면 ====================
  if (!currentQuestion) return null;
  const isReviewMode = phase === 'review';
  const em = currentQuestion.englishMeta;

  return (
    <section
      className={
        isKeyboardOpen
          ? 'h-full overflow-y-auto px-2.5 py-2 space-y-2'
          : 'h-full overflow-y-auto px-3 py-2 flex flex-col justify-between gap-2.5'
      }
    >
      {/* 상단: [나가기]와 [현재 / 전체]만 유지 */}
      <div className="shrink-0 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={exitToSetup}
          className="game-btn game-btn-secondary px-3 py-1.5 text-[17px] gap-1.5"
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.8]" />
          <span>나가기</span>
        </button>

        <div className="px-3.5 py-1.5 rounded-2xl bg-[#FFFDF7] border-2 border-[#3D2314] text-[18px] font-extrabold font-num text-[#2B180E]">
          {isReviewMode ? '복습 ' : ''}
          {currentIdx + 1} / {questions.length}
        </div>
      </div>

      {/* 문제 본문 카드 (큰 글씨 + 자동/원터치 큰 소리 듣기 버튼) */}
      <div className="kid-panel p-3.5 space-y-2.5">
        {(clip || em) && (
          <div className="flex items-center gap-2 flex-wrap">
            {em ? (
              <>
                {em.mode === 'definition' && (
                  <>
                    <button
                      type="button"
                      onClick={() => listen(speechRate, em.definitionEn, 'en-US')}
                      className="game-btn game-btn-sky px-3.5 text-[17px] gap-1.5"
                    >
                      <Volume2 className="w-5 h-5" />
                      풀이 듣기
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound();
                        setShowHintBox((v) => !v);
                      }}
                      className="game-btn game-btn-secondary px-3 text-[16px] gap-1"
                    >
                      <Lightbulb className="w-4 h-4 text-[#D97706]" />
                      한글 힌트
                    </button>
                  </>
                )}
                {em.mode === 'blank' && (
                  <>
                    <button
                      type="button"
                      onClick={() => listen(speechRate, em.exampleEn, 'en-US')}
                      className="game-btn game-btn-sky px-3.5 text-[17px] gap-1.5"
                    >
                      <Volume2 className="w-5 h-5" />
                      예문 듣기
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound();
                        setShowHintBox((v) => !v);
                      }}
                      className="game-btn game-btn-secondary px-3 text-[16px] gap-1"
                    >
                      <Lightbulb className="w-4 h-4 text-[#D97706]" />
                      풀이 힌트
                    </button>
                  </>
                )}
                {em.mode === 'meaning' && (
                  <>
                    <button
                      type="button"
                      onClick={() => listen(speechRate, em.word, 'en-US')}
                      className="game-btn game-btn-sky px-3.5 text-[17px] gap-1.5"
                    >
                      <Volume2 className="w-5 h-5" />
                      단어 듣기
                    </button>
                    <button
                      type="button"
                      onClick={() => listen(speechRate, em.definitionEn, 'en-US')}
                      className="game-btn game-btn-secondary px-3 text-[16px] gap-1"
                    >
                      <Volume2 className="w-5 h-5" />
                      풀이 듣기
                    </button>
                  </>
                )}
                {em.mode === 'spelling' && (
                  <>
                    <button
                      type="button"
                      onClick={() => listen(speechRate, em.word, 'en-US')}
                      className="game-btn game-btn-sky px-3.5 text-[17px] gap-1.5"
                    >
                      <Volume2 className="w-5 h-5" />
                      단어 듣기
                    </button>
                    <button
                      type="button"
                      onClick={() => listen(speechRate, em.exampleEn, 'en-US')}
                      className="game-btn game-btn-gold px-3 text-[16px] gap-1"
                    >
                      <Volume2 className="w-5 h-5" />
                      Sentence 듣기
                    </button>
                  </>
                )}
              </>
            ) : (
              clip && (
                <>
                  <button
                    type="button"
                    onClick={() => listen(1)}
                    className={`game-btn px-4 text-[18px] gap-1.5 ${
                      audioBlockedHint ? 'game-btn-primary animate-pulse' : 'game-btn-sky'
                    }`}
                  >
                    <Volume2 className="w-6 h-6" />
                    {audioBlockedHint ? '눌러서 듣기' : graded ? '다시 듣기' : '소리 듣기'}
                  </button>
                  <button
                    type="button"
                    onClick={() => listen(0.7)}
                    className="game-btn game-btn-gold px-3.5 text-[17px] gap-1"
                  >
                    <Snail className="w-5 h-5" />
                    느리게
                  </button>
                </>
              )
            )}
          </div>
        )}

        {showHintBox && em && (
          <div className="rounded-xl bg-[#FEF3C7] border border-[#D97706] px-3 py-2 text-[17px] font-extrabold text-[#92400E]">
            {em.mode === 'definition' ? `한글 힌트: ${em.meaningKo}` : `풀이 힌트: ${em.definitionEn}`}
          </div>
        )}

        <h3 className="text-[24px] font-extrabold text-[#2B180E] leading-snug break-keep">
          {currentQuestion.prompt}
        </h3>

        {currentQuestion.subPrompt && (
          <div className="rounded-2xl bg-[#FFF8E7] border-2 border-[#3D2314]/25 px-4 py-3 text-center text-[26px] font-extrabold text-[#2B180E] whitespace-pre-line break-keep">
            {currentQuestion.subPrompt}
          </div>
        )}
      </div>

      {/* 유형별 풀이 */}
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

      {/* 채점 결과 및 해설 카드 */}
      {feedback && (
        <div
          ref={feedbackCardRef}
          className={`kid-panel p-4 space-y-3 animate-pop-in ${
            feedback.isCorrect ? 'bg-[#DCFCE7]' : 'bg-[#FFE4E6]'
          }`}
        >
          <div className="flex items-center gap-2 text-[20px] font-extrabold">
            {feedback.isCorrect ? (
              <>
                <CheckCircle2 className="w-6 h-6 text-[#15803D] shrink-0" />
                <span className="text-[#14532D]">
                  {sessionMode === 'next_day_review'
                    ? feedback.mastered
                      ? `복습 마스터! (+${feedback.grantedStars ?? NEXT_DAY_REVIEW_BONUS_PER_CORRECT}★)`
                      : `복습 성공! (+${feedback.grantedStars ?? NEXT_DAY_REVIEW_BONUS_PER_CORRECT}★)`
                    : `정답이에요! (+${STUDY_STARS_PER_CORRECT}★)`}
                </span>
              </>
            ) : (
              <>
                <XCircle className="w-6 h-6 text-[#BE123C] shrink-0" />
                <span className="text-[#881337]">
                  정답은 ‘{feedback.answerText}’예요
                </span>
              </>
            )}
          </div>

          <p className="text-[18px] font-bold text-[#2B180E] leading-relaxed break-keep">
            {feedback.explanation}
          </p>

          <button
            type="button"
            onClick={handleNextQuestion}
            className="game-btn game-btn-gold kid-cta w-full gap-2"
          >
            <span>
              {currentIdx + 1 >= questions.length ? '결과 보기' : '다음 문제'}
            </span>
            <ArrowRight className="w-6 h-6 stroke-[3]" />
          </button>
        </div>
      )}
    </section>
  );
}
