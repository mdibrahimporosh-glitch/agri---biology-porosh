import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import {MasterType, MCQ, UserProgress} from '../types/study';
import {QUESTIONS_BY_ID} from '../data/index';
import {
  advanceQuizStep,
  formatTimerBn,
  initMistakeQuizState,
  initTypeQuizState,
  QuizState,
  submitQuizAnswer,
  toBnDigits,
  undoQuizAnswer,
} from '../utils/quizEngine';
import {
  playCorrect,
  playStreakMilestone,
  playVictory,
  playWrong,
} from '../utils/soundEffects';
import {CelebrationCanvas} from './CelebrationCanvas';
import {RichText} from './RichText';

const OPTION_LETTERS = ['ক', 'খ', 'গ', 'ঘ'];
const QUESTION_SECONDS = 25;

type StreakTier = 'normal' | 'heating' | 'fire' | 'unstoppable';

interface StreakSnapshot {
  current: number;
  best: number;
}

interface StreakToast {
  id: number;
  text: string;
  tier: Exclude<StreakTier, 'normal'>;
}

const EMBER_DOTS = [
  {left: '10%', delay: '0s', duration: '1.8s', size: 'h-1.5 w-1.5'},
  {left: '24%', delay: '0.45s', duration: '2.1s', size: 'h-1 w-1'},
  {left: '39%', delay: '0.2s', duration: '1.7s', size: 'h-1.5 w-1.5'},
  {left: '54%', delay: '0.7s', duration: '2.0s', size: 'h-1 w-1'},
  {left: '68%', delay: '0.35s', duration: '1.85s', size: 'h-1.5 w-1.5'},
  {left: '82%', delay: '0.9s', duration: '2.15s', size: 'h-1 w-1'},
  {left: '92%', delay: '0.15s', duration: '1.9s', size: 'h-1.5 w-1.5'},
];

const FLAWLESS_VICTORY_MESSAGES = [
  'এক রাউন্ডেই ক্লিন সুইপ—তোমার প্রস্তুতি এখন আনস্টপেবল!',
  'একদম ফাটিয়ে দিয়েছো! এই টাইপ থেকে কৃষি গুচ্ছে ১ নম্বর নিশ্চিত!',
  'শূন্য ভুলে শতভাগ মাস্টারি! কৃষি গুচ্ছের মেরিট লিস্টের পথে দারুণ এক ধাপ!',
];

const MASTERY_VICTORY_MESSAGES = [
  'দুর্দান্ত ফোকাস! এভাবেই প্রতিটি টাইপ দখলে নিয়ে নাও!',
  'একদম ফাটিয়ে দিয়েছো! এই টাইপ থেকে কৃষি গুচ্ছে ১ নম্বর নিশ্চিত!',
  'প্রতিটি ভুল সংশোধন করে ১০০% আয়ত্ত করেছো—এই অধ্যবসায়ই কৃষি গুচ্ছে সাফল্য আনবে!',
];

const MISTAKE_VICTORY_MESSAGES = [
  'দুর্দান্ত কামব্যাক! ভুলের খাতার প্রতিটি প্রশ্ন এখন তোমার হাতের মুঠোয়!',
  'দারুণ ফোকাস! পুরোনো সব ভুল জয় করে তোমার প্রস্তুতি আরও নির্ভুল হলো!',
];

function getStreakTier(streak: number): StreakTier {
  if (streak >= 7) return 'unstoppable';
  if (streak >= 5) return 'fire';
  if (streak >= 3) return 'heating';
  return 'normal';
}

function getStreakPillLabel(streak: number): string {
  const bn = toBnDigits(streak);
  if (streak >= 7) return `${bn}x আনস্টপেবল!`;
  if (streak >= 5) return `${bn}x আগুন!`;
  if (streak >= 3) return `${bn}x ফর্মে!`;
  return `${bn}x স্ট্রিক`;
}

function buildStreakToast(streak: number): StreakToast | null {
  if (streak < 3) return null;
  const bn = toBnDigits(streak);
  if (streak >= 10) {
    return {
      id: Date.now(),
      text: `👑 ${bn}x লেজেন্ডারি স্ট্রিক! কৃষি গুচ্ছ হাতের মুঠোয়!`,
      tier: 'unstoppable',
    };
  }
  if (streak >= 7) {
    return {
      id: Date.now(),
      text: `⚡ ${bn}x আনস্টপেবল! একদম প্রো লেভেল!`,
      tier: 'unstoppable',
    };
  }
  if (streak >= 5) {
    return {
      id: Date.now(),
      text:
        streak === 5
          ? `🔥 ${bn}x ফায়ার মোড! থামানো যাচ্ছে না!`
          : `🔥 ${bn}x ফায়ার মোড! অপ্রতিরোধ্য গতি!`,
      tier: 'fire',
    };
  }
  return {
    id: Date.now(),
    text:
      streak === 3
        ? `🔥 ${bn}x স্ট্রিক! দারুণ ফর্মে আছো!`
        : `🔥 ${bn}x স্ট্রিক! দারুণ ছন্দে এগোচ্ছো!`,
    tier: 'heating',
  };
}

interface QuizModalProps {
  mode: 'type' | 'mistakes';
  masterType?: MasterType;
  typeQuestions?: MCQ[];
  mistakeQuestionIds?: string[];
  nextMasterType?: MasterType | null;
  progress: UserProgress;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onUpdateProgress: (nextProgress: UserProgress) => void;
  onClose: () => void;
  onGoToNextType?: (nextTypeId: string) => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({
  mode,
  masterType,
  typeQuestions = [],
  mistakeQuestionIds = [],
  nextMasterType,
  progress,
  soundEnabled = true,
  onToggleSound,
  onUpdateProgress,
  onClose,
  onGoToNextType,
}) => {
  const [quiz, setQuiz] = useState<QuizState>(() =>
    mode === 'type' && masterType
      ? initTypeQuizState(masterType.id, typeQuestions, progress)
      : initMistakeQuizState(mistakeQuestionIds)
  );
  const [secondsLeft, setSecondsLeft] = useState<number>(QUESTION_SECONDS);

  // Live session streak tracking (with exact snapshot for Undo / Z)
  const [currentStreak, setCurrentStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [streakBeforeLastAnswer, setStreakBeforeLastAnswer] =
    useState<StreakSnapshot | null>(null);
  const [streakToast, setStreakToast] = useState<StreakToast | null>(null);
  const victoryPlayedRef = useRef<boolean>(false);

  // Re-initialize cleanly if user clicks "পরবর্তী টাইপে যাও →"
  useEffect(() => {
    if (mode === 'type' && masterType) {
      setQuiz(initTypeQuizState(masterType.id, typeQuestions, progress));
      setSecondsLeft(QUESTION_SECONDS);
      setCurrentStreak(0);
      setBestStreak(0);
      setStreakBeforeLastAnswer(null);
      setStreakToast(null);
      victoryPlayedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [masterType?.id, mode]);

  // Auto-clear floating streak toast after animation completes
  useEffect(() => {
    if (!streakToast) return;
    const timer = window.setTimeout(() => {
      setStreakToast((curr) => (curr?.id === streakToast.id ? null : curr));
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [streakToast]);

  // 25-second non-locking timer (continues into negative overtime without locking options)
  useEffect(() => {
    if (quiz.isComplete || quiz.selectedOption !== null) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [quiz.isComplete, quiz.selectedOption, quiz.currentIndex, quiz.roundNumber]);

  const isFlawlessVictory = quiz.roundNumber === 1 && quiz.wrongInSession === 0;

  // Trigger celebratory victory fanfare once on 100% completion
  useEffect(() => {
    if (quiz.isComplete && !victoryPlayedRef.current) {
      victoryPlayedRef.current = true;
      playVictory(isFlawlessVictory);
    }
  }, [isFlawlessVictory, quiz.isComplete]);

  const currentQuestionId = quiz.deckIds[quiz.currentIndex];
  const currentQuestion: MCQ | undefined = currentQuestionId
    ? QUESTIONS_BY_ID[currentQuestionId]
    : undefined;

  const handleSelectOption = useCallback(
    (optionIdx: number) => {
      if (!currentQuestion || quiz.selectedOption !== null || quiz.isComplete) return;

      const isCorrect = optionIdx === currentQuestion.correctIndex;
      setStreakBeforeLastAnswer({current: currentStreak, best: bestStreak});

      if (isCorrect) {
        const nextStreak = currentStreak + 1;
        const nextBest = Math.max(bestStreak, nextStreak);
        setCurrentStreak(nextStreak);
        setBestStreak(nextBest);

        const isMilestone =
          nextStreak === 3 ||
          nextStreak === 5 ||
          nextStreak === 7 ||
          nextStreak === 10 ||
          (nextStreak > 10 && nextStreak % 5 === 0);

        if (isMilestone) {
          playStreakMilestone(nextStreak);
        } else {
          playCorrect(nextStreak);
        }

        const toast = buildStreakToast(nextStreak);
        setStreakToast(toast);
      } else {
        setCurrentStreak(0);
        setStreakToast(null);
        playWrong();
      }

      const {nextState, nextProgress} = submitQuizAnswer(
        quiz,
        currentQuestion,
        optionIdx,
        progress
      );
      setQuiz(nextState);
      onUpdateProgress(nextProgress);
    },
    [bestStreak, currentQuestion, currentStreak, onUpdateProgress, progress, quiz]
  );

  const handleUndo = useCallback(() => {
    if (quiz.selectedOption === null || !quiz.lastUndo) return;
    const {nextState, nextProgress} = undoQuizAnswer(quiz, progress);
    setQuiz(nextState);
    onUpdateProgress(nextProgress);

    if (streakBeforeLastAnswer !== null) {
      setCurrentStreak(streakBeforeLastAnswer.current);
      setBestStreak(streakBeforeLastAnswer.best);
      setStreakBeforeLastAnswer(null);
    }
    setStreakToast(null);
  }, [onUpdateProgress, progress, quiz, streakBeforeLastAnswer]);

  const handleNext = useCallback(() => {
    if (quiz.selectedOption === null || quiz.isComplete) return;
    const nextState = advanceQuizStep(quiz);
    setQuiz(nextState);
    setSecondsLeft(QUESTION_SECONDS);
    setStreakBeforeLastAnswer(null);
    setStreakToast(null);
  }, [quiz]);

  // Keyboard shortcuts: 1-4 answer, Z undo, Enter/Space next, Escape close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (quiz.isComplete) return;

      if (quiz.selectedOption === null) {
        if (e.key === '1') handleSelectOption(0);
        else if (e.key === '2') handleSelectOption(1);
        else if (e.key === '3') handleSelectOption(2);
        else if (e.key === '4') handleSelectOption(3);
      } else {
        if (e.key.toLowerCase() === 'z') {
          e.preventDefault();
          handleUndo();
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleNext();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handleSelectOption, handleUndo, onClose, quiz.isComplete, quiz.selectedOption]);

  const isOvertime = secondsLeft < 0;
  const isLowTime = secondsLeft >= 0 && secondsLeft <= 5;
  const titleText =
    mode === 'type' && masterType
      ? `টাইপ #${toBnDigits(masterType.order)} · ${masterType.title}`
      : 'ভুলের খাতা রিভিশন প্র্যাকটিস';

  const activeTier: StreakTier = quiz.isComplete ? 'normal' : getStreakTier(currentStreak);

  const modalAuraClass =
    activeTier === 'unstoppable'
      ? 'quiz-modal-unstoppable'
      : activeTier === 'fire'
      ? 'quiz-modal-fire'
      : activeTier === 'heating'
      ? 'quiz-modal-heating'
      : '';

  const progressBarTierClass =
    activeTier === 'unstoppable'
      ? 'quiz-progress-unstoppable'
      : activeTier === 'fire'
      ? 'quiz-progress-fire'
      : activeTier === 'heating'
      ? 'quiz-progress-heating'
      : 'quiz-progress-normal';

  const totalDeckCount = Math.max(1, quiz.deckIds.length);
  const completedStepCount = quiz.isComplete
    ? totalDeckCount
    : quiz.currentIndex + (quiz.selectedOption !== null ? 1 : 0);
  const roundProgressPercent = Math.min(
    100,
    Math.round((completedStepCount / totalDeckCount) * 100)
  );

  const victoryCopy = useMemo(() => {
    const seed = (masterType?.order ?? 1) + quiz.correctInSession + bestStreak;
    if (mode === 'mistakes') {
      return {
        rankPill:
          isFlawlessVictory
            ? '🏆 ক্লিন সুইপ · ফ্ললেস মাস্টার!'
            : bestStreak >= 5
            ? '🔥 ফায়ার স্ট্রিক চ্যাম্পিয়ন!'
            : '✨ ১০০% মাস্টারি অর্জিত!',
        headline: 'সব ভুল সফলভাবে সংশোধিত ✓',
        message: MISTAKE_VICTORY_MESSAGES[seed % MISTAKE_VICTORY_MESSAGES.length],
      };
    }

    const pool = isFlawlessVictory ? FLAWLESS_VICTORY_MESSAGES : MASTERY_VICTORY_MESSAGES;
    return {
      rankPill: isFlawlessVictory
        ? '🏆 ক্লিন সুইপ · ফ্ললেস মাস্টার!'
        : bestStreak >= 5
        ? '🔥 ফায়ার স্ট্রিক চ্যাম্পিয়ন!'
        : '✨ ১০০% মাস্টারি অর্জিত!',
      headline: isFlawlessVictory
        ? 'টাইপ ১০০% কমপ্লিট — ক্লিন সুইপ! ✓'
        : 'টাইপ ১০০% কমপ্লিট ✓',
      message: pool[seed % pool.length],
    };
  }, [bestStreak, isFlawlessVictory, masterType?.order, mode, quiz.correctInSession]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="প্র্যাকটিস কুইজ"
    >
      <div
        className={`flex h-[95dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] transition-shadow duration-300 sm:h-auto sm:max-h-[90vh] sm:rounded-2xl ${modalAuraClass}`}
      >
        {/* Top Modal Header */}
        <div
          className={`relative shrink-0 overflow-hidden border-b border-[var(--border-subtle)] px-4 pt-3 pb-2.5 sm:px-6 ${
            activeTier === 'unstoppable' || activeTier === 'fire'
              ? 'bg-[var(--accent-amber-soft)]/55'
              : activeTier === 'heating'
              ? 'bg-[var(--accent-amber-soft)]/30'
              : ''
          }`}
        >
          {/* Subtle rising CSS ember dots during 5x+ Fire Mode */}
          {(activeTier === 'fire' || activeTier === 'unstoppable') && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              {EMBER_DOTS.map((dot, idx) => (
                <span
                  key={idx}
                  style={{
                    left: dot.left,
                    bottom: '4px',
                    animationDelay: dot.delay,
                    animationDuration: dot.duration,
                  }}
                  className={`animate-fire-ember absolute rounded-full ${dot.size} ${
                    activeTier === 'unstoppable'
                      ? 'bg-[var(--accent-amber)]'
                      : 'bg-[var(--accent-crimson)]'
                  }`}
                />
              ))}
            </div>
          )}

          <div className="relative z-10 flex items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
                <span
                  className={
                    quiz.roundKind === 'mistake_revision'
                      ? 'text-[var(--accent-amber)]'
                      : 'text-[var(--accent-emerald)]'
                  }
                >
                  {quiz.roundKind === 'mistake_revision'
                    ? 'ভুলের রিভিশন রাউন্ড'
                    : 'ইউনিক রাউন্ড'}
                </span>
                {!quiz.isComplete && (
                  <>
                    <span aria-hidden="true" className="text-[var(--ink-secondary)]">
                      ·
                    </span>
                    <span className="tabular-nums text-[var(--ink-primary)]">
                      {toBnDigits(quiz.currentIndex + 1)}/{toBnDigits(quiz.deckIds.length)}
                    </span>
                  </>
                )}
              </div>
              <p className="truncate text-sm text-[var(--ink-secondary)]">{titleText}</p>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Dynamic Live Combo Streak Pill (visible when streak >= 2) */}
              {!quiz.isComplete && currentStreak >= 2 && (
                <div
                  role="status"
                  aria-label={`টানা সঠিক স্ট্রিক ${toBnDigits(currentStreak)}`}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                    activeTier === 'unstoppable'
                      ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] shadow-sm'
                      : activeTier === 'fire'
                      ? 'border-[var(--accent-crimson-border)] bg-[var(--accent-crimson-soft)] text-[var(--accent-crimson)]'
                      : activeTier === 'heating'
                      ? 'border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                      : 'border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]'
                  }`}
                >
                  <Flame
                    className={`h-4 w-4 shrink-0 ${
                      currentStreak >= 3 ? 'animate-flame-flicker' : ''
                    }`}
                  />
                  <span>{getStreakPillLabel(currentStreak)}</span>
                </div>
              )}

              {!quiz.isComplete && (
                <div
                  aria-label="প্রশ্নের সময়"
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono-num text-sm font-semibold ${
                    isOvertime
                      ? 'border-[var(--accent-crimson-border)] bg-[var(--accent-crimson-soft)] text-[var(--accent-crimson)]'
                      : isLowTime
                      ? 'border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-primary)]'
                  }`}
                >
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>{formatTimerBn(secondsLeft)}</span>
                </div>
              )}

              {onToggleSound && (
                <button
                  type="button"
                  onClick={onToggleSound}
                  aria-label={soundEnabled ? 'সাউন্ড বন্ধ করো' : 'সাউন্ড চালু করো'}
                  aria-pressed={soundEnabled}
                  title={soundEnabled ? 'সাউন্ড চালু আছে' : 'সাউন্ড বন্ধ আছে'}
                  className="min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-4 w-4 text-[var(--accent-emerald)]" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-[var(--ink-secondary)]" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Sleek Animated Round Progress Bar */}
          <div
            className="relative z-10 mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]"
            role="progressbar"
            aria-valuenow={roundProgressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`রাউন্ড অগ্রগতি ${toBnDigits(roundProgressPercent)}%`}
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ease-out ${progressBarTierClass}`}
              style={{width: `${roundProgressPercent}%`}}
            />
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="relative flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {/* Brief Floating Streak Micro-Toast Callout */}
          {!quiz.isComplete && streakToast && (
            <div
              key={streakToast.id}
              aria-live="polite"
              className="pointer-events-none sticky top-0 z-20 -mb-2 flex justify-center"
            >
              <div
                className={`animate-streak-toast inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs sm:text-sm font-bold shadow-sm ${
                  streakToast.tier === 'unstoppable'
                    ? 'border-[var(--accent-amber)] bg-[var(--bg-card)] text-[var(--accent-amber)]'
                    : streakToast.tier === 'fire'
                    ? 'border-[var(--accent-crimson-border)] bg-[var(--bg-card)] text-[var(--accent-crimson)]'
                    : 'border-[var(--accent-amber-border)] bg-[var(--bg-card)] text-[var(--accent-amber)]'
                }`}
              >
                <span>{streakToast.text}</span>
              </div>
            </div>
          )}

          {quiz.isComplete ? (
            <div className="relative overflow-hidden rounded-2xl py-5 text-center sm:py-7">
              <CelebrationCanvas isFlawless={isFlawlessVictory} />

              <div className="relative z-10">
                {/* Layered Animated Victory Emblem */}
                <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="animate-victory-ring absolute inset-0 rounded-full border-2 border-[var(--accent-emerald-border)]"
                  />
                  <span
                    aria-hidden="true"
                    className="animate-victory-ring-delayed absolute inset-1 rounded-full border border-[var(--accent-amber-border)]"
                  />
                  <Sparkles
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 h-4 w-4 text-[var(--accent-amber)]"
                  />
                  <Sparkles
                    aria-hidden="true"
                    className="absolute -bottom-0.5 -left-1 h-3.5 w-3.5 text-[var(--accent-emerald)]"
                  />

                  <div
                    className={`animate-victory-badge relative flex h-16 w-16 items-center justify-center rounded-2xl border-2 shadow-sm ${
                      isFlawlessVictory
                        ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                        : 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]'
                    }`}
                  >
                    {isFlawlessVictory ? (
                      <Crown className="h-8 w-8" />
                    ) : bestStreak >= 5 ? (
                      <Trophy className="h-8 w-8" />
                    ) : (
                      <Award className="h-8 w-8" />
                    )}
                  </div>
                </div>

                {/* Dynamic Achievement / Rank Pill */}
                <div className="mt-4 flex justify-center">
                  <span
                    className={`animate-victory-badge inline-flex items-center rounded-full border px-3.5 py-1 text-xs sm:text-sm font-bold ${
                      isFlawlessVictory
                        ? 'border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                        : bestStreak >= 5
                        ? 'border-[var(--accent-crimson-border)] bg-[var(--accent-crimson-soft)] text-[var(--accent-crimson)]'
                        : 'border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]'
                    }`}
                  >
                    {victoryCopy.rankPill}
                  </span>
                </div>

                <h2 className="mt-3 text-xl sm:text-2xl font-bold text-[var(--ink-primary)]">
                  {victoryCopy.headline}
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm sm:text-base leading-[1.8] text-[var(--ink-secondary)]">
                  {victoryCopy.message}
                </p>

                {/* 3-Card Animated Stagger-Reveal Stats Grid */}
                <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-2.5 sm:gap-3">
                  <div className="victory-stagger-1 rounded-xl border border-[var(--accent-emerald-border)] bg-[var(--bg-elevated)] p-3 sm:p-3.5">
                    <div className="text-xs sm:text-sm text-[var(--ink-secondary)]">
                      সঠিক উত্তর
                    </div>
                    <div className="mt-1 font-mono-num text-xl sm:text-2xl font-bold text-[var(--accent-emerald)]">
                      {toBnDigits(quiz.correctInSession)}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-[var(--accent-emerald)]">
                      ১০০% নির্ভুল
                    </div>
                  </div>

                  <div className="victory-stagger-2 rounded-xl border border-[var(--accent-amber-border)] bg-[var(--bg-elevated)] p-3 sm:p-3.5">
                    <div className="text-xs sm:text-sm text-[var(--ink-secondary)]">
                      সেরা স্ট্রিক
                    </div>
                    <div className="mt-1 inline-flex items-center justify-center gap-1 font-mono-num text-xl sm:text-2xl font-bold text-[var(--accent-amber)]">
                      <Flame className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                      <span>{toBnDigits(bestStreak)}x</span>
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-[var(--accent-amber)]">
                      {bestStreak >= 5
                        ? 'ফায়ার মোড!'
                        : bestStreak >= 3
                        ? 'দারুণ ছন্দ!'
                        : 'স্থির ফোকাস'}
                    </div>
                  </div>

                  <div className="victory-stagger-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 sm:p-3.5">
                    <div className="text-xs sm:text-sm text-[var(--ink-secondary)]">
                      রাউন্ড সংখ্যা
                    </div>
                    <div className="mt-1 font-mono-num text-xl sm:text-2xl font-bold text-[var(--ink-primary)]">
                      {toBnDigits(quiz.roundNumber)}
                    </div>
                    <div
                      className={`mt-0.5 text-xs font-semibold ${
                        quiz.roundNumber === 1
                          ? 'text-[var(--accent-emerald)]'
                          : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      {quiz.roundNumber === 1 ? 'ক্লিন সুইপ!' : 'সম্পূর্ণ আয়ত্ত'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : currentQuestion ? (
            <div key={`${quiz.roundNumber}-${quiz.currentIndex}-${currentQuestion.id}`}>
              {/* Question Year Tag & Text */}
              <div className="mb-2 flex items-center justify-between gap-2 text-sm text-[var(--ink-secondary)]">
                <span className="font-medium text-[var(--accent-amber)]">
                  {currentQuestion.yearTag}
                </span>
                {isOvertime && (
                  <span className="text-sm font-medium text-[var(--accent-crimson)]">
                    অতিরিক্ত সময় চলছে (উত্তর দেওয়া যাবে)
                  </span>
                )}
              </div>

              <h3 className="text-lg sm:text-xl font-semibold leading-[1.7] text-[var(--ink-primary)]">
                <RichText text={currentQuestion.question} />
              </h3>

              {/* 4 Thumb-Friendly MCQ Options (>= 48px), 2x2 grid on md+ */}
              <div className="mt-5 grid grid-cols-1 gap-2.5 md:grid-cols-2 md:gap-3">
                {currentQuestion.options.map((opt, idx) => {
                  const isAnswered = quiz.selectedOption !== null;
                  const isSelected = quiz.selectedOption === idx;
                  const isCorrectOpt = idx === currentQuestion.correctIndex;

                  let stateClasses =
                    'border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]';
                  let feedbackAnimClass = '';

                  if (isAnswered) {
                    if (isCorrectOpt) {
                      stateClasses =
                        'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--ink-primary)]';
                      if (isSelected) {
                        feedbackAnimClass = 'animate-quiz-pop';
                      }
                    } else if (isSelected && !isCorrectOpt) {
                      stateClasses =
                        'border-[var(--accent-crimson)] bg-[var(--accent-crimson-soft)] text-[var(--ink-primary)]';
                      feedbackAnimClass = 'animate-quiz-shake';
                    } else {
                      stateClasses =
                        'border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--ink-secondary)] opacity-75';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelectOption(idx)}
                      className={`relative min-h-[54px] h-full w-full flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-base leading-[1.65] transition-colors ${stateClasses} ${feedbackAnimClass} ${
                        !isAnswered ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      {/* Tactile Floating "+১ সঠিক!" / "+১ 🔥" Micro-Pop Badge */}
                      {isAnswered && isSelected && isCorrectOpt && (
                        <span
                          aria-hidden="true"
                          className="animate-float-up-fade pointer-events-none absolute -top-2.5 right-3 z-10 inline-flex items-center rounded-full border border-[var(--accent-emerald-border)] bg-[var(--bg-card)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-emerald)] shadow-sm"
                        >
                          {currentStreak >= 2 ? '+১ 🔥' : '+১ সঠিক!'}
                        </span>
                      )}

                      <span className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-sm font-semibold ${
                            isAnswered && isCorrectOpt
                              ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald)] text-[var(--on-accent)]'
                              : isAnswered && isSelected && !isCorrectOpt
                              ? 'border-[var(--accent-crimson)] bg-[var(--accent-crimson)] text-[var(--on-accent)]'
                              : 'border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--ink-primary)]'
                          }`}
                        >
                          {OPTION_LETTERS[idx]}
                        </span>
                        <span>
                          <RichText text={opt} />
                        </span>
                      </span>

                      {isAnswered && isCorrectOpt && (
                        <CheckCircle2
                          aria-label="সঠিক উত্তর"
                          className="h-5 w-5 shrink-0 text-[var(--accent-emerald)]"
                        />
                      )}
                      {isAnswered && isSelected && !isCorrectOpt && (
                        <XCircle
                          aria-label="ভুল উত্তর"
                          className="h-5 w-5 shrink-0 text-[var(--accent-crimson)]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Instant Unique Explanation + Memory Trick */}
              {quiz.selectedOption !== null && (
                <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div
                    className={`rounded-xl border p-4 ${
                      quiz.selectedOption === currentQuestion.correctIndex
                        ? 'border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)]'
                        : 'border-[var(--accent-crimson-border)] bg-[var(--accent-crimson-soft)]'
                    }`}
                  >
                    <div
                      className={`text-sm font-semibold ${
                        quiz.selectedOption === currentQuestion.correctIndex
                          ? 'text-[var(--accent-emerald)]'
                          : 'text-[var(--accent-crimson)]'
                      }`}
                    >
                      {quiz.selectedOption === currentQuestion.correctIndex
                        ? 'সঠিক উত্তর ✓'
                        : 'ভুল উত্তর — রিভিশন রাউন্ডে আবার আসবে'}
                    </div>
                    <p className="mt-1.5 text-sm sm:text-[0.95rem] leading-[1.8] text-[var(--ink-primary)]">
                      <RichText text={currentQuestion.explanation} />
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] p-3.5">
                    <div className="text-sm font-semibold text-[var(--accent-amber)]">
                      মনে রাখার শর্টকাট
                    </div>
                    <p className="mt-1 text-sm sm:text-[0.95rem] leading-[1.75] text-[var(--ink-primary)]">
                      <RichText text={currentQuestion.memoryTrick} />
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Bottom Thumb-Zone Action Bar (>= 48px targets) */}
        <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 pt-3 safe-bottom sm:px-6">
          {quiz.isComplete ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-sm sm:text-base font-semibold text-[var(--ink-primary)] hover:opacity-90 cursor-pointer"
              >
                <X className="h-4 w-4 shrink-0" />
                <span>বন্ধ করো</span>
              </button>

              {mode === 'type' && nextMasterType && onGoToNextType && (
                <button
                  type="button"
                  onClick={() => onGoToNextType(nextMasterType.id)}
                  className="cta-victory-shimmer relative overflow-hidden min-h-[48px] flex-[1.6] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-emerald)] px-4 text-sm sm:text-base font-semibold text-[var(--on-accent)] hover:bg-[var(--accent-emerald-hover)] shadow-sm cursor-pointer"
                >
                  <span>পরবর্তী টাইপে যাও</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)] whitespace-nowrap cursor-pointer"
              >
                <X className="h-4 w-4 shrink-0" />
                <span>বন্ধ করো</span>
              </button>

              <button
                type="button"
                onClick={handleUndo}
                disabled={quiz.selectedOption === null || !quiz.lastUndo}
                title="ভুল ক্লিক হলে আনডু করো (কীবোর্ড: Z)"
                className={`min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                  quiz.selectedOption !== null && quiz.lastUndo
                    ? 'border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] hover:opacity-90 cursor-pointer'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--ink-secondary)] opacity-50 cursor-not-allowed'
                }`}
              >
                <RotateCcw className="h-4 w-4 shrink-0" />
                <span>আনডু</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                disabled={quiz.selectedOption === null}
                className={`min-h-[48px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 text-sm sm:text-base font-semibold whitespace-nowrap transition-colors ${
                  quiz.selectedOption !== null
                    ? 'bg-[var(--accent-emerald)] text-[var(--on-accent)] hover:bg-[var(--accent-emerald-hover)] cursor-pointer'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] opacity-60 cursor-not-allowed'
                }`}
              >
                <span>
                  {quiz.currentIndex + 1 === quiz.deckIds.length
                    ? quiz.roundMistakeIds.length > 0
                      ? 'ভুলের রিভিশন শুরু'
                      : 'ফলাফল দেখো'
                    : 'পরবর্তী প্রশ্ন'}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
