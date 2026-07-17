import { describe, expect, it } from "vitest";
import type { ReaderEvent, WordEvent } from "../domain/types";
import { defaultReaderSettings } from "../timing/timing";
import { createPlaybackController } from "./controller";
import type { Scheduler } from "./scheduler";

class FakeScheduler implements Scheduler {
  time = 0;
  callbacks = new Map<number, () => void>();
  delays: number[] = [];
  cleared: number[] = [];
  private nextHandle = 1;

  now = () => this.time;
  setTimeout = (callback: () => void, delayMs: number) => {
    const handle = this.nextHandle++;
    this.callbacks.set(handle, callback);
    this.delays.push(delayMs);
    return handle;
  };
  clearTimeout = (handle: unknown) => {
    this.cleared.push(handle as number);
    this.callbacks.delete(handle as number);
  };
  runNext() {
    const entry = this.callbacks.entries().next().value as [number, () => void] | undefined;
    if (!entry) throw new Error("No timer to run");
    const [handle, callback] = entry;
    this.callbacks.delete(handle);
    callback();
  }
}

const base = { documentId: "document", sectionPath: [] };
const word = (id: string): WordEvent => ({
  ...base, id, type: "word", raw: "read", spokenText: "read", prefix: "", core: "read", suffix: "", orpIndex: 1, emphasis: "normal", timingMultiplier: 1,
});
const checkpoint = (id: string): ReaderEvent => ({ ...base, id, type: "checkpoint", prompt: "Recall", excerpt: "Passage" });

describe("playback controller", () => {
  it("plays sequential events with exactly one scheduled timer", () => {
    const scheduler = new FakeScheduler();
    const controller = createPlaybackController(defaultReaderSettings, scheduler);
    controller.dispatch({ type: "LOAD", events: [word("1"), word("2")] });
    controller.dispatch({ type: "PLAY" });
    expect(scheduler.callbacks.size).toBe(1);
    scheduler.runNext();
    expect(controller.getState()).toMatchObject({ status: "playing", index: 1 });
    expect(scheduler.callbacks.size).toBe(1);
    scheduler.runNext();
    expect(controller.getState()).toEqual({ status: "completed", index: 1 });
  });

  it("cancels the timer and preserves the remaining event duration when paused", () => {
    const scheduler = new FakeScheduler();
    const controller = createPlaybackController(defaultReaderSettings, scheduler);
    controller.dispatch({ type: "LOAD", events: [word("1")] });
    controller.dispatch({ type: "PLAY" });
    scheduler.time = 50;
    controller.dispatch({ type: "PAUSE" });
    expect(scheduler.callbacks.size).toBe(0);
    controller.dispatch({ type: "PLAY" });
    expect(scheduler.delays).toEqual([300, 250]);
  });

  it("waits at manual gates until explicitly continued", () => {
    const scheduler = new FakeScheduler();
    const controller = createPlaybackController(defaultReaderSettings, scheduler);
    const gate: ReaderEvent = { ...base, id: "gate", type: "manual-gate", label: "Continue" };
    controller.dispatch({ type: "LOAD", events: [gate, word("2")] });
    controller.dispatch({ type: "PLAY" });
    expect(controller.getState()).toEqual({ status: "waiting", index: 0, reason: "manual-gate" });
    expect(scheduler.callbacks.size).toBe(0);
    controller.dispatch({ type: "CONTINUE_MANUAL_GATE" });
    expect(controller.getState()).toMatchObject({ status: "playing", index: 1 });
  });

  it("cancels a previous document timer, clamps navigation, and uses a preset WPM on the next event", () => {
    const scheduler = new FakeScheduler();
    const controller = createPlaybackController(defaultReaderSettings, scheduler);
    controller.dispatch({ type: "LOAD", events: [word("1"), word("2")] });
    controller.dispatch({ type: "PLAY" });
    controller.dispatch({ type: "SET_WPM", wpm: 500 });
    controller.dispatch({ type: "LOAD", events: [word("3"), word("4")] });
    expect(scheduler.callbacks.size).toBe(0);
    controller.dispatch({ type: "SEEK", index: 99 });
    expect(controller.getState()).toMatchObject({ index: 1 });
    controller.dispatch({ type: "SEEK", index: -10 });
    controller.dispatch({ type: "PLAY" });
    scheduler.runNext();
    expect(scheduler.delays.at(-1)).toBe(120);
  });

  it("ignores WPM commands outside the fixed presets", () => {
    const scheduler = new FakeScheduler();
    const controller = createPlaybackController(defaultReaderSettings, scheduler);
    controller.dispatch({ type: "SET_WPM", wpm: 220 });
    controller.dispatch({ type: "LOAD", events: [word("1")] });
    controller.dispatch({ type: "PLAY" });
    expect(scheduler.delays).toEqual([300]);
  });

  it("pauses for checkpoints, resumes explicitly, and does not recount a replayed checkpoint", () => {
    const scheduler = new FakeScheduler();
    const controller = createPlaybackController(defaultReaderSettings, scheduler);
    controller.dispatch({ type: "LOAD", events: [checkpoint("check"), word("word")] });
    controller.dispatch({ type: "PLAY" });
    expect(controller.getState()).toMatchObject({ status: "waiting", index: 0, reason: "checkpoint" });
    controller.dispatch({ type: "CONTINUE_CHECKPOINT" });
    expect(controller.getState()).toMatchObject({ status: "playing", index: 1 });
    controller.dispatch({ type: "SEEK", index: 0 });
    controller.dispatch({ type: "PLAY" });
    expect(controller.getState()).toMatchObject({ status: "playing", index: 1 });
    expect(scheduler.callbacks.size).toBe(1);
  });

  it("caps checkpoints per session and can disable remaining checkpoints", () => {
    const scheduler = new FakeScheduler();
    const controller = createPlaybackController({ ...defaultReaderSettings, checkpoints: { enabled: true, intervalWords: 250, maxCheckpointsPerSession: 0 } }, scheduler);
    controller.dispatch({ type: "LOAD", events: [checkpoint("c1"), word("word")] });
    controller.dispatch({ type: "PLAY" });
    expect(controller.getState()).toMatchObject({ status: "playing", index: 1 });
    const disableScheduler = new FakeScheduler();
    const disableController = createPlaybackController(defaultReaderSettings, disableScheduler);
    disableController.dispatch({ type: "LOAD", events: [checkpoint("c2"), word("word")] });
    disableController.dispatch({ type: "PLAY" });
    expect(disableController.getState()).toMatchObject({ status: "waiting", index: 0 });
    disableController.dispatch({ type: "DISABLE_CHECKPOINTS_FOR_SESSION" });
    expect(disableController.getState()).toMatchObject({ status: "playing", index: 1 });
    expect(disableScheduler.callbacks.size).toBe(1);
  });
});
