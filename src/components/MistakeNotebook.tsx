import React, {useMemo, useState} from 'react';
import {CheckCircle2, Play, Trash2} from 'lucide-react';
import {BATCH1_CHAPTERS, QUESTIONS_BY_ID, TYPES_BY_ID} from '../data/index';
import {ChapterId, MistakeEntry} from '../types/study';
import {toBnDigits} from '../utils/quizEngine';
import {RichText} from './RichText';

const OPTION_LETTERS = ['ক', 'খ', 'গ', 'ঘ'];

interface MistakeNotebookProps {
  mistakes: Record<string, MistakeEntry>;
  onStartMistakeQuiz: (questionIds: string[]) => void;
  onRemoveMistake: (questionId: string) => void;
}

export const MistakeNotebook: React.FC<MistakeNotebookProps> = ({
  mistakes,
  onStartMistakeQuiz,
  onRemoveMistake,
}) => {
  const [filterChapter, setFilterChapter] = useState<'all' | ChapterId>('all');

  const entries = useMemo(() => {
    const list = Object.values(mistakes).sort((a, b) => b.updatedAt - a.updatedAt);
    if (filterChapter === 'all') return list;
    return list.filter((e) => e.chapterId === filterChapter);
  }, [filterChapter, mistakes]);

  const chapterMap = useMemo(
    () => Object.fromEntries(BATCH1_CHAPTERS.map((c) => [c.id, c.shortTitle])),
    []
  );

  const totalCount = Object.keys(mistakes).length;

  return (
    <section aria-label="ভুলের খাতা" className="mx-auto max-w-7xl px-4 pt-4 pb-16 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--ink-primary)]">
            ভুলের খাতা ({toBnDigits(totalCount)}টি প্রশ্ন)
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            কুইজ বা মিনি-মকে ভুল করা প্রশ্নগুলো এখানে জমা থাকে — সঠিক উত্তর দিলেই তালিকা থেকে মুছে
            যায়।
          </p>
        </div>

        {entries.length > 0 && (
          <button
            type="button"
            onClick={() => onStartMistakeQuiz(entries.map((e) => e.questionId))}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[var(--accent-emerald)] px-4 text-sm font-semibold text-[var(--on-accent)] hover:bg-[var(--accent-emerald-hover)] cursor-pointer"
          >
            <Play className="h-4 w-4 shrink-0" />
            <span>ভুলগুলো প্র্যাকটিস করো ({toBnDigits(entries.length)})</span>
          </button>
        )}
      </div>

      {/* Chapter Filter Strip */}
      {totalCount > 0 && (
        <div className="no-scrollbar mb-5 flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFilterChapter('all')}
            className={`min-h-[44px] shrink-0 rounded-xl border px-3.5 text-sm font-medium whitespace-nowrap cursor-pointer ${
              filterChapter === 'all'
                ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald)] text-[var(--on-accent)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-primary)]'
            }`}
          >
            সব অধ্যায় ({toBnDigits(totalCount)})
          </button>
          {BATCH1_CHAPTERS.map((ch) => {
            const count = Object.values(mistakes).filter((m) => m.chapterId === ch.id).length;
            if (count === 0) return null;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setFilterChapter(ch.id)}
                className={`min-h-[44px] shrink-0 rounded-xl border px-3.5 text-sm font-medium whitespace-nowrap cursor-pointer ${
                  filterChapter === ch.id
                    ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald)] text-[var(--on-accent)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-primary)]'
                }`}
              >
                {ch.shortTitle} ({toBnDigits(count)})
              </button>
            );
          })}
        </div>
      )}

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-lg font-bold text-[var(--ink-primary)]">
            কোনো ভুল জমে নেই!
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--ink-secondary)]">
            যেকোনো অধ্যায়ের টাইপ প্র্যাকটিস বা মিনি-মক টেস্টে ভুল করলে সেই প্রশ্ন ও শর্টকাট
            স্বয়ংক্রিয়ভাবে এখানে সংরক্ষিত হবে।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {entries.map((entry) => {
            const q = QUESTIONS_BY_ID[entry.questionId];
            if (!q) return null;
            const typeInfo = TYPES_BY_ID[entry.typeId];
            return (
              <article
                key={entry.questionId}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--ink-secondary)]">
                  <span>
                    {chapterMap[entry.chapterId]}
                    {typeInfo ? ` · টাইপ #${toBnDigits(typeInfo.order)}` : ''} · ভুল হয়েছে{' '}
                    {toBnDigits(entry.wrongCount)} বার
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveMistake(entry.questionId)}
                    aria-label="ভুলের খাতা থেকে মুছো"
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-primary)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>আয়ত্ত হয়েছে</span>
                  </button>
                </div>

                <h3 className="mt-2 text-base sm:text-lg font-semibold leading-[1.7] text-[var(--ink-primary)]">
                  <RichText text={q.question} />
                </h3>

                <div className="mt-3 space-y-1.5 text-sm sm:text-[0.95rem]">
                  <p className="font-semibold text-[var(--accent-emerald)]">
                    সঠিক উত্তর: ({OPTION_LETTERS[q.correctIndex]}){' '}
                    <RichText text={q.options[q.correctIndex]} />
                  </p>
                  {entry.lastSelectedIndex >= 0 &&
                    entry.lastSelectedIndex < q.options.length &&
                    entry.lastSelectedIndex !== q.correctIndex && (
                      <p className="text-[var(--accent-crimson)]">
                        তোমার ভুল উত্তর: ({OPTION_LETTERS[entry.lastSelectedIndex]}){' '}
                        <RichText text={q.options[entry.lastSelectedIndex]} />
                      </p>
                    )}
                </div>

                <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-sm leading-[1.75] text-[var(--ink-primary)]">
                  <RichText text={q.explanation} />
                </div>

                <div className="mt-2.5 rounded-xl border border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] p-3 text-sm leading-[1.75] text-[var(--ink-primary)]">
                  <span className="font-semibold text-[var(--accent-amber)]">শর্টকাট: </span>
                  <RichText text={q.memoryTrick} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
