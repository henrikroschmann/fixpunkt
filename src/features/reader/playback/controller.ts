import type { ReaderEvent, ReaderSettings } from "../domain/types";
import { durationFor, isReaderWpm } from "../timing/timing";
import type { Scheduler } from "./scheduler";

export type PlaybackState =
  | { status: "idle"; index: number }
  | { status: "playing"; index: number; startedAt: number }
  | { status: "paused"; index: number }
  | { status: "waiting"; index: number; reason: string }
  | { status: "completed"; index: number }
  | { status: "error"; index: number; message: string };

export type PlaybackCommand =
  | { type: "LOAD"; events: ReaderEvent[]; startIndex?: number }
  | { type: "PLAY" }
  | { type: "PAUSE" }
  | { type: "NEXT" }
  | { type: "PREVIOUS" }
  | { type: "SEEK"; index: number }
  | { type: "SKIP_BY"; delta: number }
  | { type: "SET_WPM"; wpm: number }
  | { type: "CONTINUE_MANUAL_GATE" }
  | { type: "CONTINUE_CHECKPOINT" }
  | { type: "SKIP_CHECKPOINT" }
  | { type: "DISABLE_CHECKPOINTS_FOR_SESSION" }
  | { type: "RESET" };

export interface PlaybackController {
  getState(): PlaybackState;
  dispatch(command: PlaybackCommand): void;
  subscribe(listener: (state: PlaybackState) => void): () => void;
}

export function createPlaybackController(initialSettings: ReaderSettings, scheduler: Scheduler): PlaybackController {
  let events: ReaderEvent[] = [];
  let settings = initialSettings;
  let state: PlaybackState = { status: "idle", index: 0 };
  let timer: unknown | undefined;
  let remainingMs: number | undefined;
  const seenCheckpoints = new Set<string>();
  let checkpointsDisabled = false;
  const listeners = new Set<(nextState: PlaybackState) => void>();

  const notify = () => listeners.forEach((listener) => listener(state));
  const setState = (nextState: PlaybackState) => { state = nextState; notify(); };
  const boundedIndex = (index: number) => events.length === 0 ? 0 : Math.min(Math.max(index, 0), events.length - 1);
  const cancelTimer = () => {
    if (timer !== undefined) scheduler.clearTimeout(timer);
    timer = undefined;
  };

  const complete = () => {
    cancelTimer();
    remainingMs = undefined;
    setState({ status: "completed", index: boundedIndex(state.index) });
  };

  const scheduleCurrent = (delayOverride?: number) => {
    if (events.length === 0) return complete();
    const event = events[boundedIndex(state.index)];
    const duration = durationFor(event, settings);
    if (duration === "manual") {
      cancelTimer();
      remainingMs = undefined;
      if (event.type === "end") return complete();
      if (event.type === "checkpoint") {
        if (checkpointsDisabled || seenCheckpoints.has(event.id) || seenCheckpoints.size >= settings.checkpoints.maxCheckpointsPerSession) return advance();
        seenCheckpoints.add(event.id);
      }
      return setState({ status: "waiting", index: state.index, reason: event.type });
    }
    const delay = delayOverride ?? duration;
    const startedAt = scheduler.now();
    cancelTimer();
    setState({ status: "playing", index: state.index, startedAt });
    timer = scheduler.setTimeout(() => {
      timer = undefined;
      remainingMs = undefined;
      advance();
    }, delay);
  };

  const advance = () => {
    if (events.length === 0 || state.status === "completed") return complete();
    const nextIndex = state.index + 1;
    if (nextIndex >= events.length) return complete();
    state = { status: "paused", index: nextIndex };
    scheduleCurrent();
  };

  const pause = () => {
    if (state.status !== "playing") return;
    const duration = durationFor(events[state.index], settings);
    remainingMs = typeof duration === "number"
      ? Math.max(0, duration - (scheduler.now() - state.startedAt))
      : undefined;
    cancelTimer();
    setState({ status: "paused", index: state.index });
  };

  const seek = (index: number, resume: boolean) => {
    cancelTimer();
    remainingMs = undefined;
    const nextIndex = boundedIndex(index);
    setState({ status: "paused", index: nextIndex });
    if (resume) scheduleCurrent();
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatch(command) {
      switch (command.type) {
        case "LOAD":
          cancelTimer();
          events = command.events;
          remainingMs = undefined;
          seenCheckpoints.clear();
          checkpointsDisabled = false;
          setState(events.length === 0
            ? { status: "completed", index: 0 }
            : { status: "paused", index: boundedIndex(command.startIndex ?? 0) });
          return;
        case "PLAY":
          if (state.status === "completed" || state.status === "waiting") return;
          scheduleCurrent(remainingMs);
          return;
        case "PAUSE": return pause();
        case "NEXT": return seek(state.index + 1, state.status === "playing");
        case "PREVIOUS": return seek(state.index - 1, state.status === "playing");
        case "SEEK": return seek(command.index, state.status === "playing");
        case "SKIP_BY": return seek(state.index + command.delta, state.status === "playing");
        case "SET_WPM":
          if (!isReaderWpm(command.wpm)) return;
          settings = { ...settings, wpm: command.wpm };
          return;
        case "CONTINUE_MANUAL_GATE":
          if (state.status === "waiting") advance();
          return;
        case "CONTINUE_CHECKPOINT":
        case "SKIP_CHECKPOINT":
          if (state.status === "waiting" && events[state.index]?.type === "checkpoint") advance();
          return;
        case "DISABLE_CHECKPOINTS_FOR_SESSION":
          checkpointsDisabled = true;
          if (state.status === "waiting" && events[state.index]?.type === "checkpoint") advance();
          return;
        case "RESET":
          cancelTimer();
          remainingMs = undefined;
          setState(events.length === 0 ? { status: "idle", index: 0 } : { status: "paused", index: 0 });
      }
    },
  };
}
