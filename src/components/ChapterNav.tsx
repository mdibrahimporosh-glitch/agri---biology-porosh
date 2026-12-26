import React from 'react';
import {BookOpen, FileText, Layers, Save, ShieldAlert, Timer} from 'lucide-react';
import {ChapterId, ChapterMasteryStats, ChapterMeta} from '../types/study';
import {toBnDigits} from '../utils/quizEngine';

export type ActiveTab = 'study' | 'mistakes' | 'golden';

interface ChapterNavProps {
  chapters: ChapterMeta[];
  activeTab: ActiveTab;
  activeChapterId: ChapterId;
  chapterMastery: Record<ChapterId, ChapterMasteryStats>;
  totalCompletedTypes: number;
  totalTypesCount: number;
  totalMastered: number;
  totalQuestions: number;
  mistakeCount: number;
  onSelectTab: (tab: ActiveTab) => void;
  onSelectChapter: (chapterId: ChapterId) => void;
  onOpenMiniMock: () => void;
  onOpenAgriFlashcards: () => void;
  onOpenBackup: () => void;
}

export const ChapterNav: React.FC<ChapterNavProps> = ({
  chapters,
  activeTab,
  activeChapterId,
  chapterMastery,
  totalCompletedTypes,
  totalTypesCount,
  totalMastered,
  totalQuestions,
  mistakeCount,
  onSelectTab,
  onSelectChapter,
  onOpenMiniMock,
  onOpenAgriFlashcards,
  onOpenBackup,
}) => {
  const overallPercent =
    totalQuestions > 0 ? Math.round((totalMastered / totalQuestions) * 100) : 0;
  const totalAgriQuestions = chapters.reduce((sum, ch) => sum + ch.agriQuestionCount, 0);

  return (
    <section
      aria-label="অধ্যায় ও স্টাডি নেভিগেশন"
      className="mx-auto max-w-7xl px-4 pt-5 pb-2 sm:px-6 lg:px-8"
    >
      {/* Row 1: Editorial Intro + Compact Mastery Progress */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--ink-primary)] [text-wrap:balance]">
            কৃষি গুচ্ছ জীববিজ্ঞান · ব্যাচ ১–৩
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            শীর্ষ {toBnDigits(chapters.length)}টি অধ্যায় · {toBnDigits(totalTypesCount)}টি মাস্টার টাইপ ·{' '}
            {toBnDigits(totalAgriQuestions)}টি আসল AGRI GST প্রশ্ন ও {toBnDigits(totalQuestions)}টি ইউনিক প্র্যাকটিস MCQ
          </p>
        </div>

        <div className="w-full lg:max-w-md shrink-0">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm font-medium text-[var(--ink-secondary)] tabular-nums">
            <span>সামগ্রিক মাস্টারি</span>
            <span className="text-xs sm:text-sm font-semibold text-[var(--ink-primary)]">
              টাইপ: {toBnDigits(totalCompletedTypes)}/{toBnDigits(totalTypesCount)} · প্রশ্ন:{' '}
              {toBnDigits(totalMastered)}/{toBnDigits(totalQuestions)} ({toBnDigits(overallPercent)}%)
            </span>
          </div>
          <div
            className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]"
            role="progressbar"
            aria-valuenow={overallPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="সামগ্রিক মাস্টারি অগ্রগতি"
          >
            <div
              className="h-full rounded-full bg-[var(--accent-emerald)] transition-all duration-300"
              style={{width: `${overallPercent}%`}}
            />
          </div>
        </div>
      </div>

      {/* Row 2: Primary View Tabs + Quick Action Buttons (single neat row on desktop) */}
      <div className="mb-4 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <div
          role="tablist"
          aria-label="মূল ভিউ"
          className="flex w-full items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 lg:w-auto lg:min-w-[400px]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'study'}
            onClick={() => onSelectTab('study')}
            className={`min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'study'
                ? 'bg-[var(--bg-elevated)] text-[var(--ink-primary)] font-semibold'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>অধ্যায়</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'mistakes'}
            onClick={() => onSelectTab('mistakes')}
            className={`min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'mistakes'
                ? 'bg-[var(--bg-elevated)] text-[var(--ink-primary)] font-semibold'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <ShieldAlert
              className={`h-4 w-4 shrink-0 ${
                mistakeCount > 0 ? 'text-[var(--accent-crimson)]' : ''
              }`}
            />
            <span>
              ভুলের খাতা{mistakeCount > 0 ? ` (${toBnDigits(mistakeCount)})` : ''}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'golden'}
            onClick={() => onSelectTab('golden')}
            className={`min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'golden'
                ? 'bg-[var(--bg-elevated)] text-[var(--ink-primary)] font-semibold'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span>গোল্ডেন শিট</span>
          </button>
        </div>

        {/* Quick Study Sprints: Mini-Mock (20), Agri-Unique Flashcards, Backup/Restore */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-center lg:gap-2">
          <button
            type="button"
            onClick={onOpenMiniMock}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] px-3.5 py-2 text-sm font-semibold text-[var(--accent-emerald)] hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
          >
            <Timer className="h-4 w-4 shrink-0" />
            <span>মিনি-মক টেস্ট</span>
          </button>

          <button
            type="button"
            onClick={onOpenAgriFlashcards}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] px-3.5 py-2 text-sm font-semibold text-[var(--accent-amber)] hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
          >
            <Layers className="h-4 w-4 shrink-0" />
            <span>কৃষি-ইউনিক ফ্ল্যাশকার্ড</span>
          </button>

          <button
            type="button"
            onClick={onOpenBackup}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-sm font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Save className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />
            <span>ব্যাকআপ / রিস্টোর</span>
          </button>
        </div>
      </div>

      {/* Responsive Multi-Row Chapter Selector Grid (symmetric 3x3 on tablet/desktop for 9 chapters) */}
      {activeTab === 'study' && (
        <nav aria-label="অধ্যায় তালিকা">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3">
            {chapters.map((ch) => {
              const isSelected = ch.id === activeChapterId;
              const stats = chapterMastery[ch.id] ?? {
                mastered: 0,
                total: 40,
                completedTypes: 0,
                totalTypes: 5,
                percent: 0,
              };
              const done = stats.total > 0 && stats.mastered >= stats.total;
              const inProgress = !done && stats.percent > 0;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onSelectChapter(ch.id)}
                  aria-current={isSelected ? 'page' : undefined}
                  className={`relative overflow-hidden min-h-[64px] w-full rounded-xl border px-3.5 pt-2.5 pb-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent-emerald)] bg-[var(--accent-emerald)] text-[var(--on-accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 text-sm font-semibold">
                    <span className="truncate">
                      {toBnDigits(ch.order)}. {ch.shortTitle}
                    </span>
                    {done ? (
                      <span aria-label="সম্পন্ন" className="shrink-0 font-bold">
                        ✓
                      </span>
                    ) : inProgress ? (
                      <span
                        className={`shrink-0 text-xs font-semibold tabular-nums ${
                          isSelected ? 'text-[var(--on-accent)]/95' : 'text-[var(--accent-emerald)]'
                        }`}
                      >
                        {toBnDigits(stats.percent)}%
                      </span>
                    ) : null}
                  </div>
                  <div
                    className={`mt-1 text-[11px] sm:text-xs leading-snug tabular-nums ${
                      isSelected ? 'text-[var(--on-accent)]/90' : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    {toBnDigits(stats.completedTypes)}/{toBnDigits(stats.totalTypes)} টাইপ ·{' '}
                    {toBnDigits(stats.mastered)}/{toBnDigits(stats.total)} প্রশ্ন (
                    {toBnDigits(stats.percent)}%)
                  </div>
                  {/* Slim 3px Chapter Progress Strip */}
                  <div
                    aria-hidden="true"
                    className={`absolute inset-x-0 bottom-0 h-[3px] ${
                      isSelected ? 'bg-[var(--on-accent)]/25' : 'bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div
                      className={`h-full transition-all duration-300 ${
                        isSelected ? 'bg-[var(--on-accent)]' : 'bg-[var(--accent-emerald)]'
                      }`}
                      style={{width: `${stats.percent}%`}}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </section>
  );
};
