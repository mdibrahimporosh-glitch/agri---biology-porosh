export type ChapterId = 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5';

export type MemoryStrategy = 'rhyme' | 'logic' | 'table' | 'fact';

export interface ChapterMeta {
  id: ChapterId;
  order: number;
  title: string;
  shortTitle: string;
  paper: string;
  agriQuestionCount: number;
  targetDay: string;
  subtitle: string;
}

export interface ComparisonTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface TwistPair {
  leftTitle: string;
  leftText: string;
  rightTitle: string;
  rightText: string;
}

export interface RealAgriQuestion {
  year: string;
  question: string;
  answer: string;
}

export interface MasterType {
  id: string;
  chapterId: ChapterId;
  order: number;
  title: string;
  frequency: number;
  frequencyLabel?: string;
  strategy: MemoryStrategy;
  memoryHookTitle: string;
  memoryHook: string;
  goldenLines: string[];
  trap: string;
  nctbCoreLine: string;
  comparisonTable: ComparisonTable;
  twists: TwistPair[];
  realQuestions: RealAgriQuestion[];
}

export type DiagramPinCode = 'A' | 'B' | 'C' | 'D';

export interface DiagramPin {
  code: DiagramPinCode;
  /** Horizontal position in percent (0–100) relative to the 4:3 diagram image */
  x: number;
  /** Vertical position in percent (0–100) relative to the 4:3 diagram image */
  y: number;
  /** Short Bengali anatomical term */
  label: string;
  /** High-yield exam-focused Bengali explanation */
  detail: string;
}

export interface ScientificDiagram {
  id: string;
  typeId: string;
  title: string;
  subtitle: string;
  imagePath: string;
  alt: string;
  pins: [DiagramPin, DiagramPin, DiagramPin, DiagramPin];
}

export interface MCQ {
  id: string;
  typeId: string;
  chapterId: ChapterId;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  yearTag: string;
  explanation: string;
  memoryTrick: string;
}

export interface Flashcard {
  id: string;
  typeId: string;
  chapterId: ChapterId;
  front: string;
  back: string;
  hint: string;
  isAgriUnique?: boolean;
}

export interface MistakeEntry {
  questionId: string;
  typeId: string;
  chapterId: ChapterId;
  wrongCount: number;
  lastSelectedIndex: number;
  updatedAt: number;
}

export interface MockTestRecord {
  id: string;
  completedAt: number;
  totalQuestions: number;
  correct: number;
  wrong: number;
  skipped: number;
  netScore: number;
  durationSec: number;
  weakestTypeIds: string[];
}

export interface UserProgress {
  version: number;
  masteredQuestionIds: string[];
  masteredFlashcardIds: string[];
  mistakes: Record<string, MistakeEntry>;
  mockHistory: MockTestRecord[];
  lastChapterId: ChapterId;
  updatedAt: number;
}

export interface BackupPayload {
  app: 'AgriBioMaster';
  schemaVersion: number;
  exportedAt: string;
  progress: UserProgress;
  preferences?: {
    theme: 'dark' | 'light';
    fontSize: 'normal' | 'large';
  };
}
