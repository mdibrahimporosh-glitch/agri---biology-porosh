import React, {useState} from 'react';
import {AlertTriangle, Zap} from 'lucide-react';
import {ALL_TYPES, BATCH1_CHAPTERS} from '../data/index';
import {ChapterId} from '../types/study';
import {toBnDigits} from '../utils/quizEngine';
import {RichText} from './RichText';

interface GoldenSheetProps {
  onStartTypeQuiz: (typeId: string) => void;
}

export const GoldenSheet: React.FC<GoldenSheetProps> = ({onStartTypeQuiz}) => {
  const [filterChapter, setFilterChapter] = useState<'all' | ChapterId>('all');

  const visibleTypes =
    filterChapter === 'all'
      ? ALL_TYPES
      : ALL_TYPES.filter((t) => t.chapterId === filterChapter);

  const chapterMap = Object.fromEntries(BATCH1_CHAPTERS.map((c) => [c.id, c]));

  return (
    <section aria-label="র‍্যাপিড রিভিউ গোল্ডেন শিট" className="mx-auto max-w-7xl px-4 pt-4 pb-16 sm:px-6 lg:px-8">
      <div className="mb-5">
        <h2 className="text-xl font-bold text-[var(--ink-primary)]">
          র‍্যাপিড রিভিউ গোল্ডেন শিট
        </h2>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          পরীক্ষার আগের রাতে ১৫ মিনিটে {toBnDigits(ALL_TYPES.length)}টি মাস্টার টাইপের ছন্দ, শর্টকাট ও ফাঁদ এক নজরে ঝালিয়ে
          নাও।
        </p>
      </div>

      {/* Chapter Filter Strip */}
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
          সব {toBnDigits(ALL_TYPES.length)}টি টাইপ
        </button>
        {BATCH1_CHAPTERS.map((ch) => (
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
            {toBnDigits(ch.order)}. {ch.shortTitle}
          </button>
        ))}
      </div>

      {/* Compact Scannable Golden Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {visibleTypes.map((mt) => {
          const ch = chapterMap[mt.chapterId];
          return (
            <article
              key={mt.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--ink-secondary)]">
                <span>
                  {ch?.shortTitle} · টাইপ #{toBnDigits(mt.order)}
                </span>
                <button
                  type="button"
                  onClick={() => onStartTypeQuiz(mt.id)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-soft)] cursor-pointer"
                >
                  <Zap className="h-4 w-4" />
                  <span>প্র্যাকটিস</span>
                </button>
              </div>

              <h3 className="mt-1 text-base sm:text-lg font-bold text-[var(--ink-primary)]">
                {mt.title}
              </h3>

              <div className="mt-3 rounded-xl border border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] p-3.5 text-sm sm:text-[0.95rem] leading-[1.8] text-[var(--ink-primary)]">
                <span className="font-semibold text-[var(--accent-amber)]">
                  {mt.memoryHookTitle}:{' '}
                </span>
                {mt.memoryHook}
              </div>

              <div className="mt-2.5 rounded-xl border border-[var(--accent-crimson-border)] bg-[var(--accent-crimson-soft)] p-3.5 text-sm leading-[1.75] text-[var(--ink-primary)]">
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-crimson)]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>ফাঁদ:</span>
                </span>{' '}
                <RichText text={mt.trap} />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
