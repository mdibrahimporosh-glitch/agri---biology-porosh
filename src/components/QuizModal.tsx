import React, {useCallback, useEffect, useState} from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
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
import {RichText} from './RichText';

const OPTION_LETTERS = ['ক', 'খ', 'গ', 'ঘ'];
const QUESTION_SECONDS = 25;

interface QuizModalProps {
  mode: 'type' | 'mistakes';
  masterType?: MasterType;
  typeQuestions?: MCQ[];
  mistakeQuestionIds?: string[];
  nextMasterType?: MasterType | null;
  progress: UserProgress;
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

  // Re-initialize if user clicks "পরবর্তী টাইপে যাও →"
  useEffect(() => {
    if (mode === 'type' && masterType) {
      setQuiz(initTypeQuizState(masterType.id, typeQuestions, progress));
      setSecondsLeft(QUESTION_SECONDS);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [masterType?.id, mode]);

  // 25-second non-locking timer (continues into negative overtime without locking options)
  useEffect(() => {
    if (quiz.isComplete || quiz.selectedOption !== null) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [quiz.isComplete, quiz.selectedOption, quiz.currentIndex, quiz.roundNumber]);

  const currentQuestionId = quiz.deckIds[quiz.currentIndex];
  const currentQuestion: MCQ | undefined = currentQuestionId
    ? QUESTIONS_BY_ID[currentQuestionId]
    : undefined;

  const handleSelectOption = useCallback(
    (optionIdx: number) => {
      if (!currentQuestion || quiz.selectedOption !== null || quiz.isComplete) return;
      const {nextState, nextProgress} = submitQuizAnswer(
        quiz,
        currentQuestion,
        optionIdx,
        progress
      );
      setQuiz(nextState);
      onUpdateProgress(nextProgress);
    },
    [currentQuestion, onUpdateProgress, progress, quiz]
  );

  const handleUndo = useCallback(() => {
    if (quiz.selectedOption === null || !quiz.lastUndo) return;
    const {nextState, nextProgress} = undoQuizAnswer(quiz, progress);
    setQuiz(nextState);
    onUpdateProgress(nextProgress);
  }, [onUpdateProgress, progress, quiz]);

  const handleNext = useCallback(() => {
    if (quiz.selectedOption === null || quiz.isComplete) return;
    const nextState = advanceQuizStep(quiz);
    setQuiz(nextState);
    setSecondsLeft(QUESTION_SECONDS);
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="প্র্যাকটিস কুইজ"
    >
      <div className="flex h-[95dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] sm:h-auto sm:max-h-[90vh] sm:rounded-2xl">
        {/* Top Modal Header */}
        <div className="shrink-0 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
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
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {quiz.isComplete ? (
            <div className="py-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]">
                <Sparkles className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl sm:text-2xl font-bold text-[var(--ink-primary)]">
                {mode === 'type' ? 'টাইপ ১০০% কমপ্লিট ✓' : 'সব ভুল সফলভাবে সংশোধিত ✓'}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm sm:text-base leading-[1.8] text-[var(--ink-secondary)]">
                {mode === 'type'
                  ? 'এই টাইপের প্রতিটি ইউনিক প্রশ্ন তুমি নির্ভুলভাবে সমাধান করেছ। কোনো ভুল অবশিষ্ট নেই।'
                  : 'ভুলের খাতার সবগুলো প্রশ্ন তুমি সঠিক উত্তরে আয়ত্ত করে নিয়েছ!'}
              </p>

              <div className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-3">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                  <div className="text-sm text-[var(--ink-secondary)]">সঠিক উত্তর</div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-[var(--accent-emerald)]">
                    {toBnDigits(quiz.correctInSession)}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                  <div className="text-sm text-[var(--ink-secondary)]">রাউন্ড সংখ্যা</div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-[var(--ink-primary)]">
                    {toBnDigits(quiz.roundNumber)}
                  </div>
                </div>
              </div>
            </div>
          ) : currentQuestion ? (
            <div>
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
                  if (isAnswered) {
                    if (isCorrectOpt) {
                      stateClasses =
                        'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--ink-primary)]';
                    } else if (isSelected && !isCorrectOpt) {
                      stateClasses =
                        'border-[var(--accent-crimson)] bg-[var(--accent-crimson-soft)] text-[var(--ink-primary)]';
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
                      className={`min-h-[54px] h-full w-full flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-base leading-[1.65] transition-colors ${stateClasses} ${
                        !isAnswered ? 'cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <span className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] text-sm font-semibold text-[var(--ink-primary)]">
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
                  className="min-h-[48px] flex-[1.6] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-emerald)] px-4 text-sm sm:text-base font-semibold text-[var(--on-accent)] hover:bg-[var(--accent-emerald-hover)] cursor-pointer"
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
