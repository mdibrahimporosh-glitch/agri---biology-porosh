import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  RotateCw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {ALL_QUESTIONS, BATCH1_CHAPTERS, TYPES_BY_ID} from '../data/index';
import {MCQ, MockTestRecord} from '../types/study';
import {
  evaluateMockTest,
  formatTimerBn,
  generateBalancedMockDeck,
  MOCK_DURATION_SECONDS,
  MockEvaluation,
  toBnDigits,
} from '../utils/quizEngine';
import {
  playCompletionChime,
  playSoftClick,
  playVictory,
} from '../utils/soundEffects';
import {CelebrationCanvas} from './CelebrationCanvas';
import {RichText} from './RichText';

const OPTION_LETTERS = ['ক', 'খ', 'গ', 'ঘ'];

function getMockRankBadge(evaluation: MockEvaluation): {
  badge: string;
  subtitle: string;
  tone: 'emerald' | 'amber' | 'neutral';
} {
  if (evaluation.accuracyPercent >= 80 && (evaluation.accuracyPercent >= 90 || evaluation.netScore >= 14)) {
    return {
      badge: '🏆 টপ মেরিট জোন!',
      subtitle: 'অসাধারণ নির্ভুলতা! কৃষি গুচ্ছের মেরিট পজিশনের জন্য দারুণ প্রস্তুতি!',
      tone: 'emerald',
    };
  }
  if (evaluation.accuracyPercent >= 80 || evaluation.netScore >= 13) {
    return {
      badge: '🔥 দারুণ স্কোর!',
      subtitle: 'চমৎকার গতি! দুর্বল টাইপগুলো ঝালিয়ে নিলেই টপ মেরিট জোনে পৌঁছে যাবে!',
      tone: 'emerald',
    };
  }
  if (evaluation.accuracyPercent >= 60) {
    return {
      badge: '🔥 দারুণ স্কোর!',
      subtitle: 'ভালো ভিত্তি তৈরি হয়েছে—নেগেটিভ মার্কিং কমিয়ে আরও এগিয়ে যাও!',
      tone: 'amber',
    };
  }
  return {
    badge: '💪 আরও একটু প্র্যাকটিস করো!',
    subtitle: 'নিচের দুর্বল মাস্টার টাইপগুলো রিভিশন দিলেই পরের মকে স্কোর লাফিয়ে বাড়বে!',
    tone: 'neutral',
  };
}

interface MiniMockModalProps {
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onCompleteMock: (record: MockTestRecord, wrongQuestions: {q: MCQ; selected: number}[]) => void;
  onPracticeWeakType: (typeId: string) => void;
  onClose: () => void;
}

export const MiniMockModal: React.FC<MiniMockModalProps> = ({
  soundEnabled = true,
  onToggleSound,
  onCompleteMock,
  onPracticeWeakType,
  onClose,
}) => {
  const [questions, setQuestions] = useState<MCQ[]>(() =>
    generateBalancedMockDeck(
      ALL_QUESTIONS,
      BATCH1_CHAPTERS.map((c) => c.id)
    )
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | undefined>>({});
  const [secondsLeft, setSecondsLeft] = useState(MOCK_DURATION_SECONDS);
  const [submitted, setSubmitted] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const hasPlayedSubmitSoundRef = useRef(false);

  const chapterTitleMap = useMemo(
    () => Object.fromEntries(BATCH1_CHAPTERS.map((c) => [c.id, c.shortTitle])),
    []
  );

  const evaluation: MockEvaluation | null = useMemo(
    () => (submitted ? evaluateMockTest(questions, answers) : null),
    [answers, questions, submitted]
  );

  const handleSubmit = () => {
    if (submitted) return;
    setSubmitted(true);
    const result = evaluateMockTest(questions, answers);

    if (!hasPlayedSubmitSoundRef.current) {
      hasPlayedSubmitSoundRef.current = true;
      if (result.accuracyPercent >= 80) {
        playVictory(result.accuracyPercent === 100);
      } else {
        playCompletionChime();
      }
    }

    const wrongEntries: {q: MCQ; selected: number}[] = [];
    for (const q of questions) {
      const sel = answers[q.id];
      if (sel !== undefined && sel !== q.correctIndex) {
        wrongEntries.push({q, selected: sel});
      }
    }
    onCompleteMock(
      {
        id: `mock_${Date.now()}`,
        completedAt: Date.now(),
        totalQuestions: result.totalQuestions,
        correct: result.correct,
        wrong: result.wrong,
        skipped: result.skipped,
        netScore: result.netScore,
        durationSec: MOCK_DURATION_SECONDS - secondsLeft,
        weakestTypeIds: result.weakestTypes.slice(0, 3).map((t) => t.typeId),
      },
      wrongEntries
    );
  };

  // 12-minute countdown timer
  useEffect(() => {
    if (submitted) return;
    if (secondsLeft <= 0) {
      handleSubmit();
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, submitted]);

  const handleRestart = () => {
    hasPlayedSubmitSoundRef.current = false;
    setQuestions(
      generateBalancedMockDeck(
        ALL_QUESTIONS,
        BATCH1_CHAPTERS.map((c) => c.id)
      )
    );
    setCurrentIndex(0);
    setAnswers({});
    setSecondsLeft(MOCK_DURATION_SECONDS);
    setSubmitted(false);
    setShowReview(false);
  };

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.values(answers).filter((v) => v !== undefined).length;
  const rankInfo = evaluation ? getMockRankBadge(evaluation) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="কৃষি গুচ্ছ মিনি-মক টেস্ট"
    >
      <div className="flex h-[96dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] sm:h-auto sm:max-h-[92vh] sm:rounded-2xl">
        {/* Top Bar */}
        <div className="shrink-0 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[var(--ink-primary)] truncate">
              কৃষি গুচ্ছ মিনি-মক টেস্ট (২০ প্রশ্ন)
            </h2>
            <p className="text-sm text-[var(--ink-secondary)]">
              {submitted
                ? 'ফলাফল ও দুর্বল টাইপ বিশ্লেষণ'
                : `উত্তর দেওয়া হয়েছে ${toBnDigits(answeredCount)}/${toBnDigits(questions.length)} · ভুল উত্তরে -০.২৫`}
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!submitted && (
              <div
                aria-label="মক টেস্টের বাকি সময়"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono-num text-sm font-semibold ${
                  secondsLeft <= 60
                    ? 'border-[var(--accent-crimson-border)] bg-[var(--accent-crimson-soft)] text-[var(--accent-crimson)]'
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
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4 text-[var(--accent-emerald)]" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[var(--ink-secondary)]" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="মিনি-মক বন্ধ করো"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {submitted && evaluation && rankInfo ? (
            <div className="space-y-6">
              {/* Net Score Summary + Celebration Canvas on >= 80% accuracy */}
              <div className="relative overflow-hidden rounded-2xl border border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] p-5 text-center">
                {evaluation.accuracyPercent >= 80 && (
                  <CelebrationCanvas isFlawless={evaluation.accuracyPercent === 100} />
                )}

                <div className="relative z-10">
                  <div className="mb-2.5 flex justify-center">
                    <span
                      className={`animate-victory-badge inline-flex items-center rounded-full border px-3.5 py-1 text-xs sm:text-sm font-bold ${
                        rankInfo.tone === 'emerald'
                          ? 'border-[var(--accent-emerald-border)] bg-[var(--bg-card)] text-[var(--accent-emerald)]'
                          : rankInfo.tone === 'amber'
                          ? 'border-[var(--accent-amber-border)] bg-[var(--bg-card)] text-[var(--accent-amber)]'
                          : 'border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--ink-primary)]'
                      }`}
                    >
                      {rankInfo.badge}
                    </span>
                  </div>

                  <div className="text-sm font-semibold text-[var(--accent-emerald)]">
                    মোট নিট নম্বর (-০.২৫ নেগেটিভ মার্কিংসহ)
                  </div>
                  <div className="mt-1 font-mono-num text-4xl font-bold text-[var(--ink-primary)]">
                    {toBnDigits(evaluation.netScore)} / {toBnDigits(evaluation.maxScore)}
                  </div>
                  <p className="mx-auto mt-1.5 max-w-md text-xs sm:text-sm text-[var(--ink-secondary)]">
                    {rankInfo.subtitle}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-[var(--ink-primary)]">
                    <span>সঠিক: {toBnDigits(evaluation.correct)}</span>
                    <span aria-hidden="true">·</span>
                    <span>ভুল: {toBnDigits(evaluation.wrong)}</span>
                    <span aria-hidden="true">·</span>
                    <span>বাদ: {toBnDigits(evaluation.skipped)}</span>
                    <span aria-hidden="true">·</span>
                    <span>সঠিকতা: {toBnDigits(evaluation.accuracyPercent)}%</span>
                  </div>
                </div>
              </div>

              {/* Chapter-wise Breakdown */}
              <div>
                <h3 className="mb-2.5 text-sm font-semibold text-[var(--ink-secondary)]">
                  অধ্যায়ভিত্তিক পারফরম্যান্স
                </h3>
                <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)]">
                  <table className="w-full min-w-[420px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                        <th className="px-3.5 py-2.5 font-semibold text-[var(--ink-primary)]">অধ্যায়</th>
                        <th className="px-3 py-2.5 font-semibold text-[var(--ink-primary)]">সঠিক</th>
                        <th className="px-3 py-2.5 font-semibold text-[var(--ink-primary)]">ভুল</th>
                        <th className="px-3 py-2.5 font-semibold text-[var(--ink-primary)]">নিট নম্বর</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {evaluation.chapterBreakdown.map((cb) => (
                        <tr key={cb.chapterId}>
                          <td className="px-3.5 py-2.5 font-medium text-[var(--ink-primary)]">
                            {chapterTitleMap[cb.chapterId] ?? cb.chapterId}
                          </td>
                          <td className="px-3 py-2.5 font-mono-num text-[var(--accent-emerald)]">
                            {toBnDigits(cb.correct)}/{toBnDigits(cb.total)}
                          </td>
                          <td className="px-3 py-2.5 font-mono-num text-[var(--accent-crimson)]">
                            {toBnDigits(cb.wrong)}
                          </td>
                          <td className="px-3 py-2.5 font-mono-num font-semibold text-[var(--ink-primary)]">
                            {toBnDigits(cb.netScore)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Weakest Types Breakdown */}
              <div>
                <h3 className="mb-2.5 text-sm font-semibold text-[var(--accent-crimson)]">
                  সবচেয়ে দুর্বল মাস্টার টাইপ (আগে রিভিশন দাও)
                </h3>
                {evaluation.weakestTypes.length === 0 ? (
                  <p className="rounded-xl border border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] p-4 text-sm text-[var(--ink-primary)]">
                    দারুণ! একটিও ভুল বা বাদ পড়া প্রশ্ন নেই — সব টাইপেই ১০০% সঠিকতা!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {evaluation.weakestTypes.slice(0, 5).map((wt) => {
                      const typeInfo = TYPES_BY_ID[wt.typeId];
                      if (!typeInfo) return null;
                      return (
                        <div
                          key={wt.typeId}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold text-[var(--ink-primary)]">
                              {chapterTitleMap[wt.chapterId]} · টাইপ #{toBnDigits(typeInfo.order)}
                            </div>
                            <p className="text-sm text-[var(--ink-secondary)]">
                              {typeInfo.title} (ভুল {toBnDigits(wt.wrong)}, বাদ {toBnDigits(wt.skipped)})
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onPracticeWeakType(wt.typeId)}
                            className="min-h-[44px] shrink-0 rounded-xl border border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] px-3.5 text-sm font-semibold text-[var(--accent-emerald)] hover:opacity-90 cursor-pointer"
                          >
                            প্র্যাকটিস করো →
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Toggle Answer Review */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowReview((prev) => !prev)}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-sm font-semibold text-[var(--ink-primary)] cursor-pointer"
                >
                  {showReview ? 'উত্তরপত্র লুকাও' : '২০টি প্রশ্নের ব্যাখ্যাসহ উত্তরপত্র দেখো'}
                </button>

                {showReview && (
                  <div className="mt-4 space-y-3">
                    {questions.map((q, idx) => {
                      const sel = answers[q.id];
                      const isCorrect = sel === q.correctIndex;
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4"
                        >
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className="font-semibold text-[var(--ink-secondary)]">
                              প্রশ্ন {toBnDigits(idx + 1)} · {q.yearTag}
                            </span>
                            <span
                              className={`font-semibold ${
                                sel === undefined
                                  ? 'text-[var(--accent-amber)]'
                                  : isCorrect
                                  ? 'text-[var(--accent-emerald)]'
                                  : 'text-[var(--accent-crimson)]'
                              }`}
                            >
                              {sel === undefined
                                ? 'বাদ দেওয়া হয়েছে'
                                : isCorrect
                                ? 'সঠিক (+১)'
                                : 'ভুল (-০.২৫)'}
                            </span>
                          </div>
                          <p className="mt-1.5 text-base font-medium text-[var(--ink-primary)]">
                            <RichText text={q.question} />
                          </p>
                          <p className="mt-2 text-sm font-semibold text-[var(--accent-emerald)]">
                            সঠিক উত্তর: ({OPTION_LETTERS[q.correctIndex]}){' '}
                            <RichText text={q.options[q.correctIndex]} />
                          </p>
                          {sel !== undefined && !isCorrect && (
                            <p className="mt-1 text-sm text-[var(--accent-crimson)]">
                              তোমার উত্তর: ({OPTION_LETTERS[sel]}){' '}
                              <RichText text={q.options[sel]} />
                            </p>
                          )}
                          <p className="mt-2 text-sm leading-[1.75] text-[var(--ink-secondary)]">
                            <RichText text={q.explanation} />
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : currentQuestion ? (
            <div>
              {/* Question Number Quick Jump Strip */}
              <div className="no-scrollbar mb-5 flex items-center gap-1.5 overflow-x-auto pb-1">
                {questions.map((q, idx) => {
                  const isCurrent = idx === currentIndex;
                  const isAnswered = answers[q.id] !== undefined;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      aria-label={`প্রশ্ন ${toBnDigits(idx + 1)}`}
                      className={`min-h-[44px] min-w-[44px] shrink-0 rounded-lg border font-mono-num text-sm font-semibold transition-colors cursor-pointer ${
                        isCurrent
                          ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald)] text-[var(--on-accent)]'
                          : isAnswered
                          ? 'border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      {toBnDigits(idx + 1)}
                    </button>
                  );
                })}
              </div>

              <div className="mb-2 flex items-center justify-between text-sm text-[var(--ink-secondary)]">
                <span>
                  প্রশ্ন {toBnDigits(currentIndex + 1)}/{toBnDigits(questions.length)} ·{' '}
                  {chapterTitleMap[currentQuestion.chapterId]}
                </span>
                <span className="font-medium text-[var(--accent-amber)]">
                  {currentQuestion.yearTag}
                </span>
              </div>

              <h3 className="text-lg sm:text-xl font-semibold leading-[1.7] text-[var(--ink-primary)]">
                <RichText text={currentQuestion.question} />
              </h3>

              <div className="mt-5 grid grid-cols-1 gap-2.5 md:grid-cols-2 md:gap-3">
                {currentQuestion.options.map((opt, idx) => {
                  const isSelected = answers[currentQuestion.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        playSoftClick();
                        setAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: prev[currentQuestion.id] === idx ? undefined : idx,
                        }));
                      }}
                      className={`min-h-[54px] h-full w-full flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-base leading-[1.65] transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)] text-[var(--ink-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-sm font-semibold ${
                            isSelected
                              ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald)] text-[var(--on-accent)]'
                              : 'border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--ink-primary)]'
                          }`}
                        >
                          {OPTION_LETTERS[idx]}
                        </span>
                        <span>
                          <RichText text={opt} />
                        </span>
                      </span>
                      {isSelected && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--accent-emerald)]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {answers[currentQuestion.id] !== undefined && (
                <p className="mt-3 text-sm text-[var(--ink-secondary)]">
                  টিপ: নেগেটিভ মার্কিং (-০.২৫) এড়াতে নির্বাচিত অপশনে আবার ট্যাপ করে উত্তর বাদ দিতে
                  পারো।
                </p>
              )}
            </div>
          ) : null}
        </div>

        {/* Bottom Thumb-Zone Bar */}
        <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 pt-3 safe-bottom sm:px-6">
          {submitted ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-sm sm:text-base font-semibold text-[var(--ink-primary)] cursor-pointer"
              >
                বন্ধ করো
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-emerald)] px-4 text-sm sm:text-base font-semibold text-[var(--on-accent)] cursor-pointer"
              >
                <RotateCw className="h-4 w-4" />
                <span>নতুন মিনি-মক দাও</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                disabled={currentIndex === 0}
                aria-label="আগের প্রশ্ন"
                className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm font-semibold text-[var(--ink-primary)] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] px-4 text-sm sm:text-base font-semibold text-[var(--accent-amber)] hover:opacity-90 whitespace-nowrap cursor-pointer"
              >
                <Flag className="h-4 w-4 shrink-0" />
                <span>জমা দাও</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  currentIndex + 1 < questions.length
                    ? setCurrentIndex((i) => i + 1)
                    : handleSubmit()
                }
                className="min-h-[48px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-emerald)] px-4 text-sm sm:text-base font-semibold text-[var(--on-accent)] hover:bg-[var(--accent-emerald-hover)] whitespace-nowrap cursor-pointer"
              >
                <span>
                  {currentIndex + 1 < questions.length ? 'পরবর্তী প্রশ্ন' : 'ফাইনাল জমা'}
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
