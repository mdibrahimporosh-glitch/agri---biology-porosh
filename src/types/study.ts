export type ChapterId = 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5' | 'ch6' | 'ch7' | 'ch8' | 'ch9';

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

export interface DiagramHighlightRegion {
  /** Horizontal radius in SVG viewBox (0–100 × 0–75) units */
  rx: number;
  /** Vertical radius in SVG viewBox (0–100 × 0–75) units */
  ry: number;
  /** Optional clockwise rotation in degrees to align with tilted anatomical structures */
  rotation?: number;
}

export interface DiagramPin {
  code: DiagramPinCode;
  /** Horizontal anatomical target anchor in percent (0–100) relative to the 4:3 diagram image */
  x: number;
  /** Vertical anatomical target anchor in percent (0–100) relative to the 4:3 diagram image */
  y: number;
  /** Optional horizontal position (0–100%) for the side callout badge in clean margin space */
  labelX?: number;
  /** Optional vertical position (0–100%) for the side callout badge in clean margin space */
  labelY?: number;
  /** Optional glowing highlight ellipse around (x, y) in SVG 0–100 × 0–75 viewBox units */
  highlight?: DiagramHighlightRegion;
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

export interface ChapterMasteryStats {
  mastered: number;
  total: number;
  completedTypes: number;
  totalTypes: number;
  percent: number;
}

export interface UserProgress {
  version: number;
  masteredQuestionIds: string[];
  masteredFlashcardIds: string[];
  mistakes: Record<string, MistakeEntry>;
  mockHistory: MockTestRecord[];
  lastChapterId: ChapterId;
  lastTypeId?: string;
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
