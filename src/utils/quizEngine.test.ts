import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_QUESTIONS,
  ALL_TYPES,
  BATCH1_CHAPTERS,
  BATCH1_FLASHCARDS,
  getAgriUniqueFlashcards,
  getFlashcardsByType,
  getQuestionsByType,
  TYPES_BY_CHAPTER,
} from '../data/index';
import {
  advanceQuizStep,
  computeChapterMastery,
  createBackupJson,
  createInitialProgress,
  evaluateMockTest,
  formatTimerBn,
  generateBalancedMockDeck,
  initFlashcardSession,
  initTypeQuizState,
  parseAndValidateBackup,
  rateFlashcard,
  submitQuizAnswer,
  toBnDigits,
  undoQuizAnswer,
} from './quizEngine';

test('Batch 1-3 data integrity: 9 chapters, 45 types, 360 unique MCQs, 185 flashcards', () => {
  assert.equal(BATCH1_CHAPTERS.length, 9);
  assert.equal(ALL_TYPES.length, 45);
  assert.equal(ALL_QUESTIONS.length, 360);
  assert.equal(BATCH1_FLASHCARDS.length, 185);
  assert.ok(getAgriUniqueFlashcards().length >= 60);

  // Every Master Type has 8 unique MCQs and expected flashcard/goldenLines counts
  for (const t of ALL_TYPES) {
    const qs = getQuestionsByType(t.id);
    const fcs = getFlashcardsByType(t.id);
    assert.equal(qs.length, 8, `Expected 8 MCQs for ${t.id}`);
    const expectedFlashcards =
      t.chapterId === 'ch6' ||
      t.chapterId === 'ch7' ||
      t.chapterId === 'ch8' ||
      t.chapterId === 'ch9'
        ? 3
        : 5;
    assert.equal(fcs.length, expectedFlashcards, `Expected ${expectedFlashcards} flashcards for ${t.id}`);
    const expectedGoldenLines =
      t.chapterId === 'ch4' || t.chapterId === 'ch5' ? 3 : 4;
    assert.equal(
      t.goldenLines.length,
      expectedGoldenLines,
      `Expected ${expectedGoldenLines} golden lines for ${t.id}`
    );
    assert.ok(t.comparisonTable.rows.length >= 3);
    assert.ok(t.twists.length >= 2);
    assert.ok(t.realQuestions.length >= 2);

    // Every MCQ has 4 unique options and valid correctIndex (0-3)
    for (const q of qs) {
      assert.equal(q.chapterId, t.chapterId, `Mismatched chapterId on ${q.id}`);
      assert.equal(q.options.length, 4, `Expected 4 options on ${q.id}`);
      assert.equal(new Set(q.options.map((o) => o.trim())).size, 4, `Duplicate options on ${q.id}`);
      assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3, `Invalid correctIndex on ${q.id}`);
    }
  }

  // Strict quality rule: every individual MCQ has unique explanation and memoryTrick
  const explanations = new Set(ALL_QUESTIONS.map((q) => q.explanation.trim()));
  const tricks = new Set(ALL_QUESTIONS.map((q) => q.memoryTrick.trim()));
  const ids = new Set(ALL_QUESTIONS.map((q) => q.id));
  assert.equal(ids.size, ALL_QUESTIONS.length, 'Duplicate MCQ IDs found');
  assert.equal(explanations.size, ALL_QUESTIONS.length, 'Generic/duplicate explanations found');
  assert.equal(tricks.size, ALL_QUESTIONS.length, 'Generic/duplicate memoryTricks found');
});

test('Bengali numeral and negative overtime timer formatting', () => {
  assert.equal(toBnDigits('25-26'), '২৫-২৬');
  assert.equal(formatTimerBn(25), '২৫s');
  assert.equal(formatTimerBn(0), '০০s');
  assert.equal(formatTimerBn(-7), '-০৭s');
  assert.equal(formatTimerBn(720), '১২:০০');
});

test('Finite unique-deck mastery loop + shuffled mistake retry + undo rollback', () => {
  const typeQuestions = getQuestionsByType('ch1_t1').slice(0, 3);
  let progress = createInitialProgress();
  let quiz = initTypeQuizState('ch1_t1', typeQuestions, progress);

  assert.equal(quiz.roundKind, 'unique');
  assert.equal(quiz.deckIds.length, 3);

  // Q1: select WRONG option first, then UNDO!
  const q1 = typeQuestions[0];
  const wrongIdx = (q1.correctIndex + 1) % 4;
  const afterWrong = submitQuizAnswer(quiz, q1, wrongIdx, progress);
  assert.equal(afterWrong.nextState.wrongInSession, 1);
  assert.ok(afterWrong.nextProgress.mistakes[q1.id]);

  const afterUndo = undoQuizAnswer(afterWrong.nextState, afterWrong.nextProgress);
  assert.equal(afterUndo.nextState.selectedOption, null);
  assert.equal(afterUndo.nextState.wrongInSession, 0);
  assert.equal(afterUndo.nextProgress.mistakes[q1.id], undefined, 'Undo must remove mistake from Mistake Notebook');
  assert.equal(afterUndo.nextState.roundMistakeIds.length, 0);

  // Now answer Q1 correctly
  const r1 = submitQuizAnswer(afterUndo.nextState, q1, q1.correctIndex, afterUndo.nextProgress);
  progress = r1.nextProgress;
  quiz = advanceQuizStep(r1.nextState);
  assert.ok(progress.masteredQuestionIds.includes(q1.id));

  // Q2: answer WRONG -> goes to Mistake Notebook & revision queue
  const q2 = typeQuestions[1];
  const q2Wrong = (q2.correctIndex + 1) % 4;
  const r2 = submitQuizAnswer(quiz, q2, q2Wrong, progress);
  progress = r2.nextProgress;
  quiz = advanceQuizStep(r2.nextState);
  assert.ok(progress.mistakes[q2.id]);
  assert.equal(progress.mistakes[q2.id].wrongCount, 1);

  // Q3: answer CORRECT -> Round 1 ends, transitions to Mistake Revision Round with Q2!
  const q3 = typeQuestions[2];
  const r3 = submitQuizAnswer(quiz, q3, q3.correctIndex, progress);
  progress = r3.nextProgress;
  quiz = advanceQuizStep(r3.nextState, () => 0.5);

  assert.equal(quiz.isComplete, false);
  assert.equal(quiz.roundKind, 'mistake_revision');
  assert.equal(quiz.roundNumber, 2);
  assert.deepEqual(quiz.deckIds, [q2.id]);

  // Answer Q2 correctly in Revision Round -> clears mistake & reaches 100% Complete!
  const rRev = submitQuizAnswer(quiz, q2, q2.correctIndex, progress);
  progress = rRev.nextProgress;
  quiz = advanceQuizStep(rRev.nextState);

  assert.equal(quiz.isComplete, true);
  assert.equal(progress.mistakes[q2.id], undefined);
  assert.ok(progress.masteredQuestionIds.includes(q2.id));
});

test('Flashcard sprint queue re-queues "আবার দেখব ↻" at back and completes on "পারি ✓"', () => {
  const cards = getFlashcardsByType('ch2_t3').slice(0, 2);
  const initial = initFlashcardSession(cards, () => 0);
  const firstId = initial.queueIds[0];
  const secondId = initial.queueIds[1];

  // Mark first card "আবার দেখব ↻" -> moves to back
  const afterReview = rateFlashcard(initial, false);
  assert.equal(afterReview.masteredCardId, null);
  assert.deepEqual(afterReview.nextSession.queueIds, [secondId, firstId]);

  // Mark second card "পারি ✓"
  const afterKnown1 = rateFlashcard(afterReview.nextSession, true);
  assert.equal(afterKnown1.masteredCardId, secondId);
  assert.deepEqual(afterKnown1.nextSession.queueIds, [firstId]);

  // Mark first card "পারি ✓" -> complete
  const afterKnown2 = rateFlashcard(afterKnown1.nextSession, true);
  assert.equal(afterKnown2.masteredCardId, firstId);
  assert.equal(afterKnown2.nextSession.isComplete, true);
});

test('Mini-Mock Test generates 20 balanced questions across all 9 chapters and computes -0.25 negative marking', () => {
  const chapterIds = BATCH1_CHAPTERS.map((c) => c.id);
  const deck = generateBalancedMockDeck(ALL_QUESTIONS, chapterIds, () => 0.42);
  assert.equal(deck.length, 20);

  for (const chId of chapterIds) {
    const count = deck.filter((q) => q.chapterId === chId).length;
    assert.ok(
      count >= 2 && count <= 3,
      `Expected 2 or 3 questions from ${chId}, got ${count}`
    );
  }

  // Answer 12 right, 4 wrong, 4 skipped -> Net score = 12 - (4 * 0.25) = 11.0
  const answers: Record<string, number | undefined> = {};
  deck.forEach((q, idx) => {
    if (idx < 12) answers[q.id] = q.correctIndex;
    else if (idx < 16) answers[q.id] = (q.correctIndex + 1) % 4;
    else answers[q.id] = undefined;
  });

  const evalResult = evaluateMockTest(deck, answers);
  assert.equal(evalResult.correct, 12);
  assert.equal(evalResult.wrong, 4);
  assert.equal(evalResult.skipped, 4);
  assert.equal(evalResult.netScore, 11);
  assert.equal(evalResult.accuracyPercent, 75);
  assert.ok(evalResult.weakestTypes.length > 0);
});

test('JSON Backup export and schema-validated import/restore preserves optional lastTypeId', () => {
  const progress = createInitialProgress();
  progress.masteredQuestionIds.push('ch1_t1_q1', 'ch2_t3_q1', 'ch6_q1', 'ch8_q1', 'ch9_q1');
  progress.lastChapterId = 'ch9';
  progress.lastTypeId = 'ch9_t1';
  const json = createBackupJson(progress, {theme: 'light', fontSize: 'large'});
  const parsed = parseAndValidateBackup(json);

  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.deepEqual(parsed.payload.progress.masteredQuestionIds, [
      'ch1_t1_q1',
      'ch2_t3_q1',
      'ch6_q1',
      'ch8_q1',
      'ch9_q1',
    ]);
    assert.equal(parsed.payload.progress.lastChapterId, 'ch9');
    assert.equal(parsed.payload.progress.lastTypeId, 'ch9_t1');
    assert.equal(parsed.payload.preferences?.theme, 'light');
  }

  // Legacy backup without lastTypeId migrates cleanly with lastTypeId === undefined
  const legacyPayload = JSON.parse(json);
  delete legacyPayload.progress.lastTypeId;
  const parsedLegacy = parseAndValidateBackup(JSON.stringify(legacyPayload));
  assert.equal(parsedLegacy.ok, true);
  if (parsedLegacy.ok) {
    assert.equal(parsedLegacy.payload.progress.lastTypeId, undefined);
  }

  const invalid = parseAndValidateBackup('{"app":"OtherApp"}');
  assert.equal(invalid.ok, false);
});

test('Dual chapter mastery computes completed types, mastered questions, and percentages accurately', () => {
  const ch1t1Ids = getQuestionsByType('ch1_t1').map((q) => q.id);
  const ch1t2Partial = getQuestionsByType('ch1_t2')
    .slice(0, 3)
    .map((q) => q.id);
  const ch3t1Ids = getQuestionsByType('ch3_t1').map((q) => q.id);
  const masteredSet = new Set([...ch1t1Ids, ...ch1t2Partial, ...ch3t1Ids]);

  const result = computeChapterMastery(
    BATCH1_CHAPTERS,
    TYPES_BY_CHAPTER,
    ALL_QUESTIONS,
    masteredSet
  );

  assert.equal(result.totalTypesCount, 45);
  assert.equal(result.totalCompletedTypes, 2);

  assert.deepEqual(result.byChapter.ch1, {
    mastered: 11,
    total: 40,
    completedTypes: 1,
    totalTypes: 5,
    percent: 28,
  });
  assert.deepEqual(result.byChapter.ch3, {
    mastered: 8,
    total: 40,
    completedTypes: 1,
    totalTypes: 5,
    percent: 20,
  });
  assert.deepEqual(result.byChapter.ch2, {
    mastered: 0,
    total: 40,
    completedTypes: 0,
    totalTypes: 5,
    percent: 0,
  });
});
