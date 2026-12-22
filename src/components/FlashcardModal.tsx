import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Check, Eye, RotateCw, Sparkles, X} from 'lucide-react';
import {Flashcard} from '../types/study';
import {
  FlashcardSessionState,
  initFlashcardSession,
  rateFlashcard,
  toBnDigits,
} from '../utils/quizEngine';
import {RichText} from './RichText';

interface FlashcardModalProps {
  title: string;
  cards: Flashcard[];
  onMasterFlashcard: (cardId: string) => void;
  onClose: () => void;
}

export const FlashcardModal: React.FC<FlashcardModalProps> = ({
  title,
  cards,
  onMasterFlashcard,
  onClose,
}) => {
  const [session, setSession] = useState<FlashcardSessionState>(() =>
    initFlashcardSession(cards)
  );
  const [showHint, setShowHint] = useState(false);

  const cardMap = useMemo(
    () => Object.fromEntries(cards.map((c) => [c.id, c])),
    [cards]
  );

  const currentCard: Flashcard | undefined = session.queueIds[0]
    ? cardMap[session.queueIds[0]]
    : undefined;

  const handleFlip = useCallback(() => {
    if (session.isComplete) return;
    setSession((prev) => ({...prev, isFlipped: !prev.isFlipped}));
  }, [session.isComplete]);

  const handleRate = useCallback(
    (known: boolean) => {
      const {nextSession, masteredCardId} = rateFlashcard(session, known);
      setSession(nextSession);
      setShowHint(false);
      if (masteredCardId) {
        onMasterFlashcard(masteredCardId);
      }
    },
    [onMasterFlashcard, session]
  );

  const handleRestart = () => {
    setSession(initFlashcardSession(cards));
    setShowHint(false);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (session.isComplete) return;

      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleFlip();
      } else if (session.isFlipped && e.key === 'ArrowRight') {
        e.preventDefault();
        handleRate(true);
      } else if (session.isFlipped && e.key === 'ArrowLeft') {
        e.preventDefault();
        handleRate(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleFlip, handleRate, onClose, session.isComplete, session.isFlipped]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ফ্ল্যাশকার্ড স্প্রিন্ট"
    >
      <div className="flex h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] sm:h-auto sm:max-h-[88vh] sm:rounded-2xl">
        {/* Top Bar */}
        <div className="shrink-0 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[var(--accent-amber)]">
              ফ্ল্যাশকার্ড স্প্রিন্ট · বাকি {toBnDigits(session.queueIds.length)}/
              {toBnDigits(session.totalInitial)}
            </div>
            <p className="truncate text-sm text-[var(--ink-secondary)]">{title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ফ্ল্যাশকার্ড বন্ধ করো"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Progress Track */}
        <div className="h-1 w-full bg-[var(--bg-elevated)]">
          <div
            className="h-full bg-[var(--accent-emerald)] transition-all duration-200"
            style={{
              width: `${
                session.totalInitial > 0
                  ? Math.round((session.knownCount / session.totalInitial) * 100)
                  : 0
              }%`,
            }}
          />
        </div>

        {/* Center Card Stage */}
        <div className="flex flex-1 flex-col justify-center overflow-y-auto px-4 py-6 sm:px-6">
          {session.isComplete ? (
            <div className="py-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]">
                <Sparkles className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl sm:text-2xl font-bold text-[var(--ink-primary)]">
                ফ্ল্যাশকার্ড স্প্রিন্ট সম্পন্ন ✓
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[var(--ink-secondary)]">
                মোট {toBnDigits(session.totalInitial)}টি কার্ড সফলভাবে রিভিশন হয়েছে (আবার দেখা
                কার্ড: {toBnDigits(session.requeuedCount)} বার)।
              </p>
            </div>
          ) : currentCard ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={handleFlip}
                aria-label={session.isFlipped ? 'প্রশ্ন দেখো' : 'উত্তর দেখতে ট্যাপ করো'}
                className={`w-full min-h-[250px] sm:min-h-[300px] flex flex-col justify-between rounded-2xl border p-5 sm:p-8 text-left transition-colors cursor-pointer ${
                  session.isFlipped
                    ? 'border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-page)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-sm font-semibold">
                  <span
                    className={
                      session.isFlipped
                        ? 'text-[var(--accent-emerald)]'
                        : 'text-[var(--accent-amber)]'
                    }
                  >
                    {session.isFlipped ? 'সঠিক উত্তর' : 'প্রশ্ন / কনসেপ্ট'}
                  </span>
                  <span className="text-sm font-normal text-[var(--ink-secondary)]">
                    {session.isFlipped ? 'আবার উল্টাতে ট্যাপ করো' : 'উত্তর দেখতে ট্যাপ করো'}
                  </span>
                </div>

                <div className="my-5 text-lg sm:text-xl font-semibold leading-[1.75] text-[var(--ink-primary)]">
                  <RichText text={session.isFlipped ? currentCard.back : currentCard.front} />
                </div>

                <div className="text-sm text-[var(--ink-secondary)]">
                  {session.isFlipped ? (
                    <span>
                      শর্টকাট: <RichText text={currentCard.hint} />
                    </span>
                  ) : (
                    <span>স্পেসবার চাপো অথবা কার্ডে ট্যাপ করো</span>
                  )}
                </div>
              </button>

              {!session.isFlipped && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowHint((prev) => !prev)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-[var(--accent-amber)] hover:bg-[var(--accent-amber-soft)] transition-colors cursor-pointer"
                  >
                    <Eye className="h-4 w-4" />
                    <span>{showHint ? `হিন্ট: ${currentCard.hint}` : 'হিন্ট দেখো'}</span>
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Bottom Thumb-Zone Controls (>= 48px) */}
        <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 pt-3 safe-bottom sm:px-6">
          {session.isComplete ? (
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
                <span>আবার স্প্রিন্ট</span>
              </button>
            </div>
          ) : !session.isFlipped ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 text-sm font-semibold text-[var(--ink-primary)] cursor-pointer"
              >
                বন্ধ করো
              </button>
              <button
                type="button"
                onClick={handleFlip}
                className="min-h-[48px] flex-1 rounded-xl bg-[var(--accent-emerald)] px-4 text-base font-semibold text-[var(--on-accent)] hover:bg-[var(--accent-emerald-hover)] cursor-pointer"
              >
                উত্তর দেখো
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleRate(false)}
                className="min-h-[50px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] px-4 text-base font-semibold text-[var(--accent-amber)] hover:opacity-90 cursor-pointer"
              >
                <RotateCw className="h-4 w-4 shrink-0" />
                <span>আবার দেখব ↻</span>
              </button>
              <button
                type="button"
                onClick={() => handleRate(true)}
                className="min-h-[50px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-emerald)] px-4 text-base font-semibold text-[var(--on-accent)] hover:bg-[var(--accent-emerald-hover)] cursor-pointer"
              >
                <Check className="h-5 w-5 shrink-0" />
                <span>পারি ✓</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
