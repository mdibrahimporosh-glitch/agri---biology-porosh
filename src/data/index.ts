import {ChapterId, Flashcard, MasterType, MCQ} from '../types/study';
import {BATCH1_CHAPTERS} from './chapters';
import {TYPES_CH1} from './types_ch1';
import {TYPES_CH2} from './types_ch2';
import {TYPES_CH3} from './types_ch3';
import {TYPES_CH4} from './types_ch4';
import {TYPES_CH5} from './types_ch5';
import {TYPES_CH6} from './types_ch6';
import {TYPES_CH7} from './types_ch7';
import {TYPES_CH8} from './types_ch8';
import {TYPES_CH9} from './types_ch9';
import {QUESTIONS_CH1} from './questions_ch1';
import {QUESTIONS_CH2} from './questions_ch2';
import {QUESTIONS_CH3} from './questions_ch3';
import {QUESTIONS_CH4} from './questions_ch4';
import {QUESTIONS_CH5} from './questions_ch5';
import {QUESTIONS_CH6} from './questions_ch6';
import {QUESTIONS_CH7} from './questions_ch7';
import {QUESTIONS_CH8} from './questions_ch8';
import {QUESTIONS_CH9} from './questions_ch9';
import {BATCH1_FLASHCARDS} from './flashcards';
import {DIAGRAMS_BY_TYPE_ID, getDiagramForType, SCIENTIFIC_DIAGRAMS} from './diagrams';

export {BATCH1_CHAPTERS, BATCH1_FLASHCARDS, DIAGRAMS_BY_TYPE_ID, getDiagramForType, SCIENTIFIC_DIAGRAMS};

export const ALL_TYPES: MasterType[] = [
  ...TYPES_CH1,
  ...TYPES_CH2,
  ...TYPES_CH3,
  ...TYPES_CH4,
  ...TYPES_CH5,
  ...TYPES_CH6,
  ...TYPES_CH7,
  ...TYPES_CH8,
  ...TYPES_CH9,
];

export const ALL_QUESTIONS: MCQ[] = [
  ...QUESTIONS_CH1,
  ...QUESTIONS_CH2,
  ...QUESTIONS_CH3,
  ...QUESTIONS_CH4,
  ...QUESTIONS_CH5,
  ...QUESTIONS_CH6,
  ...QUESTIONS_CH7,
  ...QUESTIONS_CH8,
  ...QUESTIONS_CH9,
];

export const TYPES_BY_CHAPTER: Record<ChapterId, MasterType[]> = {
  ch1: TYPES_CH1,
  ch2: TYPES_CH2,
  ch3: TYPES_CH3,
  ch4: TYPES_CH4,
  ch5: TYPES_CH5,
  ch6: TYPES_CH6,
  ch7: TYPES_CH7,
  ch8: TYPES_CH8,
  ch9: TYPES_CH9,
};

export const QUESTIONS_BY_ID: Record<string, MCQ> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q])
);

export const TYPES_BY_ID: Record<string, MasterType> = Object.fromEntries(
  ALL_TYPES.map((t) => [t.id, t])
);

export function getQuestionsByType(typeId: string): MCQ[] {
  return ALL_QUESTIONS.filter((q) => q.typeId === typeId);
}

export function getFlashcardsByType(typeId: string): Flashcard[] {
  return BATCH1_FLASHCARDS.filter((fc) => fc.typeId === typeId);
}

export function getAgriUniqueFlashcards(): Flashcard[] {
  return BATCH1_FLASHCARDS.filter((fc) => fc.isAgriUnique);
}

export function getNextMasterType(currentTypeId: string): MasterType | null {
  const idx = ALL_TYPES.findIndex((t) => t.id === currentTypeId);
  if (idx === -1 || idx + 1 >= ALL_TYPES.length) return null;
  return ALL_TYPES[idx + 1];
}
