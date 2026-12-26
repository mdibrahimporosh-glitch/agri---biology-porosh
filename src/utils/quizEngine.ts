import {
  BackupPayload,
  ChapterId,
  ChapterMasteryStats,
  ChapterMeta,
  Flashcard,
  MasterType,
  MCQ,
  MistakeEntry,
  UserProgress,
} from '../types/study';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(input: number | string): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatTimerBn(seconds: number): string {
  const isNegative = seconds < 0;
  const abs = Math.abs(seconds);
  const mins = Math.floor(abs / 60);
  const secs = abs % 60;
  const prefix = isNegative ? '-' : '';
  if (mins > 0) {
    return `${prefix}${toBnDigits(mins)}:${toBnDigits(String(secs).padStart(2, '0'))}`;
  }
  return `${prefix}${toBnDigits(String(secs).padStart(2, '0'))}s`;
}

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createInitialProgress(): UserProgress {
  return {
    version: 1,
    masteredQuestionIds: [],
    masteredFlashcardIds: [],
    mistakes: {},
    mockHistory: [],
    lastChapterId: 'ch1',
    updatedAt: Date.now(),
  };
}

// ============================================================================
// 1. FINITE UNIQUE-DECK MASTERY QUIZ STATE MACHINE (WITH UNDO & MISTAKE LOOP)
// ============================================================================

export type QuizRoundKind = 'unique' | 'mistake_revision';

export interface UndoSnapshot {
  selectedOption: number | null;
  roundMistakeIds: string[];
  correctInSession: number;
  wrongInSession: number;
  progressBeforeAnswer: UserProgress;
}

export interface QuizState {
  mode: 'type' | 'mistakes';
  typeId: string | null;
  roundKind: QuizRoundKind;
  roundNumber: number;
  deckIds: string[];
  currentIndex: number;
  selectedOption: number | null;
  roundMistakeIds: string[];
  correctInSession: number;
  wrongInSession: number;
  isComplete: boolean;
  lastUndo: UndoSnapshot | null;
}

/**
 * Builds Round 1 of a Type Mastery Quiz:
 * Prioritizes all unmastered unique questions of that type;
 * if all are already mastered, replays the full unique deck cleanly.
 */
export function initTypeQuizState(
  typeId: string,
  typeQuestions: MCQ[],
  progress: UserProgress
): QuizState {
  const masteredSet = new Set(progress.masteredQuestionIds);
  const unmastered = typeQuestions.filter((q) => !masteredSet.has(q.id));
  const initialDeck = (unmastered.length > 0 ? unmastered : typeQuestions).map((q) => q.id);

  return {
    mode: 'type',
    typeId,
    roundKind: 'unique',
    roundNumber: 1,
    deckIds: initialDeck,
    currentIndex: 0,
    selectedOption: null,
    roundMistakeIds: [],
    correctInSession: 0,
    wrongInSession: 0,
    isComplete: initialDeck.length === 0,
    lastUndo: null,
  };
}

/**
 * Builds a quiz directly from Mistake Notebook question IDs (shuffled).
 */
export function initMistakeQuizState(
  questionIds: string[],
  rng: () => number = Math.random
): QuizState {
  const deck = shuffleArray(questionIds, rng);
  return {
    mode: 'mistakes',
    typeId: null,
    roundKind: 'mistake_revision',
    roundNumber: 1,
    deckIds: deck,
    currentIndex: 0,
    selectedOption: null,
    roundMistakeIds: [],
    correctInSession: 0,
    wrongInSession: 0,
    isComplete: deck.length === 0,
    lastUndo: null,
  };
}

export function cloneProgress(p: UserProgress): UserProgress {
  const mistakesCopy: Record<string, MistakeEntry> = {};
  for (const [k, v] of Object.entries(p.mistakes)) {
    mistakesCopy[k] = {...v};
  }
  return {
    ...p,
    masteredQuestionIds: [...p.masteredQuestionIds],
    masteredFlashcardIds: [...p.masteredFlashcardIds],
    mistakes: mistakesCopy,
    mockHistory: [...p.mockHistory],
  };
}

/**
 * Submits an answer for the current question in QuizState.
 * Returns updated QuizState and updated UserProgress, while storing an exact UndoSnapshot.
 */
export function submitQuizAnswer(
  state: QuizState,
  question: MCQ,
  selectedOption: number,
  progress: UserProgress
): {nextState: QuizState; nextProgress: UserProgress} {
  if (state.selectedOption !== null || state.isComplete) {
    return {nextState: state, nextProgress: progress};
  }

  const snapshot: UndoSnapshot = {
    selectedOption: state.selectedOption,
    roundMistakeIds: [...state.roundMistakeIds],
    correctInSession: state.correctInSession,
    wrongInSession: state.wrongInSession,
    progressBeforeAnswer: cloneProgress(progress),
  };

  const nextProgress = cloneProgress(progress);
  const isCorrect = selectedOption === question.correctIndex;
  const nextMistakeIds = [...state.roundMistakeIds];

  if (isCorrect) {
    if (!nextProgress.masteredQuestionIds.includes(question.id)) {
      nextProgress.masteredQuestionIds.push(question.id);
    }
    // If corrected during mistake revision or mistake notebook practice, clear from Mistake Notebook
    if (nextProgress.mistakes[question.id]) {
      delete nextProgress.mistakes[question.id];
    }
  } else {
    if (!nextMistakeIds.includes(question.id)) {
      nextMistakeIds.push(question.id);
    }
    // Remove from mastered if previously mastered so mastery reflects real accuracy
    nextProgress.masteredQuestionIds = nextProgress.masteredQuestionIds.filter(
      (id) => id !== question.id
    );
    const existing = nextProgress.mistakes[question.id];
    nextProgress.mistakes[question.id] = {
      questionId: question.id,
      typeId: question.typeId,
      chapterId: question.chapterId,
      wrongCount: (existing?.wrongCount ?? 0) + 1,
      lastSelectedIndex: selectedOption,
      updatedAt: Date.now(),
    };
  }

  nextProgress.updatedAt = Date.now();

  return {
    nextState: {
      ...state,
      selectedOption,
      roundMistakeIds: nextMistakeIds,
      correctInSession: state.correctInSession + (isCorrect ? 1 : 0),
      wrongInSession: state.wrongInSession + (isCorrect ? 0 : 1),
      lastUndo: snapshot,
    },
    nextProgress,
  };
}

/**
 * Cleanly rolls back the current question's answer (score, mastery, Mistake Notebook)
 * on accidental misclick.
 */
export function undoQuizAnswer(
  state: QuizState,
  currentProgress: UserProgress
): {nextState: QuizState; nextProgress: UserProgress} {
  if (state.selectedOption === null || !state.lastUndo) {
    return {nextState: state, nextProgress: currentProgress};
  }

  const snap = state.lastUndo;
  return {
    nextState: {
      ...state,
      selectedOption: null,
      roundMistakeIds: snap.roundMistakeIds,
      correctInSession: snap.correctInSession,
      wrongInSession: snap.wrongInSession,
      lastUndo: null,
    },
    nextProgress: cloneProgress(snap.progressBeforeAnswer),
  };
}

/**
 * Advances to the next question in the current round.
 * If the round ends with mistakes, shuffles those mistakes into a new
 * "ভুলের রিভিশন রাউন্ড" until 0 mistakes remain -> isComplete = true.
 */
export function advanceQuizStep(
  state: QuizState,
  rng: () => number = Math.random
): QuizState {
  if (state.selectedOption === null || state.isComplete) {
    return state;
  }

  const nextIdx = state.currentIndex + 1;
  if (nextIdx < state.deckIds.length) {
    return {
      ...state,
      currentIndex: nextIdx,
      selectedOption: null,
      lastUndo: null,
    };
  }

  // Round finished: check if any mistakes remain in this round
  if (state.roundMistakeIds.length > 0) {
    return {
      ...state,
      roundKind: 'mistake_revision',
      roundNumber: state.roundNumber + 1,
      deckIds: shuffleArray(state.roundMistakeIds, rng),
      currentIndex: 0,
      selectedOption: null,
      roundMistakeIds: [],
      lastUndo: null,
    };
  }

  // Zero mistakes left -> 100% Complete!
  return {
    ...state,
    selectedOption: null,
    lastUndo: null,
    isComplete: true,
  };
}

// ============================================================================
// 2. FLASHCARD SPRINT QUEUE LOGIC
// ============================================================================

export interface FlashcardSessionState {
  queueIds: string[];
  totalInitial: number;
  knownCount: number;
  requeuedCount: number;
  isFlipped: boolean;
  isComplete: boolean;
}

export function initFlashcardSession(
  cards: Flashcard[],
  rng: () => number = Math.random
): FlashcardSessionState {
  const ids = shuffleArray(
    cards.map((c) => c.id),
    rng
  );
  return {
    queueIds: ids,
    totalInitial: ids.length,
    knownCount: 0,
    requeuedCount: 0,
    isFlipped: false,
    isComplete: ids.length === 0,
  };
}

export function rateFlashcard(
  session: FlashcardSessionState,
  known: boolean
): {nextSession: FlashcardSessionState; masteredCardId: string | null} {
  if (session.isComplete || session.queueIds.length === 0) {
    return {nextSession: session, masteredCardId: null};
  }

  const [currentId, ...rest] = session.queueIds;

  if (known) {
    return {
      nextSession: {
        ...session,
        queueIds: rest,
        knownCount: session.knownCount + 1,
        isFlipped: false,
        isComplete: rest.length === 0,
      },
      masteredCardId: currentId,
    };
  }

  // "আবার দেখব ↻" -> re-queue at back of deck
  return {
    nextSession: {
      ...session,
      queueIds: [...rest, currentId],
      requeuedCount: session.requeuedCount + 1,
      isFlipped: false,
      isComplete: false,
    },
    masteredCardId: null,
  };
}

// ============================================================================
// 3. MINI-MOCK TEST ENGINE (20 QUESTIONS · 12 MIN · -0.25 NEGATIVE MARKING)
// ============================================================================

export const MOCK_QUESTION_COUNT = 20;
export const MOCK_DURATION_SECONDS = 12 * 60; // 12 minutes
export const NEGATIVE_PENALTY = 0.25;

export interface TypePerformance {
  typeId: string;
  chapterId: ChapterId;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracy: number;
}

export interface ChapterPerformance {
  chapterId: ChapterId;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  netScore: number;
}

export interface MockEvaluation {
  totalQuestions: number;
  correct: number;
  wrong: number;
  skipped: number;
  netScore: number;
  maxScore: number;
  accuracyPercent: number;
  chapterBreakdown: ChapterPerformance[];
  weakestTypes: TypePerformance[];
}

/**
 * Selects 20 balanced MCQs across all active chapters (distributing any remainder evenly
 * and preferring distinct Master Types within each chapter).
 */
export function generateBalancedMockDeck(
  allQuestions: MCQ[],
  chapterIds: ChapterId[],
  rng: () => number = Math.random
): MCQ[] {
  if (chapterIds.length === 0) return [];
  const basePerChapter = Math.floor(MOCK_QUESTION_COUNT / chapterIds.length);
  const remainder = MOCK_QUESTION_COUNT % chapterIds.length;
  const bonusChapters = new Set(shuffleArray(chapterIds, rng).slice(0, remainder));
  const selected: MCQ[] = [];

  for (const chId of chapterIds) {
    const quota = basePerChapter + (bonusChapters.has(chId) ? 1 : 0);
    const chQuestions = allQuestions.filter((q) => q.chapterId === chId);
    // Group by typeId so we spread across distinct Master Types
    const byType = new Map<string, MCQ[]>();
    for (const q of chQuestions) {
      const list = byType.get(q.typeId) ?? [];
      list.push(q);
      byType.set(q.typeId, list);
    }

    const typeKeys = shuffleArray(Array.from(byType.keys()), rng);
    const chosenForChapter: MCQ[] = [];

    for (const typeId of typeKeys) {
      if (chosenForChapter.length >= quota) break;
      const pool = shuffleArray(byType.get(typeId) ?? [], rng);
      if (pool[0]) {
        chosenForChapter.push(pool[0]);
      }
    }

    // Fallback fill if needed
    if (chosenForChapter.length < quota) {
      const usedIds = new Set(chosenForChapter.map((q) => q.id));
      const extras = shuffleArray(
        chQuestions.filter((q) => !usedIds.has(q.id)),
        rng
      );
      for (const ex of extras) {
        if (chosenForChapter.length >= quota) break;
        chosenForChapter.push(ex);
      }
    }

    selected.push(...chosenForChapter);
  }

  return shuffleArray(selected, rng).slice(0, MOCK_QUESTION_COUNT);
}

export function evaluateMockTest(
  questions: MCQ[],
  answers: Record<string, number | undefined>
): MockEvaluation {
  let correct = 0;
  let wrong = 0;
  let skipped = 0;

  const chapterMap = new Map<ChapterId, ChapterPerformance>();
  const typeMap = new Map<string, TypePerformance>();

  for (const q of questions) {
    const ans = answers[q.id];
    const chPerf = chapterMap.get(q.chapterId) ?? {
      chapterId: q.chapterId,
      total: 0,
      correct: 0,
      wrong: 0,
      skipped: 0,
      netScore: 0,
    };
    const tPerf = typeMap.get(q.typeId) ?? {
      typeId: q.typeId,
      chapterId: q.chapterId,
      total: 0,
      correct: 0,
      wrong: 0,
      skipped: 0,
      accuracy: 0,
    };

    chPerf.total += 1;
    tPerf.total += 1;

    if (ans === undefined) {
      skipped += 1;
      chPerf.skipped += 1;
      tPerf.skipped += 1;
    } else if (ans === q.correctIndex) {
      correct += 1;
      chPerf.correct += 1;
      tPerf.correct += 1;
    } else {
      wrong += 1;
      chPerf.wrong += 1;
      tPerf.wrong += 1;
    }

    chapterMap.set(q.chapterId, chPerf);
    typeMap.set(q.typeId, tPerf);
  }

  const chapterBreakdown = Array.from(chapterMap.values()).map((c) => ({
    ...c,
    netScore: Number((c.correct - c.wrong * NEGATIVE_PENALTY).toFixed(2)),
  }));

  const typeList = Array.from(typeMap.values()).map((t) => ({
    ...t,
    accuracy: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0,
  }));

  // Weakest types: prioritize most wrong answers, then lowest accuracy
  const weakestTypes = typeList
    .filter((t) => t.wrong > 0 || t.skipped > 0)
    .sort((a, b) => {
      if (b.wrong !== a.wrong) return b.wrong - a.wrong;
      return a.accuracy - b.accuracy;
    });

  const netScore = Number((correct - wrong * NEGATIVE_PENALTY).toFixed(2));
  const attempted = correct + wrong;
  const accuracyPercent = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

  return {
    totalQuestions: questions.length,
    correct,
    wrong,
    skipped,
    netScore,
    maxScore: questions.length,
    accuracyPercent,
    chapterBreakdown,
    weakestTypes,
  };
}

// ============================================================================
// 4. MASTERY STATS & JSON BACKUP / RESTORE VALIDATION
// ============================================================================

export function getTypeMasteryStats(
  typeQuestions: MCQ[],
  masteredIds: Set<string>
): {mastered: number; total: number; isComplete: boolean; percent: number} {
  const total = typeQuestions.length;
  const mastered = typeQuestions.filter((q) => masteredIds.has(q.id)).length;
  const percent = total > 0 ? Math.round((mastered / total) * 100) : 0;
  return {
    mastered,
    total,
    isComplete: total > 0 && mastered === total,
    percent,
  };
}

/**
 * Computes per-chapter dual mastery stats (completed types + mastered questions + percent)
 * along with batch-wide totals.
 */
export function computeChapterMastery(
  chapters: readonly ChapterMeta[],
  typesByChapter: Record<ChapterId, MasterType[]>,
  allQuestions: readonly MCQ[],
  masteredIds: Set<string>
): {
  byChapter: Record<ChapterId, ChapterMasteryStats>;
  totalCompletedTypes: number;
  totalTypesCount: number;
} {
  const questionsByType = new Map<string, MCQ[]>();
  for (const q of allQuestions) {
    const list = questionsByType.get(q.typeId);
    if (list) list.push(q);
    else questionsByType.set(q.typeId, [q]);
  }

  const byChapter = {} as Record<ChapterId, ChapterMasteryStats>;
  let totalCompletedTypes = 0;
  let totalTypesCount = 0;

  for (const ch of chapters) {
    const chTypes = typesByChapter[ch.id] ?? [];
    const chQs = allQuestions.filter((q) => q.chapterId === ch.id);
    const mastered = chQs.filter((q) => masteredIds.has(q.id)).length;
    const total = chQs.length;
    const percent = total > 0 ? Math.round((mastered / total) * 100) : 0;

    let completedTypes = 0;
    for (const mt of chTypes) {
      const tQs = questionsByType.get(mt.id) ?? [];
      if (tQs.length > 0 && tQs.every((q) => masteredIds.has(q.id))) {
        completedTypes += 1;
      }
    }

    byChapter[ch.id] = {
      mastered,
      total,
      completedTypes,
      totalTypes: chTypes.length,
      percent,
    };

    totalCompletedTypes += completedTypes;
    totalTypesCount += chTypes.length;
  }

  return {byChapter, totalCompletedTypes, totalTypesCount};
}

export function createBackupJson(
  progress: UserProgress,
  preferences: {theme: 'dark' | 'light'; fontSize: 'normal' | 'large'}
): string {
  const payload: BackupPayload = {
    app: 'AgriBioMaster',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    progress,
    preferences,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseAndValidateBackup(
  rawJson: string
): {ok: true; payload: BackupPayload} | {ok: false; error: string} {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return {ok: false, error: 'ফাইলটি সঠিক JSON ফরম্যাটে নেই।'};
    }
    if (parsed.app !== 'AgriBioMaster' || !parsed.progress) {
      return {ok: false, error: 'এটি AgriBio Master-এর বৈধ ব্যাকআপ ফাইল নয়।'};
    }
    const p = parsed.progress;
    if (
      !Array.isArray(p.masteredQuestionIds) ||
      !Array.isArray(p.masteredFlashcardIds) ||
      typeof p.mistakes !== 'object' ||
      p.mistakes === null
    ) {
      return {ok: false, error: 'ব্যাকআপের প্রগ্রেস ডেটা অসম্পূর্ণ বা ক্ষতিগ্রস্ত।'};
    }

    const sanitizedProgress: UserProgress = {
      version: typeof p.version === 'number' ? p.version : 1,
      masteredQuestionIds: p.masteredQuestionIds.filter(
        (id: unknown): id is string => typeof id === 'string'
      ),
      masteredFlashcardIds: p.masteredFlashcardIds.filter(
        (id: unknown): id is string => typeof id === 'string'
      ),
      mistakes: p.mistakes,
      mockHistory: Array.isArray(p.mockHistory) ? p.mockHistory : [],
      lastChapterId:
        p.lastChapterId === 'ch1' ||
        p.lastChapterId === 'ch2' ||
        p.lastChapterId === 'ch3' ||
        p.lastChapterId === 'ch4' ||
        p.lastChapterId === 'ch5' ||
        p.lastChapterId === 'ch6' ||
        p.lastChapterId === 'ch7' ||
        p.lastChapterId === 'ch8' ||
        p.lastChapterId === 'ch9'
          ? p.lastChapterId
          : 'ch1',
      lastTypeId:
        typeof p.lastTypeId === 'string' && p.lastTypeId.length > 0 ? p.lastTypeId : undefined,
      updatedAt: Date.now(),
    };

    return {
      ok: true,
      payload: {
        app: 'AgriBioMaster',
        schemaVersion: typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 1,
        exportedAt:
          typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
        progress: sanitizedProgress,
        preferences: parsed.preferences,
      },
    };
  } catch {
    return {ok: false, error: 'JSON পড়তে ব্যর্থ হয়েছে — সঠিক ব্যাকআপ ফাইল বা টেক্সট দিন।'};
  }
}
