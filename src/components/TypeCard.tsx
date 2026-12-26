import React, {useState} from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  Zap,
} from 'lucide-react';
import {getDiagramForType} from '../data/diagrams';
import {MasterType, MemoryStrategy} from '../types/study';
import {toBnDigits} from '../utils/quizEngine';
import {RichText} from './RichText';
import {ScientificDiagramCard} from './ScientificDiagramCard';

interface TypeCardProps {
  masterType: MasterType;
  masteredCount: number;
  totalQuestions: number;
  flashcardCount: number;
  isResumed?: boolean;
  onStartQuiz: (typeId: string) => void;
  onStartFlashcards: (typeId: string) => void;
}

const STRATEGY_LABELS: Record<MemoryStrategy, string> = {
  rhyme: '🎵 ছন্দ',
  logic: '🧠 লজিক',
  table: '📊 ছক',
  fact: '⚡ ফ্যাক্ট',
};

export const TypeCard: React.FC<TypeCardProps> = ({
  masterType,
  masteredCount,
  totalQuestions,
  flashcardCount,
  isResumed = false,
  onStartQuiz,
  onStartFlashcards,
}) => {
  const [expanded, setExpanded] = useState(false);
  const percent = totalQuestions > 0 ? Math.round((masteredCount / totalQuestions) * 100) : 0;
  const isComplete = totalQuestions > 0 && masteredCount >= totalQuestions;
  const isPartial = !isComplete && masteredCount > 0;
  const diagram = getDiagramForType(masterType.id);

  return (
    <article
      id={`type-card-${masterType.id}`}
      data-type-id={masterType.id}
      data-resumed={isResumed ? 'true' : undefined}
      className={`scroll-mt-20 rounded-2xl border bg-[var(--bg-card)] p-4 sm:p-6 transition-all duration-300 ${
        isResumed
          ? `border-[var(--accent-emerald)] ring-2 ring-[var(--accent-emerald)] ring-offset-2 ring-offset-[var(--bg-page)] ${
              isComplete ? 'shadow-[inset_0_3px_0_0_var(--accent-emerald)]' : ''
            }`
          : isComplete
            ? 'border-[var(--accent-emerald-border)] ring-1 ring-[var(--accent-emerald-border)] shadow-[inset_0_3px_0_0_var(--accent-emerald)]'
            : 'border-[var(--border-subtle)]'
      }`}
      aria-labelledby={`type-title-${masterType.id}`}
    >
      {/* Metadata Header + Mastery Status Badge */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-sm text-[var(--ink-secondary)]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="font-semibold text-[var(--accent-emerald)]">
            টাইপ #{toBnDigits(masterType.order)}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {masterType.frequencyLabel
              ? masterType.frequencyLabel
              : `${toBnDigits(masterType.frequency)} বার এসেছে`}
          </span>
          <span aria-hidden="true">·</span>
          <span>{STRATEGY_LABELS[masterType.strategy]}</span>
        </div>

        {isComplete ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-soft)] px-2.5 py-0.5 text-xs sm:text-sm font-semibold text-[var(--accent-emerald)] tabular-nums whitespace-nowrap">
            <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span>
              ১০০% কমপ্লিট ({toBnDigits(masteredCount)}/{toBnDigits(totalQuestions)})
            </span>
          </span>
        ) : isPartial ? (
          <span className="inline-flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs sm:text-sm font-semibold text-[var(--ink-primary)] tabular-nums whitespace-nowrap">
            {toBnDigits(percent)}% ({toBnDigits(masteredCount)}/{toBnDigits(totalQuestions)})
          </span>
        ) : (
          <span className="inline-flex items-center text-xs sm:text-sm font-medium text-[var(--ink-secondary)] tabular-nums whitespace-nowrap">
            ০% (০/{toBnDigits(totalQuestions)})
          </span>
        )}
      </div>

      {/* Slim 4px Type Mastery Progress Bar */}
      <div
        className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`টাইপ #${toBnDigits(masterType.order)} সম্পন্ন: ${toBnDigits(percent)}%`}
      >
        <div
          className="h-full rounded-full bg-[var(--accent-emerald)] transition-all duration-300"
          style={{width: `${percent}%`}}
        />
      </div>

      {/* Primary Type Title */}
      <h2
        id={`type-title-${masterType.id}`}
        className="mt-3 text-lg sm:text-xl font-bold leading-snug text-[var(--ink-primary)]"
      >
        {masterType.title}
      </h2>

      {/* Main Balanced Body: 1-column on mobile, 7/5 split on desktop */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6 items-start">
        {/* Left (lg:col-span-7): ৩টি পরীক্ষার হলের গোল্ডেন লাইন */}
        <div className="lg:col-span-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-[var(--ink-secondary)]">
            পরীক্ষার হলের {toBnDigits(masterType.goldenLines.length)}টি গোল্ডেন লাইন
          </h3>
          <ol className="mt-3 space-y-3.5 text-[0.95rem] leading-[1.82] text-[var(--ink-primary)]">
            {masterType.goldenLines.map((line, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-0.5 font-mono-num text-sm font-semibold text-[var(--accent-emerald)] shrink-0">
                  {toBnDigits(i + 1)}.
                </span>
                <RichText text={line} />
              </li>
            ))}
          </ol>
        </div>

        {/* Right (lg:col-span-5): Smart Memory Hook + কৃষি গুচ্ছ ফাঁদ stacked neatly */}
        <div className="lg:col-span-5 space-y-3.5">
          {/* Smart Memory Hook */}
          <div className="rounded-xl border border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] p-3.5 sm:p-4">
            <div className="text-sm font-semibold text-[var(--accent-amber)]">
              {masterType.memoryHookTitle}
            </div>
            <p className="mt-1 text-base font-medium leading-[1.78] text-[var(--ink-primary)]">
              {masterType.memoryHook}
            </p>
          </div>

          {/* কৃষি গুচ্ছ ফাঁদ Callout */}
          <div className="rounded-xl border border-[var(--accent-crimson-border)] bg-[var(--accent-crimson-soft)] p-3.5 sm:p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-crimson)]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>কৃষি গুচ্ছ ফাঁদ ("নিচের কোনটি নয়?")</span>
            </div>
            <p className="mt-1.5 text-sm sm:text-[0.95rem] leading-[1.78] text-[var(--ink-primary)]">
              <RichText text={masterType.trap} />
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Textbook Scientific Illustration (for visual high-yield Master Types) */}
      {diagram && <ScientificDiagramCard diagram={diagram} />}

      {/* Expandable Detail Drawer Toggle (>= 44px) */}
      <div className="mt-5 border-t border-[var(--border-subtle)] pt-3">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls={`drawer-${masterType.id}`}
          className="min-h-[44px] w-full inline-flex items-center justify-between gap-2 rounded-xl px-2 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[var(--accent-emerald)] shrink-0" />
            <span>বিস্তারিত ছক, টুইস্ট ও আসল প্রশ্ন</span>
          </span>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-[var(--ink-secondary)] shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--ink-secondary)] shrink-0" />
          )}
        </button>

        {expanded && (
          <div id={`drawer-${masterType.id}`} className="mt-4 space-y-6 pb-2">
            {/* A. NCTB মূল লাইন */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <div className="text-sm font-semibold text-[var(--accent-emerald)]">
                NCTB মূল লাইন
              </div>
              <p className="mt-1.5 text-sm sm:text-[0.95rem] leading-[1.8] text-[var(--ink-primary)]">
                <RichText text={masterType.nctbCoreLine} />
              </p>
            </div>

            {/* B & C. তুলনামূলক ছক + ইনফরমেশন টুইস্ট side-by-side on desktop */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 items-start">
              {/* B. তুলনামূলক ছক (horizontally scrollable inside its own card wrapper) */}
              <div className="min-w-0">
                <h4 className="mb-2.5 text-sm font-semibold text-[var(--ink-primary)]">
                  {masterType.comparisonTable.title}
                </h4>
                <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)]">
                  <table className="w-full min-w-[420px] lg:min-w-0 border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                        {masterType.comparisonTable.headers.map((header, idx) => (
                          <th
                            key={idx}
                            scope="col"
                            className="px-3.5 py-2.5 font-semibold text-[var(--ink-primary)]"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {masterType.comparisonTable.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-3.5 py-2.5 align-top leading-[1.7] ${
                                cIdx === 0
                                  ? 'font-semibold text-[var(--ink-primary)]'
                                  : 'text-[var(--ink-primary)]'
                              }`}
                            >
                              <RichText text={cell} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* C. ইনফরমেশন টুইস্ট (বনাম কনফিউশন কিলার) */}
              <div className="min-w-0">
                <h4 className="mb-2.5 text-sm font-semibold text-[var(--accent-amber)]">
                  ইনফরমেশন টুইস্ট (বনাম কনফিউশন কিলার)
                </h4>
                <div className="space-y-3">
                  {masterType.twists.map((pair, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[var(--accent-emerald)]">
                          {pair.leftTitle}
                        </div>
                        <p className="mt-1 text-sm leading-[1.75] text-[var(--ink-primary)]">
                          <RichText text={pair.leftText} />
                        </p>
                      </div>
                      <div className="border-t border-[var(--border-subtle)] pt-2.5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3.5">
                        <div className="text-sm font-semibold text-[var(--accent-amber)]">
                          {pair.rightTitle}
                        </div>
                        <p className="mt-1 text-sm leading-[1.75] text-[var(--ink-primary)]">
                          <RichText text={pair.rightText} />
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* D. আসল AGRI GST প্রশ্ন ও উত্তর */}
            <div>
              <h4 className="mb-2.5 text-sm font-semibold text-[var(--ink-primary)]">
                আসল AGRI GST প্রশ্ন ও উত্তর
              </h4>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {masterType.realQuestions.map((rq, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5"
                  >
                    <div className="text-sm font-medium text-[var(--accent-amber)]">
                      {rq.year}
                    </div>
                    <p className="mt-1 text-sm sm:text-[0.95rem] font-medium leading-[1.75] text-[var(--ink-primary)]">
                      <RichText text={rq.question} />
                    </p>
                    <p className="mt-1.5 text-sm font-semibold text-[var(--accent-emerald)]">
                      উত্তর: <RichText text={rq.answer} />
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Two Primary Action Buttons (>= 44px height) */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onStartQuiz(masterType.id)}
          aria-label={`টাইপ #${toBnDigits(masterType.order)} প্র্যাকটিস শুরু করো`}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-emerald)] px-4 py-2.5 text-sm sm:text-base font-semibold text-[var(--on-accent)] hover:bg-[var(--accent-emerald-hover)] transition-colors cursor-pointer"
        >
          <Zap className="h-4 w-4 shrink-0" />
          <span>
            {isComplete ? 'আবার প্র্যাকটিস (২৫s)' : 'প্র্যাকটিস (২৫s)'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onStartFlashcards(masterType.id)}
          aria-label={`টাইপ #${toBnDigits(masterType.order)} ফ্ল্যাশকার্ড শুরু করো`}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm sm:text-base font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-amber)] transition-colors cursor-pointer"
        >
          <Layers className="h-4 w-4 shrink-0 text-[var(--accent-amber)]" />
          <span>ফ্ল্যাশকার্ড ({toBnDigits(flashcardCount)})</span>
        </button>
      </div>
    </article>
  );
};
