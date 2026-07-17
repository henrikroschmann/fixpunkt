import type { ReaderEvent, ReaderSettings } from "../domain/types";

export const readerWpmPresets = [100, 200, 500, 800, 1_000] as const;
export type ReaderWpm = typeof readerWpmPresets[number];
export const defaultReaderWpm: ReaderWpm = 200;

export function isReaderWpm(value: unknown): value is ReaderWpm {
  return typeof value === "number" && readerWpmPresets.includes(value as ReaderWpm);
}

export function normalizeReaderWpm(value: unknown): ReaderWpm {
  return isReaderWpm(value) ? value : defaultReaderWpm;
}

export function nearestReaderWpm(value: number): ReaderWpm {
  return readerWpmPresets.reduce((closest, preset) => Math.abs(preset - value) < Math.abs(closest - value) ? preset : closest, defaultReaderWpm);
}

export function adjacentReaderWpm(wpm: ReaderWpm, direction: -1 | 1): ReaderWpm {
  const index = readerWpmPresets.indexOf(wpm);
  return readerWpmPresets[Math.min(Math.max(index + direction, 0), readerWpmPresets.length - 1)];
}

export const defaultReaderSettings: ReaderSettings = {
  wpm: defaultReaderWpm,
  minimumWordDurationMs: 80,
  maximumWordDurationMs: 1_000,
  punctuation: { commaMultiplier: 0.35, semicolonMultiplier: 0.6, sentenceMultiplier: 1.2 },
  structure: { paragraphMultiplier: 2.5, listItemMultiplier: 0.8, h1Multiplier: 6.5, h2Multiplier: 4.5, h3ToH6Multiplier: 3, thematicBreakMultiplier: 8 },
  headingsRequireTap: false,
  codeBlocksRequireTap: true,
  tablesRequireTap: true,
  imagesRequireTap: true,
  focusColor: "#df4444",
  readerFont: "serif",
  fontScale: 1,
  showGuides: true,
  showBreadcrumb: true,
  reducedMotion: false,
  keepScreenAwake: false,
  specialBlockDurationMs: 1_500,
  checkpoints: { enabled: false, intervalWords: 250, maxCheckpointsPerSession: 3 },
};

export function normalizeReaderSettings(value: unknown): ReaderSettings {
  const candidate = typeof value === "object" && value !== null ? value as Partial<ReaderSettings> : {};
  const number = (input: unknown, fallback: number, minimum: number, maximum: number) =>
    typeof input === "number" && Number.isFinite(input) && input >= minimum && input <= maximum ? input : fallback;
  const bool = (input: unknown, fallback: boolean) => typeof input === "boolean" ? input : fallback;
  const punctuation: Partial<ReaderSettings["punctuation"]> = candidate.punctuation ?? {};
  const structure: Partial<ReaderSettings["structure"]> = candidate.structure ?? {};
  const checkpoints: Partial<ReaderSettings["checkpoints"]> = candidate.checkpoints ?? {};
  return {
    ...defaultReaderSettings,
    wpm: normalizeReaderWpm(candidate.wpm),
    minimumWordDurationMs: number(candidate.minimumWordDurationMs, defaultReaderSettings.minimumWordDurationMs, 0, 10_000),
    maximumWordDurationMs: number(candidate.maximumWordDurationMs, defaultReaderSettings.maximumWordDurationMs, 0, 10_000),
    punctuation: {
      commaMultiplier: number(punctuation.commaMultiplier, defaultReaderSettings.punctuation.commaMultiplier, 0, 15),
      semicolonMultiplier: number(punctuation.semicolonMultiplier, defaultReaderSettings.punctuation.semicolonMultiplier, 0, 15),
      sentenceMultiplier: number(punctuation.sentenceMultiplier, defaultReaderSettings.punctuation.sentenceMultiplier, 0, 15),
    },
    structure: {
      paragraphMultiplier: number(structure.paragraphMultiplier, defaultReaderSettings.structure.paragraphMultiplier, 0, 15),
      listItemMultiplier: number(structure.listItemMultiplier, defaultReaderSettings.structure.listItemMultiplier, 0, 15),
      h1Multiplier: number(structure.h1Multiplier, defaultReaderSettings.structure.h1Multiplier, 0, 15),
      h2Multiplier: number(structure.h2Multiplier, defaultReaderSettings.structure.h2Multiplier, 0, 15),
      h3ToH6Multiplier: number(structure.h3ToH6Multiplier, defaultReaderSettings.structure.h3ToH6Multiplier, 0, 15),
      thematicBreakMultiplier: number(structure.thematicBreakMultiplier, defaultReaderSettings.structure.thematicBreakMultiplier, 0, 15),
    },
    headingsRequireTap: bool(candidate.headingsRequireTap, defaultReaderSettings.headingsRequireTap),
    codeBlocksRequireTap: bool(candidate.codeBlocksRequireTap, defaultReaderSettings.codeBlocksRequireTap),
    tablesRequireTap: bool(candidate.tablesRequireTap, defaultReaderSettings.tablesRequireTap),
    imagesRequireTap: bool(candidate.imagesRequireTap, defaultReaderSettings.imagesRequireTap),
    focusColor: typeof candidate.focusColor === "string" && /^#[0-9a-f]{6}$/i.test(candidate.focusColor) ? candidate.focusColor : defaultReaderSettings.focusColor,
    readerFont: candidate.readerFont === "serif" || candidate.readerFont === "sans" || candidate.readerFont === "system" ? candidate.readerFont : defaultReaderSettings.readerFont,
    fontScale: number(candidate.fontScale, defaultReaderSettings.fontScale, .75, 1.75),
    showGuides: bool(candidate.showGuides, defaultReaderSettings.showGuides), showBreadcrumb: bool(candidate.showBreadcrumb, defaultReaderSettings.showBreadcrumb),
    reducedMotion: bool(candidate.reducedMotion, defaultReaderSettings.reducedMotion), keepScreenAwake: bool(candidate.keepScreenAwake, defaultReaderSettings.keepScreenAwake),
    specialBlockDurationMs: number(candidate.specialBlockDurationMs, defaultReaderSettings.specialBlockDurationMs, 0, 10_000),
    checkpoints: {
      enabled: bool(checkpoints.enabled, defaultReaderSettings.checkpoints.enabled),
      intervalWords: checkpoints.intervalWords === 150 || checkpoints.intervalWords === 250 || checkpoints.intervalWords === 400
        ? checkpoints.intervalWords : defaultReaderSettings.checkpoints.intervalWords,
      maxCheckpointsPerSession: number(checkpoints.maxCheckpointsPerSession, defaultReaderSettings.checkpoints.maxCheckpointsPerSession, 0, 3),
    },
  };
}

export function baseWordDurationMs(wpm: number): number {
  return 60_000 / wpm;
}

export function wordTimingMultiplier(core: string, suffix: string, settings: ReaderSettings): number {
  const length = [...core].length;
  let multiplier = length >= 18 ? 1.5 : length >= 13 ? 1.3 : length >= 9 ? 1.15 : 1;
  if (/[.!?…][”"')\]}]*$/u.test(suffix)) multiplier += settings.punctuation.sentenceMultiplier;
  else if (/[,][”"')\]}]*$/u.test(suffix)) multiplier += settings.punctuation.commaMultiplier;
  else if (/[;:][”"')\]}]*$/u.test(suffix)) multiplier += settings.punctuation.semicolonMultiplier;
  return multiplier;
}

export function durationFor(event: ReaderEvent, settings: ReaderSettings): number | "manual" {
  const base = baseWordDurationMs(event.type === "word" && event.wpm ? event.wpm : settings.wpm);
  switch (event.type) {
    case "word": return clamp(base * event.timingMultiplier, settings.minimumWordDurationMs, settings.maximumWordDurationMs);
    case "pause": return event.fixedDurationMs ?? base * (event.timingMultiplier ?? 1);
    case "heading": return event.continuation === "manual" ? "manual" : base * event.timingMultiplier;
    case "code-block":
    case "table":
    case "image": return event.continuation === "manual" ? "manual" : settings.specialBlockDurationMs;
    case "manual-gate":
    case "checkpoint":
    case "end": return "manual";
    case "quote-boundary":
    case "list-boundary": return base * 0.6;
  }
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}
