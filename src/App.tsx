import {useEffect, useMemo, useState} from 'react';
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
  createInitialProgress,
  getTypeMasteryStats,
  toBnDigits,
} from './utils/quizEngine';
import {
  FontSizeMode,
  loadFontSize,
  loadProgress,
  loadTheme,
  saveFontSize,
  saveProgress,
  saveTheme,
  ThemeMode,
} from './utils/storage';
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
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [activeTab, setActiveTab] = useState<ActiveTab>('study');
  const [activeChapterId, setActiveChapterId] = useState<ChapterId>(
    () => loadProgress().lastChapterId || 'ch1'
  );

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
    saveProgress(progress);
  }, [progress]);

  const masteredSet = useMemo(
    () => new Set(progress.masteredQuestionIds),
    [progress.masteredQuestionIds]
  );

  const chapterMastery = useMemo(() => {
    const map = {} as Record<ChapterId, {mastered: number; total: number}>;
    for (const ch of BATCH1_CHAPTERS) {
      const chQs = ALL_QUESTIONS.filter((q) => q.chapterId === ch.id);
      const mastered = chQs.filter((q) => masteredSet.has(q.id)).length;
      map[ch.id] = {mastered, total: chQs.length};
    }
    return map;
  }, [masteredSet]);

  const activeChapter =
    BATCH1_CHAPTERS.find((c) => c.id === activeChapterId) ?? BATCH1_CHAPTERS[0];
  const activeTypes = TYPES_BY_CHAPTER[activeChapter.id] ?? [];

  const handleSelectChapter = (chapterId: ChapterId) => {
    setActiveChapterId(chapterId);
    setActiveTab('study');
    setProgress((prev) => ({...prev, lastChapterId: chapterId, updatedAt: Date.now()}));
  };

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
      setActiveChapterId(nextType.chapterId);
      setActiveTab('study');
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
        title: 'ব্যাচ ১ কৃষি-ইউনিক ফ্ল্যাশকার্ড স্প্রিন্ট',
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
        isInstalled={isInstalled}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onToggleFontSize={() =>
          setFontSize((prev) => (prev === 'normal' ? 'large' : 'normal'))
        }
        onInstallClick={handleInstallClick}
      />

      <main>
        <ChapterNav
          chapters={BATCH1_CHAPTERS}
          activeTab={activeTab}
          activeChapterId={activeChapter.id}
          chapterMastery={chapterMastery}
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
            aria-label={`${activeChapter.title} অধ্যায়`}
            className="mx-auto max-w-7xl px-4 pt-4 pb-16 sm:px-6 lg:px-8"
          >
            {/* Chapter Header Summary */}
            <div className="mb-5 border-b border-[var(--border-subtle)] pb-4">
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
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">{activeChapter.subtitle}</p>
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
                    onStartQuiz={(typeId) => setQuizConfig({mode: 'type', typeId})}
                    onStartFlashcards={(typeId) => setFlashcardConfig({kind: 'type', typeId})}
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
          <GoldenSheet
            onStartTypeQuiz={(typeId) => setQuizConfig({mode: 'type', typeId})}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[var(--border-subtle)] py-6 text-center text-sm text-[var(--ink-secondary)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          AgriBio Master · ব্যাচ ১ (শীর্ষ ৫টি অধ্যায়) · ১০০% অফলাইন স্টাডি অ্যাপ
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
          onCompleteMock={handleCompleteMock}
          onPracticeWeakType={(typeId) => {
            setShowMiniMock(false);
            const mt = TYPES_BY_ID[typeId];
            if (mt) {
              setActiveChapterId(mt.chapterId);
              setActiveTab('study');
            }
            setQuizConfig({mode: 'type', typeId});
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
