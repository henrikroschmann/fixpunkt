import { describe, expect, it } from "vitest";
import type { PauseEvent, WordEvent } from "../domain/types";
import { adjacentReaderWpm, baseWordDurationMs, defaultReaderSettings, durationFor, normalizeReaderSettings, readerWpmPresets, wordTimingMultiplier } from "./timing";

const base = { id: "1", documentId: "document", sectionPath: [] };
const word = (timingMultiplier: number): WordEvent => ({
  ...base, type: "word", raw: "word", spokenText: "word", prefix: "", core: "word", suffix: "", orpIndex: 1, emphasis: "normal", timingMultiplier,
});

describe("timing", () => {
  it("calculates base duration from WPM", () => {
    expect(baseWordDurationMs(200)).toBe(300);
  });

  it("uses only the fixed reading-speed presets", () => {
    expect(readerWpmPresets).toEqual([100, 200, 500, 800, 1_000]);
    expect(normalizeReaderSettings({ wpm: 500 }).wpm).toBe(500);
    expect(normalizeReaderSettings({ wpm: 220 }).wpm).toBe(200);
    expect(adjacentReaderWpm(200, 1)).toBe(500);
    expect(adjacentReaderWpm(100, -1)).toBe(100);
  });

  it("accounts for word length and terminal punctuation", () => {
    expect(wordTimingMultiplier("långord", ",", defaultReaderSettings)).toBe(1.35);
    expect(wordTimingMultiplier("sjuttonbokstavare", "!", defaultReaderSettings)).toBe(2.5);
  });

  it("clamps word durations and retains fixed pauses", () => {
    expect(durationFor(word(20), defaultReaderSettings)).toBe(1_000);
    const pause: PauseEvent = { ...base, type: "pause", reason: "custom", fixedDurationMs: 234 };
    expect(durationFor(pause, defaultReaderSettings)).toBe(234);
  });

  it("marks manual events as manual", () => {
    expect(durationFor({ ...base, type: "manual-gate", label: "Continue" }, defaultReaderSettings)).toBe("manual");
  });
});
