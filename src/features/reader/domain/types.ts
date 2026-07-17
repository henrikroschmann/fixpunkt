import type { ReaderWpm } from "../timing/timing";

export interface SourcePosition {
  startLine: number;
  startColumn: number;
  endLine: number;
  endColumn: number;
}

export interface SectionRef {
  id: string;
  depth: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
}

export interface ReaderEventBase {
  id: string;
  documentId: string;
  sourcePosition?: SourcePosition;
  sectionPath: SectionRef[];
}

export interface WordEvent extends ReaderEventBase {
  type: "word";
  raw: string;
  spokenText: string;
  prefix: string;
  core: string;
  suffix: string;
  orpIndex: number;
  emphasis: "normal" | "strong" | "emphasis" | "code";
  timingMultiplier: number;
  wpm?: ReaderWpm;
}

export interface HeadingEvent extends ReaderEventBase {
  type: "heading";
  depth: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
  continuation: "automatic" | "manual";
  timingMultiplier: number;
}

export interface PauseEvent extends ReaderEventBase {
  type: "pause";
  reason: "punctuation" | "paragraph" | "list-item" | "heading" | "quote" | "thematic-break" | "custom";
  timingMultiplier?: number;
  fixedDurationMs?: number;
}

interface SpecialBlockEvent extends ReaderEventBase {
  continuation: "manual" | "automatic";
}

export interface CodeBlockEvent extends SpecialBlockEvent {
  type: "code-block";
  language?: string;
  code: string;
}

export interface TableEvent extends SpecialBlockEvent {
  type: "table";
  columns: string[];
  rows: string[][];
}

export interface ImageEvent extends SpecialBlockEvent {
  type: "image";
  src: string;
  alt: string;
  title?: string;
}

export interface QuoteBoundaryEvent extends ReaderEventBase {
  type: "quote-boundary";
  phase: "start" | "end";
}

export interface ListBoundaryEvent extends ReaderEventBase {
  type: "list-boundary";
  phase: "item-start" | "item-end" | "list-end";
  depth: number;
  ordered: boolean;
  ordinal?: number;
}

export interface ManualGateEvent extends ReaderEventBase {
  type: "manual-gate";
  label: string;
}

export interface CheckpointEvent extends ReaderEventBase {
  type: "checkpoint";
  prompt: string;
  excerpt: string;
}

export interface EndEvent extends ReaderEventBase {
  type: "end";
}

export type ReaderEvent =
  | WordEvent
  | HeadingEvent
  | PauseEvent
  | CodeBlockEvent
  | TableEvent
  | ImageEvent
  | QuoteBoundaryEvent
  | ListBoundaryEvent
  | ManualGateEvent
  | CheckpointEvent
  | EndEvent;

export interface ReaderSettings {
  wpm: ReaderWpm;
  minimumWordDurationMs: number;
  maximumWordDurationMs: number;
  punctuation: { commaMultiplier: number; semicolonMultiplier: number; sentenceMultiplier: number };
  structure: {
    paragraphMultiplier: number;
    listItemMultiplier: number;
    h1Multiplier: number;
    h2Multiplier: number;
    h3ToH6Multiplier: number;
    thematicBreakMultiplier: number;
  };
  headingsRequireTap: boolean;
  codeBlocksRequireTap: boolean;
  tablesRequireTap: boolean;
  imagesRequireTap: boolean;
  focusColor: string;
  readerFont: "serif" | "sans" | "system";
  fontScale: number;
  showGuides: boolean;
  showBreadcrumb: boolean;
  reducedMotion: boolean;
  keepScreenAwake: boolean;
  specialBlockDurationMs: number;
  checkpoints: {
    enabled: boolean;
    intervalWords: 150 | 250 | 400;
    maxCheckpointsPerSession: number;
  };
}
