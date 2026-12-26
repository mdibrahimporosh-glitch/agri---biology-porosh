import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {WifiOff} from 'lucide-react';
import {
  ALL_QUESTIONS,
  BATCH1_CHAPTERS,
  getAgriUniqueFlashcards,
  getFlashcardsByType,
  getNextMasterType,
  getQuestionsByType,
  TYPES_BY_CHAPTER,
  TYPES_BY_ID,
} from './data/index';
import {BackupPayload, ChapterId, MCQ, MockTestRecord, UserProgress} from './types/study';
import {
  cloneProgress,
  computeChapterMastery,
  createInitialProgress,
  getTypeMasteryStats,
  toBnDigits,
} from './utils/quizEngine';
import {
  FontSizeMode,
  loadFontSize,
  loadProgress,
  loadSoundEnabled,
  loadTheme,
  saveFontSize,
  saveProgress,
  saveSoundEnabled,
  saveTheme,
  ThemeMode,
} from './utils/storage';
import {playSoftClick, setSoundEngineEnabled} from './utils/soundEffects';
import {usePWAInstall} from './hooks/usePWAInstall';
import {Header} from './components/Header';
import {ActiveTab, ChapterNav} from './components/ChapterNav';
import {TypeCard} from './components/TypeCard';
import {QuizModal} from './components/QuizModal';
import {FlashcardModal} from './components/FlashcardModal';
import {MiniMockModal} from './components/MiniMockModal';
import {MistakeNotebook} from './components/MistakeNotebook';
import {GoldenSheet} from './components/GoldenSheet';
import {BackupModal} from './components/BackupModal';
import {InstallGuideModal} from './components/InstallGuideModal';

type QuizModalConfig =
  | {mode: 'type'; typeId: string}
  | {mode: 'mistakes'; questionIds: string[]}
  | null;

type FlashcardModalConfig =
  | {kind: 'type'; typeId: string}
  | {kind: 'agri_unique'}
  | null;

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [fontSize, setFontSize] = useState<FontSizeMode>(() => loadFontSize());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [activeTab, setActiveTab] = useState<ActiveTab>('study');
  const [activeChapterId, setActiveChapterId] = useState<ChapterId>(
    () => progress.lastChapterId || 'ch1'
  );
  const [resumedTypeId, setResumedTypeId] = useState<string | null>(null);

  // Refs for auto-resume scroll & debounced reading-position observer
  const chapterHeaderRef = useRef<HTMLDivElement | null>(null);
  const chapterSectionRef = useRef<HTMLElement | null>(null);
  const initialResumeTypeIdRef = useRef<string | null>(progress.lastTypeId ?? null);
  const hasAttemptedResumeRef = useRef(false);
  const suppressObserverUntilRef = useRef<number>(0);

  // Active modals
  const [quizConfig, setQuizConfig] = useState<QuizModalConfig>(null);
  const [flashcardConfig, setFlashcardConfig] = useState<FlashcardModalConfig>(null);
  const [showMiniMock, setShowMiniMock] = useState(false);
  const [showBackup, setShowBackup] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  const {canNativeInstall, isInstalled, isIOS, isOnline, triggerNativeInstall} = usePWAInstall();

  // Sync theme, fontSize, and progress to DOM & localStorage
  useEffect(() => {
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveFontSize(fontSize);
  }, [fontSize]);

  useEffect(() => {
    saveSoundEnabled(soundEnabled);
    setSoundEngineEnabled(soundEnabled);
  }, [soundEnabled]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      setSoundEngineEnabled(next);
      if (next) {
        playSoftClick();
      }
      return next;
    });
  }, []);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const masteredSet = useMemo(
    () => new Set(progress.masteredQuestionIds),
    [progress.masteredQuestionIds]
  );

  const {
    byChapter: chapterMastery,
    totalCompletedTypes,
    totalTypesCount,
  } = useMemo(
    () =>
      computeChapterMastery(BATCH1_CHAPTERS, TYPES_BY_CHAPTER, ALL_QUESTIONS, masteredSet),
    [masteredSet]
  );

  const activeChapter =
    BATCH1_CHAPTERS.find((c) => c.id === activeChapterId) ?? BATCH1_CHAPTERS[0];
  const activeTypes = TYPES_BY_CHAPTER[activeChapter.id] ?? [];
  const activeChapterStats = chapterMastery[activeChapter.id] ?? {
    mastered: 0,
    total: 40,
    completedTypes: 0,
    totalTypes: activeTypes.length,
    percent: 0,
  };

  const rememberTypePosition = useCallback((typeId: string) => {
    const mt = TYPES_BY_ID[typeId];
    if (!mt) return;
    setProgress((prev) => {
      if (prev.lastTypeId === typeId && prev.lastChapterId === mt.chapterId) {
        return prev;
      }
      return {
        ...prev,
        lastChapterId: mt.chapterId,
        lastTypeId: typeId,
        updatedAt: Date.now(),
      };
    });
  }, []);

  // Auto-resume once on initial load if saved lastTypeId belongs to the active chapter
  useEffect(() => {
    if (hasAttemptedResumeRef.current) return;

    const targetTypeId = initialResumeTypeIdRef.current;
    if (!targetTypeId || activeTab !== 'study') {
      hasAttemptedResumeRef.current = true;
      return;
    }

    const targetMeta = TYPES_BY_ID[targetTypeId];
    if (!targetMeta || targetMeta.chapterId !== activeChapterId) {
      hasAttemptedResumeRef.current = true;
      return;
    }

    let highlightTimer: number | undefined;
    const rafId = window.requestAnimationFrame(() => {
      if (hasAttemptedResumeRef.current) return;
      hasAttemptedResumeRef.current = true;
      initialResumeTypeIdRef.current = null;

      const targetEl = document.getElementById(`type-card-${targetTypeId}`);
      if (!targetEl) return;

      suppressObserverUntilRef.current = Date.now() + 1000;
      targetEl.scrollIntoView({behavior: 'smooth', block: 'start'});
      setResumedTypeId(targetTypeId);
      highlightTimer = window.setTimeout(() => {
        setResumedTypeId((curr) => (curr === targetTypeId ? null : curr));
      }, 1500);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      if (highlightTimer !== undefined) window.clearTimeout(highlightTimer);
    };
  }, [activeChapterId, activeTab]);

  // Lightweight debounced IntersectionObserver tracking which TypeCard the user is reading
  const isAnyModalOpen = Boolean(
    quizConfig || flashcardConfig || showMiniMock || showBackup || showInstallGuide
  );

  useEffect(() => {
    if (activeTab !== 'study' || isAnyModalOpen || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const container = chapterSectionRef.current;
    if (!container) return;

    const cards = Array.from(container.querySelectorAll<HTMLElement>('[data-type-id]'));
    if (cards.length === 0) return;

    const visibleEntries = new Map<string, IntersectionObserverEntry>();
    let debounceTimer: number | undefined;
    let hasUserScrolled = false;

    const handleScroll = () => {
      hasUserScrolled = true;
    };
    window.addEventListener('scroll', handleScroll, {passive: true});

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const typeId = entry.target.getAttribute('data-type-id');
          if (!typeId) continue;
          if (entry.isIntersecting) {
            visibleEntries.set(typeId, entry);
          } else {
            visibleEntries.delete(typeId);
          }
        }

        if (!hasUserScrolled || Date.now() < suppressObserverUntilRef.current) return;
        if (visibleEntries.size === 0) return;

        if (debounceTimer !== undefined) window.clearTimeout(debounceTimer);
        debounceTimer = window.setTimeout(() => {
          if (Date.now() < suppressObserverUntilRef.current) return;
          let bestTypeId: string | null = null;
          let bestScore = -Infinity;

          for (const [typeId, entry] of visibleEntries.entries()) {
            const topDist = Math.abs(entry.boundingClientRect.top - 80);
            const score = entry.intersectionRatio * 100 - topDist * 0.08;
            if (score > bestScore) {
              bestScore = score;
              bestTypeId = typeId;
            }
          }

          if (bestTypeId) {
            rememberTypePosition(bestTypeId);
          }
        }, 300);
      },
      {
        root: null,
        rootMargin: '-12% 0px -55% 0px',
        threshold: [0, 0.15, 0.4],
      }
    );

    for (const card of cards) {
      observer.observe(card);
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (debounceTimer !== undefined) window.clearTimeout(debounceTimer);
      observer.disconnect();
    };
  }, [activeTab, activeChapterId, isAnyModalOpen, rememberTypePosition]);

  const handleSelectChapter = (chapterId: ChapterId) => {
    const firstTypeId = TYPES_BY_CHAPTER[chapterId]?.[0]?.id;
    suppressObserverUntilRef.current = Date.now() + 800;
    initialResumeTypeIdRef.current = null;
    setResumedTypeId(null);
    setActiveChapterId(chapterId);
    setActiveTab('study');
    setProgress((prev) => ({
      ...prev,
      lastChapterId: chapterId,
      lastTypeId: firstTypeId,
      updatedAt: Date.now(),
    }));
    window.requestAnimationFrame(() => {
      chapterHeaderRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
    });
  };

  const handleStartTypeQuiz = useCallback(
    (typeId: string) => {
      const mt = TYPES_BY_ID[typeId];
      if (mt) {
        setActiveChapterId(mt.chapterId);
        setActiveTab('study');
      }
      rememberTypePosition(typeId);
      setQuizConfig({mode: 'type', typeId});
    },
    [rememberTypePosition]
  );

  const handleStartTypeFlashcards = useCallback(
    (typeId: string) => {
      rememberTypePosition(typeId);
      setFlashcardConfig({kind: 'type', typeId});
    },
    [rememberTypePosition]
  );

  const handleInstallClick = async () => {
    if (canNativeInstall) {
      const outcome = await triggerNativeInstall();
      if (outcome === 'unavailable') {
        setShowInstallGuide(true);
      }
      return;
    }
    setShowInstallGuide(true);
  };

  const handleMasterFlashcard = (cardId: string) => {
    setProgress((prev) => {
      if (prev.masteredFlashcardIds.includes(cardId)) return prev;
      return {
        ...prev,
        masteredFlashcardIds: [...prev.masteredFlashcardIds, cardId],
        updatedAt: Date.now(),
      };
    });
  };

  const handleRemoveMistake = (questionId: string) => {
    setProgress((prev) => {
      const next = cloneProgress(prev);
      delete next.mistakes[questionId];
      next.updatedAt = Date.now();
      return next;
    });
  };

  const handleCompleteMock = (
    record: MockTestRecord,
    wrongEntries: {q: MCQ; selected: number}[]
  ) => {
    setProgress((prev) => {
      const next = cloneProgress(prev);
      next.mockHistory = [record, ...next.mockHistory].slice(0, 20);
      for (const {q, selected} of wrongEntries) {
        const existing = next.mistakes[q.id];
        next.mistakes[q.id] = {
          questionId: q.id,
          typeId: q.typeId,
          chapterId: q.chapterId,
          wrongCount: (existing?.wrongCount ?? 0) + 1,
          lastSelectedIndex: selected,
          updatedAt: Date.now(),
        };
      }
      next.updatedAt = Date.now();
      return next;
    });
  };

  const handleRestoreBackup = (payload: BackupPayload) => {
    setProgress(payload.progress);
    setActiveChapterId(payload.progress.lastChapterId || 'ch1');
    if (payload.preferences?.theme) {
      setTheme(payload.preferences.theme);
    }
    if (payload.preferences?.fontSize) {
      setFontSize(payload.preferences.fontSize);
    }
  };

  const handleResetAll = () => {
    const fresh = createInitialProgress();
    setProgress(fresh);
    setActiveChapterId('ch1');
  };

  const handleGoToNextType = (nextTypeId: string) => {
    const nextType = TYPES_BY_ID[nextTypeId];
    if (nextType) {
      suppressObserverUntilRef.current = Date.now() + 800;
      setActiveChapterId(nextType.chapterId);
      setActiveTab('study');
      rememberTypePosition(nextTypeId);
      setQuizConfig({mode: 'type', typeId: nextTypeId});
    } else {
      setQuizConfig(null);
    }
  };

  const activeQuizType =
    quizConfig?.mode === 'type' ? TYPES_BY_ID[quizConfig.typeId] : undefined;

  const activeFlashcardData = useMemo(() => {
    if (!flashcardConfig) return null;
    if (flashcardConfig.kind === 'agri_unique') {
      return {
        title: 'কৃষি-ইউনিক ফ্ল্যাশকার্ড স্প্রিন্ট',
        cards: getAgriUniqueFlashcards(),
      };
    }
    const mt = TYPES_BY_ID[flashcardConfig.typeId];
    return {
      title: mt ? `টাইপ #${toBnDigits(mt.order)} · ${mt.title}` : 'ফ্ল্যাশকার্ড',
      cards: getFlashcardsByType(flashcardConfig.typeId),
    };
  }, [flashcardConfig]);

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--ink-primary)] transition-colors duration-150">
      <Header
        theme={theme}
        fontSize={fontSize}
        soundEnabled={soundEnabled}
        isInstalled={isInstalled}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onToggleFontSize={() =>
          setFontSize((prev) => (prev === 'normal' ? 'large' : 'normal'))
        }
        onToggleSound={handleToggleSound}
        onInstallClick={handleInstallClick}
      />

      <main>
        <ChapterNav
          chapters={BATCH1_CHAPTERS}
          activeTab={activeTab}
          activeChapterId={activeChapter.id}
          chapterMastery={chapterMastery}
          totalCompletedTypes={totalCompletedTypes}
          totalTypesCount={totalTypesCount}
          totalMastered={progress.masteredQuestionIds.length}
          totalQuestions={ALL_QUESTIONS.length}
          mistakeCount={Object.keys(progress.mistakes).length}
          onSelectTab={setActiveTab}
          onSelectChapter={handleSelectChapter}
          onOpenMiniMock={() => setShowMiniMock(true)}
          onOpenAgriFlashcards={() => setFlashcardConfig({kind: 'agri_unique'})}
          onOpenBackup={() => setShowBackup(true)}
        />

        {activeTab === 'study' && (
          <section
            ref={chapterSectionRef}
            aria-label={`${activeChapter.title} অধ্যায়`}
            className="mx-auto max-w-7xl px-4 pt-4 pb-16 sm:px-6 lg:px-8"
          >
            {/* Chapter Header Summary */}
            <div
              ref={chapterHeaderRef}
              className="mb-5 scroll-mt-16 border-b border-[var(--border-subtle)] pb-4"
            >
              <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-[var(--ink-secondary)]">
                    <span className="font-semibold text-[var(--accent-emerald)]">
                      অধ্যায় #{toBnDigits(activeChapter.order)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeChapter.paper}</span>
                    <span aria-hidden="true">·</span>
                    <span>{toBnDigits(activeChapter.agriQuestionCount)}টি AGRI GST প্রশ্ন</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeChapter.targetDay}</span>
                  </div>
                  <h2 className="mt-1 text-xl sm:text-2xl font-bold text-[var(--ink-primary)]">
                    {activeChapter.title}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                    {activeChapter.subtitle}
                  </p>
                </div>

                {/* Dual Counter Summary (Completed Types + Mastered Questions) */}
                <div className="w-full lg:max-w-md shrink-0">
                  <div className="text-xs sm:text-sm font-medium text-[var(--ink-secondary)] tabular-nums lg:text-right">
                    অধ্যায় সম্পন্ন:{' '}
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {toBnDigits(activeChapterStats.completedTypes)}/
                      {toBnDigits(activeChapterStats.totalTypes)} টাইপ
                    </span>{' '}
                    · ইউনিক প্রশ্ন:{' '}
                    <span className="font-semibold text-[var(--accent-emerald)]">
                      {toBnDigits(activeChapterStats.mastered)}/
                      {toBnDigits(activeChapterStats.total)} (
                      {toBnDigits(activeChapterStats.percent)}%)
                    </span>
                  </div>
                  <div
                    className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]"
                    role="progressbar"
                    aria-valuenow={activeChapterStats.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${activeChapter.title} সম্পন্ন: ${toBnDigits(activeChapterStats.percent)}%`}
                  >
                    <div
                      className="h-full rounded-full bg-[var(--accent-emerald)] transition-all duration-300"
                      style={{width: `${activeChapterStats.percent}%`}}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 5 Master Type Cards */}
            <div className="space-y-5">
              {activeTypes.map((mt) => {
                const qs = getQuestionsByType(mt.id);
                const stats = getTypeMasteryStats(qs, masteredSet);
                const fcCount = getFlashcardsByType(mt.id).length;
                return (
                  <TypeCard
                    key={mt.id}
                    masterType={mt}
                    masteredCount={stats.mastered}
                    totalQuestions={stats.total}
                    flashcardCount={fcCount}
                    isResumed={resumedTypeId === mt.id}
                    onStartQuiz={handleStartTypeQuiz}
                    onStartFlashcards={handleStartTypeFlashcards}
                  />
                );
              })}
            </div>
          </section>
        )}

        {activeTab === 'mistakes' && (
          <MistakeNotebook
            mistakes={progress.mistakes}
            onStartMistakeQuiz={(questionIds) =>
              setQuizConfig({mode: 'mistakes', questionIds})
            }
            onRemoveMistake={handleRemoveMistake}
          />
        )}

        {activeTab === 'golden' && (
          <GoldenSheet onStartTypeQuiz={handleStartTypeQuiz} />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[var(--border-subtle)] py-6 text-center text-sm text-[var(--ink-secondary)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          AgriBio Master · শীর্ষ {toBnDigits(BATCH1_CHAPTERS.length)}টি অধ্যায় ({toBnDigits(totalTypesCount)}টি মাস্টার টাইপ · {toBnDigits(ALL_QUESTIONS.length)}টি MCQ) · ১০০% অফলাইন স্টাডি অ্যাপ
        </div>
      </footer>

      {/* Non-intrusive Offline Banner (only shown when actually offline) */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-xl border border-[var(--accent-amber-border)] bg-[var(--bg-card)] px-3.5 py-2 text-sm font-medium text-[var(--accent-amber)] shadow-sm"
        >
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>অফলাইন মোড — সব স্টাডি ডেটা প্রস্তুত</span>
        </div>
      )}

      {/* Modals */}
      {quizConfig && (
        <QuizModal
          mode={quizConfig.mode}
          masterType={activeQuizType}
          typeQuestions={
            quizConfig.mode === 'type' ? getQuestionsByType(quizConfig.typeId) : undefined
          }
          mistakeQuestionIds={
            quizConfig.mode === 'mistakes' ? quizConfig.questionIds : undefined
          }
          nextMasterType={
            quizConfig.mode === 'type' ? getNextMasterType(quizConfig.typeId) : null
          }
          progress={progress}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onUpdateProgress={setProgress}
          onClose={() => setQuizConfig(null)}
          onGoToNextType={handleGoToNextType}
        />
      )}

      {activeFlashcardData && (
        <FlashcardModal
          title={activeFlashcardData.title}
          cards={activeFlashcardData.cards}
          onMasterFlashcard={handleMasterFlashcard}
          onClose={() => setFlashcardConfig(null)}
        />
      )}

      {showMiniMock && (
        <MiniMockModal
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onCompleteMock={handleCompleteMock}
          onPracticeWeakType={(typeId) => {
            setShowMiniMock(false);
            handleStartTypeQuiz(typeId);
          }}
          onClose={() => setShowMiniMock(false)}
        />
      )}

      {showBackup && (
        <BackupModal
          progress={progress}
          theme={theme}
          fontSize={fontSize}
          onRestore={handleRestoreBackup}
          onResetAll={handleResetAll}
          onClose={() => setShowBackup(false)}
        />
      )}

      {showInstallGuide && (
        <InstallGuideModal isIOS={isIOS} onClose={() => setShowInstallGuide(false)} />
      )}
    </div>
  );
}
