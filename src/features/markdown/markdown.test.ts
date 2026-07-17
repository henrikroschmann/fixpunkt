import { describe, expect, it } from "vitest";
import { parseAndCompileMarkdown, parseMarkdown } from "./markdown";
import { defaultReaderSettings } from "../reader/timing/timing";

const compile = (markdown: string) => parseAndCompileMarkdown(markdown, { documentId: "guide" });

describe("Markdown parser and reader compiler", () => {
  it("parses GFM into MDAST with source positions", () => {
    const tree = parseMarkdown("# Title\n\n| A | B |\n| - | - |\n| 1 | 2 |\n");
    expect(tree.children.map((node) => node.type)).toEqual(["heading", "table"]);
    expect(tree.children[0].position).toMatchObject({ start: { line: 1, column: 1 }, end: { line: 1, column: 8 } });
  });

  it("compiles headings, inline formatting, punctuation, and section paths", () => {
    const events = compile("# Intro\n\nHello, *world*! [Read this](https://example.test).\n\n## Next\nMore.");
    expect(events.filter((event) => event.type === "heading").map((event) => [event.type === "heading" && event.text, event.sectionPath.map((section) => section.title)])).toEqual([["Intro", ["Intro"]], ["Next", ["Intro", "Next"]]]);
    expect(events.filter((event) => event.type === "word").map((event) => [event.raw, event.emphasis])).toEqual([["Hello,", "normal"], ["world", "emphasis"], ["Read", "normal"], ["this", "normal"], ["More.", "normal"]]);
    expect(events.filter((event) => event.type === "pause").map((event) => event.reason)).toContain("punctuation");
    expect(events.at(-1)?.type).toBe("end");
  });

  it("retains source positions for emitted words", () => {
    const [word] = compile("Hello world.").filter((event) => event.type === "word");
    expect(word.sourcePosition).toEqual({ startLine: 1, startColumn: 1, endLine: 1, endColumn: 6 });
  });

  it("emits nested ordered and unordered list boundaries", () => {
    const events = compile("1. First\n   - Nested\n2. Second");
    expect(events.filter((event) => event.type === "list-boundary").map((event) => [event.phase, event.depth, event.ordered, event.ordinal])).toEqual([
      ["item-start", 1, true, 1], ["item-start", 2, false, undefined], ["item-end", 2, false, undefined], ["list-end", 2, false, undefined], ["item-end", 1, true, 1], ["item-start", 1, true, 2], ["item-end", 1, true, 2], ["list-end", 1, true, undefined],
    ]);
  });

  it("compiles quotes, fenced code, tables, images, and thematic breaks without raw HTML events", () => {
    const events = compile("> quoted\n\n```ts\nconst value = 1;\n```\n\n| A | B |\n| - | - |\n| 1 | 2 |\n\n![logo](logo.png \"Logo\")\n\n---\n\n<span>ignored</span>");
    expect(events.filter((event) => event.type === "quote-boundary").map((event) => event.phase)).toEqual(["start", "end"]);
    expect(events.find((event) => event.type === "code-block")).toMatchObject({ language: "ts", code: "const value = 1;" });
    expect(events.find((event) => event.type === "table")).toMatchObject({ columns: ["A", "B"], rows: [["1", "2"]] });
    expect(events.find((event) => event.type === "image")).toMatchObject({ src: "logo.png", alt: "logo", title: "Logo" });
    expect(events.some((event) => event.type === "pause" && event.reason === "thematic-break")).toBe(true);
  });

  it("preserves strikethrough text and normalizes reader directive WPM values to presets", () => {
    const events = compile("~~kept~~\n\n:::pause duration=2s\n:::\n\n:::reader mode=skip\nskipped words\n:::\n\n:::reader mode=manual wpm=220\nslow words\n:::\n\n:::reader wpm=900\nfast words\n:::");
    expect(events.filter((event) => event.type === "word").map((event) => event.raw)).toEqual(["kept", "slow", "words", "fast", "words"]);
    expect(events.find((event) => event.type === "pause" && event.fixedDurationMs === 2000)).toBeDefined();
    expect(events.find((event) => event.type === "word" && event.raw === "slow")).toMatchObject({ wpm: 200 });
    expect(events.find((event) => event.type === "word" && event.raw === "fast")).toMatchObject({ wpm: 800 });
    expect(events.some((event) => event.type === "manual-gate")).toBe(true);
  });

  it("keeps checkpoints off by default and emits them only at semantic boundaries when enabled", () => {
    const markdown = `${Array.from({ length: 150 }, (_, index) => `word${index + 1}`).join(" ")}.\n\nA new paragraph.`;
    expect(compile(markdown).some((event) => event.type === "checkpoint")).toBe(false);
    const events = parseAndCompileMarkdown(markdown, { documentId: "guide", settings: { ...defaultReaderSettings, checkpoints: { enabled: true, intervalWords: 150, maxCheckpointsPerSession: 3 } } });
    const checkpointIndex = events.findIndex((event) => event.type === "checkpoint");
    expect(checkpointIndex).toBeGreaterThan(0);
    expect(events[checkpointIndex - 1]).toMatchObject({ type: "pause", reason: "paragraph" });
  });

  it("honors authored checkpoint directives only when enabled and never treats them as raw HTML", () => {
    const markdown = "A completed idea.\n\n:::checkpoint\n\nAnother idea.";
    const off = compile(markdown);
    expect(off.some((event) => event.type === "checkpoint")).toBe(false);
    const on = parseAndCompileMarkdown(markdown, { documentId: "guide", settings: { ...defaultReaderSettings, checkpoints: { enabled: true, intervalWords: 250, maxCheckpointsPerSession: 3 } } });
    const checkpointIndex = on.findIndex((event) => event.type === "checkpoint");
    expect(on[checkpointIndex]).toMatchObject({ type: "checkpoint", prompt: "Stanna upp: vad var huvudidén i det du just läste?", excerpt: "A completed idea." });
    expect(on.slice(0, checkpointIndex).some((event) => event.type === "word" && event.raw === "Another")).toBe(false);
  });
});
