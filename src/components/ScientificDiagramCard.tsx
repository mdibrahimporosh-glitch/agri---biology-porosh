import React, {useEffect, useId, useState} from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Maximize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {DiagramPinCode, ScientificDiagram} from '../types/study';
import {
  createInitialSelfTestState,
  DIAGRAM_VIEWBOX_HEIGHT,
  DIAGRAM_VIEWBOX_WIDTH,
  getLeaderLinePoints,
  isPinLabelVisible,
  resolvePinBadgePositions,
  SelfTestState,
  toggleHideLabelsMode,
  toggleRevealPin,
} from '../utils/diagramHelper';
import {toBnDigits} from '../utils/quizEngine';
import {RichText} from './RichText';

interface ScientificDiagramCardProps {
  diagram: ScientificDiagram;
}

const ZOOM_LEVELS = [1, 1.45, 2] as const;

export const ScientificDiagramCard: React.FC<ScientificDiagramCardProps> = ({diagram}) => {
  const [isOpen, setIsOpen] = useState(true);
  const [selectedCode, setSelectedCode] = useState<DiagramPinCode | null>(null);
  const [hoveredCode, setHoveredCode] = useState<DiagramPinCode | null>(null);
  const [selfTest, setSelfTest] = useState<SelfTestState>(() => createInitialSelfTestState());
  const [zoomModalOpen, setZoomModalOpen] = useState(false);
  const [zoomIdx, setZoomIdx] = useState<number>(0);
  const [imageError, setImageError] = useState(false);
  const modalTitleId = useId();
  const baseUid = useId().replace(/:/g, '');
  const activeCode = hoveredCode ?? selectedCode;

  useEffect(() => {
    if (!zoomModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [zoomModalOpen]);

  const handleToggleSelfTest = () => {
    setSelfTest((prev) => toggleHideLabelsMode(prev));
    setSelectedCode(null);
    setHoveredCode(null);
  };

  const handlePinSelect = (code: DiagramPinCode) => {
    if (selfTest.hideLabels) {
      setSelfTest((prev) => toggleRevealPin(prev, code));
      setSelectedCode(code);
      return;
    }
    setSelectedCode((prev) => (prev === code ? null : code));
  };

  const handleRevealAllInSelfTest = () => {
    setSelfTest({hideLabels: true, revealedCodes: ['A', 'B', 'C', 'D']});
  };

  const handleHideAllInSelfTest = () => {
    setSelfTest({hideLabels: true, revealedCodes: []});
    setSelectedCode(null);
    setHoveredCode(null);
  };

  const openZoomModal = () => {
    setZoomIdx(0);
    setZoomModalOpen(true);
  };

  const renderInteractivePlate = (isModal: boolean) => {
    const scale = isModal ? ZOOM_LEVELS[zoomIdx] : 1;

    if (imageError) {
      return (
        <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 text-center">
          <ImageIcon className="h-8 w-8 text-[var(--ink-secondary)]" />
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            <RichText text={diagram.title} />
          </p>
          <button
            type="button"
            onClick={() => setImageError(false)}
            className="min-h-[40px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-emerald)] cursor-pointer"
          >
            আবার লোড করো
          </button>
        </div>
      );
    }

    const glowFilterId = `pinGlow-${baseUid}-${isModal ? 'modal' : 'inline'}`;
    const resolvedPins = resolvePinBadgePositions(diagram.pins);
    const hasActivePin = activeCode !== null;
    // Draw unselected leader lines first so the active glowing leader line & highlight sit cleanly on top
    const orderedSvgPins = [...resolvedPins].sort(
      (a, b) => Number(activeCode === a.pin.code) - Number(activeCode === b.pin.code)
    );

    return (
      <div
        className={`relative mx-auto w-full overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[#FAF7F0] dark:border-[#443E36] ${
          isModal
            ? scale > 1
              ? 'max-h-[64vh]'
              : 'max-h-[56vh] max-w-[660px]'
            : 'max-w-[580px]'
        }`}
      >
        <div
          className="relative aspect-[4/3] w-full origin-top-left transition-transform duration-200"
          style={
            isModal && scale > 1
              ? {width: `${Math.round(scale * 100)}%`}
              : undefined
          }
        >
          {/* Full-frame scientific illustration */}
          <img
            src={diagram.imagePath}
            alt={diagram.alt}
            referrerPolicy="no-referrer"
            loading={isModal ? 'eager' : 'lazy'}
            decoding={isModal ? 'sync' : 'async'}
            onError={() => setImageError(true)}
            className="block h-full w-full select-none object-contain"
          />

          {/* Accessible 1-tap zoom trigger layer behind leader lines and side badges (inline view only) */}
          {!isModal && (
            <button
              type="button"
              onClick={openZoomModal}
              aria-label={`${diagram.title} — ফুল-স্ক্রিন জুম করে দেখো`}
              className="absolute inset-0 z-10 cursor-zoom-in bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-emerald)]"
            />
          )}

          {/* Textbook SVG leader lines, target anchor dots, and glowing anatomical highlight ellipse */}
          <svg
            viewBox={`0 0 ${DIAGRAM_VIEWBOX_WIDTH} ${DIAGRAM_VIEWBOX_HEIGHT}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[15] h-full w-full"
          >
            <defs>
              <filter
                id={glowFilterId}
                filterUnits="userSpaceOnUse"
                x="-10"
                y="-10"
                width={DIAGRAM_VIEWBOX_WIDTH + 20}
                height={DIAGRAM_VIEWBOX_HEIGHT + 20}
              >
                <feGaussianBlur stdDeviation="1.15" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {orderedSvgPins.map((item) => {
              const isSelected = activeCode === item.pin.code;
              const isSelfTestActive = selfTest.hideLabels && isSelected;
              const activeStroke = isSelfTestActive ? '#F59E0B' : '#10B981';
              const activeFill = isSelfTestActive
                ? 'rgba(245, 158, 11, 0.18)'
                : 'rgba(16, 185, 129, 0.16)';
              const points = getLeaderLinePoints(
                item.badgeSvgX,
                item.badgeSvgY,
                item.targetSvgX,
                item.targetSvgY
              );

              return (
                <g key={item.pin.code} data-leader-pin={item.pin.code}>
                  {/* Glowing anatomical target region highlight — shown only when active */}
                  {isSelected && (
                    <g className="animate-diagram-glow">
                      <ellipse
                        data-highlight-pin={item.pin.code}
                        cx={item.targetSvgX}
                        cy={item.targetSvgY}
                        rx={item.highlight.rx}
                        ry={item.highlight.ry}
                        transform={
                          item.highlight.rotation
                            ? `rotate(${item.highlight.rotation} ${item.targetSvgX} ${item.targetSvgY})`
                            : undefined
                        }
                        fill={activeFill}
                        stroke={activeStroke}
                        strokeWidth={0.85}
                        filter={`url(#${glowFilterId})`}
                      />
                    </g>
                  )}

                  {/* Subtle warm paper halo under leader line for crisp readability over dark ink */}
                  <polyline
                    points={points}
                    fill="none"
                    stroke="#FAF7F0"
                    strokeOpacity={isSelected ? 0.92 : hasActivePin ? 0.35 : 0.85}
                    strokeWidth={isSelected ? 1.15 : 0.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Crisp textbook leader line connecting side badge to anatomical anchor */}
                  <polyline
                    points={points}
                    fill="none"
                    stroke={isSelected ? activeStroke : '#3F3A34'}
                    strokeOpacity={isSelected ? 1 : hasActivePin ? 0.3 : 0.78}
                    strokeWidth={isSelected ? 0.65 : 0.42}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    filter={isSelected ? `url(#${glowFilterId})` : undefined}
                  />

                  {/* Tiny anatomical anchor dot — never covers the structure */}
                  <circle
                    cx={item.targetSvgX}
                    cy={item.targetSvgY}
                    r={isSelected ? 1.35 : 0.95}
                    fill={isSelected ? activeStroke : '#2B2620'}
                    fillOpacity={isSelected ? 1 : hasActivePin ? 0.35 : 0.9}
                    stroke="#FAF7F0"
                    strokeWidth={isSelected ? 0.55 : 0.42}
                    filter={isSelected ? `url(#${glowFilterId})` : undefined}
                  />
                </g>
              );
            })}
          </svg>

          {/* Textbook side-margin A / B / C / D callout badges — never cover anatomical structures */}
          {resolvedPins.map((item) => {
            const {pin, badgeX, badgeY} = item;
            const isSelected = activeCode === pin.code;
            const visible = isPinLabelVisible(selfTest, pin.code);
            const isSelfTestRevealed = selfTest.hideLabels && visible;

            return (
              <button
                key={pin.code}
                type="button"
                data-pin-code={pin.code}
                data-active={isSelected ? 'true' : 'false'}
                onClick={(e) => {
                  e.stopPropagation();
                  handlePinSelect(pin.code);
                }}
                onMouseEnter={() => setHoveredCode(pin.code)}
                onMouseLeave={() => setHoveredCode((prev) => (prev === pin.code ? null : prev))}
                aria-pressed={isSelected}
                aria-label={
                  visible
                    ? `পিন ${pin.code}: ${pin.label}`
                    : `পিন ${pin.code}: লেবেল লুকানো, উত্তর যাচাই করতে ক্লিক করো`
                }
                style={{left: `${badgeX}%`, top: `${badgeY}%`}}
                className={`absolute z-20 flex h-7 w-7 sm:h-8 sm:w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#FAF7F0] font-mono-num text-xs sm:text-sm font-bold shadow-md transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? selfTest.hideLabels
                      ? 'scale-115 bg-[#F59E0B] text-[#181715] ring-4 ring-[#F59E0B]/35'
                      : 'scale-115 bg-[#10B981] text-[#FAF7F0] ring-4 ring-[#10B981]/35'
                    : isSelfTestRevealed
                      ? `bg-[#B4691E] text-[#FAF7F0] hover:scale-110 ${
                          hasActivePin ? 'opacity-55 hover:opacity-100' : ''
                        }`
                      : `bg-[#2B2620]/92 text-[#FAF7F0] hover:scale-110 hover:bg-[#10B981] ${
                          hasActivePin ? 'opacity-55 hover:opacity-100' : ''
                        }`
                }`}
              >
                {pin.code}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderLegendGrid = () => (
    <div className="mt-3.5">
      {selfTest.hideLabels && (
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[var(--accent-amber)]">
          <span className="font-medium">
            নিজে যাচাই মোড চালু · যেকোনো পিন বা কার্ডে ট্যাপ করে উত্তর মেলাও (
            {toBnDigits(selfTest.revealedCodes.length)}/{toBnDigits(diagram.pins.length)})
          </span>
          <div className="flex items-center gap-2">
            {selfTest.revealedCodes.length < diagram.pins.length ? (
              <button
                type="button"
                onClick={handleRevealAllInSelfTest}
                className="min-h-[32px] rounded-lg border border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-amber)] hover:opacity-90 cursor-pointer whitespace-nowrap"
              >
                সব উত্তর দেখাও
              </button>
            ) : (
              <button
                type="button"
                onClick={handleHideAllInSelfTest}
                className="min-h-[32px] rounded-lg border border-[var(--accent-amber-border)] bg-[var(--accent-amber-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-amber)] hover:opacity-90 cursor-pointer whitespace-nowrap"
              >
                আবার লুকাও
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {diagram.pins.map((pin) => {
          const isSelected = activeCode === pin.code;
          const visible = isPinLabelVisible(selfTest, pin.code);

          return (
            <button
              key={pin.code}
              type="button"
              onClick={() => handlePinSelect(pin.code)}
              onMouseEnter={() => setHoveredCode(pin.code)}
              onMouseLeave={() => setHoveredCode((prev) => (prev === pin.code ? null : prev))}
              aria-pressed={isSelected}
              className={`min-h-[60px] w-full rounded-xl border p-3 text-left transition-colors duration-150 cursor-pointer ${
                isSelected
                  ? selfTest.hideLabels
                    ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]'
                    : 'border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono-num text-xs font-bold transition-colors ${
                    isSelected
                      ? selfTest.hideLabels
                        ? 'bg-[var(--accent-amber)] text-[var(--on-accent)]'
                        : 'bg-[var(--accent-emerald)] text-[var(--on-accent)]'
                      : selfTest.hideLabels && visible
                        ? 'bg-[var(--accent-amber)] text-[var(--on-accent)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--ink-primary)] border border-[var(--border-strong)]'
                  }`}
                >
                  {pin.code}
                </span>

                <div className="min-w-0 flex-1">
                  {visible ? (
                    <>
                      <div className="text-sm font-semibold leading-snug text-[var(--ink-primary)]">
                        {pin.label}
                      </div>
                      <p className="mt-1 text-xs sm:text-[0.85rem] leading-[1.7] text-[var(--ink-secondary)]">
                        <RichText text={pin.detail} />
                      </p>
                    </>
                  ) : (
                    <div className="py-0.5">
                      <div className="text-sm font-semibold text-[var(--ink-secondary)]">
                        পিন {pin.code} — মনে করে বলো
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--accent-amber)]">
                        ট্যাপ করে সঠিক বাংলা নাম ও ব্যাখ্যা যাচাই করো
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <section
      aria-label={`বৈজ্ঞানিক চিত্র: ${diagram.title}`}
      className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5 sm:p-4"
    >
      {/* Header bar: compact preview strip when collapsed, balanced two-row mobile / single-row desktop controls */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {!isOpen && !imageError && (
              <img
                src={diagram.imagePath}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="h-11 w-14 shrink-0 rounded-lg border border-[var(--border-subtle)] bg-[#FAF7F0] object-contain"
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-emerald)]">
                <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="whitespace-nowrap shrink-0">বৈজ্ঞানিক চিত্র</span>
                <span aria-hidden="true" className="text-[var(--ink-secondary)]">
                  ·
                </span>
                <span className="truncate font-normal text-[var(--ink-secondary)]">
                  {diagram.subtitle}
                </span>
              </div>
              <h3 className="mt-0.5 text-sm sm:text-base font-bold leading-snug text-[var(--ink-primary)]">
                <RichText text={diagram.title} />
              </h3>
            </div>
          </div>

          {/* Mobile-only compact collapse button aligned with title so action row stays clean */}
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            aria-label={isOpen ? 'বৈজ্ঞানিক চিত্র সংকুচিত করো' : 'বৈজ্ঞানিক চিত্র দেখো'}
            className="sm:hidden min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{isOpen ? 'লুকাও' : 'দেখো'}</span>
            {isOpen ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isOpen && (
            <>
              <button
                type="button"
                onClick={handleToggleSelfTest}
                aria-pressed={selfTest.hideLabels}
                className={`min-h-[40px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selfTest.hideLabels
                    ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--ink-primary)] hover:border-[var(--accent-amber)]'
                }`}
              >
                {selfTest.hideLabels ? (
                  <>
                    <Eye className="h-3.5 w-3.5 shrink-0" />
                    <span>লেবেল দেখাও</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5 shrink-0" />
                    <span>লেবেল লুকাও (নিজে যাচাই)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={openZoomModal}
                aria-label={`${diagram.title} বড় করে দেখো`}
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-1.5 text-xs sm:text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-emerald)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-emerald)]" />
                <span>জুম</span>
              </button>
            </>
          )}

          {/* Desktop collapse button */}
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            aria-label={isOpen ? 'বৈজ্ঞানিক চিত্র সংকুচিত করো' : 'বৈজ্ঞানিক চিত্র দেখো'}
            className="hidden sm:inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{isOpen ? 'লুকাও' : 'চিত্র দেখো'}</span>
            {isOpen ? (
              <ChevronUp className="h-4 w-4 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0" />
            )}
          </button>
        </div>
      </div>

      {/* Interactive Diagram Plate + Bengali Legend */}
      {isOpen && (
        <div className="mt-3.5">
          {renderInteractivePlate(false)}
          {renderLegendGrid()}
        </div>
      )}

      {/* 1-Tap Full-Screen Zoom Modal */}
      {zoomModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={modalTitleId}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-2.5 sm:p-5 backdrop-blur-[2px]"
          onClick={() => setZoomModalOpen(false)}
        >
          <div
            className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3">
              <div className="min-w-0">
                <h2
                  id={modalTitleId}
                  className="truncate text-sm sm:text-base font-bold text-[var(--ink-primary)]"
                >
                  <RichText text={diagram.title} />
                </h2>
                <p className="truncate text-xs text-[var(--ink-secondary)]">{diagram.subtitle}</p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoomIdx((i) => Math.max(0, i - 1))}
                  disabled={zoomIdx === 0}
                  aria-label="জুম কমাও"
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-primary)] disabled:opacity-40 cursor-pointer"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="min-w-[44px] text-center font-mono-num text-xs font-semibold text-[var(--ink-secondary)]">
                  {Math.round(ZOOM_LEVELS[zoomIdx] * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomIdx((i) => Math.min(ZOOM_LEVELS.length - 1, i + 1))}
                  disabled={zoomIdx === ZOOM_LEVELS.length - 1}
                  aria-label="জুম বাড়াও"
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-primary)] disabled:opacity-40 cursor-pointer"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                {zoomIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => setZoomIdx(0)}
                    aria-label="জুম রিসেট করো"
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleToggleSelfTest}
                  aria-pressed={selfTest.hideLabels}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    selfTest.hideLabels
                      ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--ink-primary)]'
                  }`}
                >
                  {selfTest.hideLabels ? (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      <span>লেবেল দেখাও</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>লেবেল লুকাও</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setZoomModalOpen(false)}
                  aria-label="জুম মোডাল বন্ধ করো"
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--ink-primary)] hover:border-[var(--accent-crimson)] hover:text-[var(--accent-crimson)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="overflow-y-auto p-3.5 sm:p-5">
              {renderInteractivePlate(true)}
              {renderLegendGrid()}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
