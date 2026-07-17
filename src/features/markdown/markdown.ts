import { unified } from "unified";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import type { Content, Parent, PhrasingContent, Root } from "mdast";
import { calculateOrpIndex } from "../reader/orp/orp";
import { splitToken, tokenize } from "../reader/domain/tokenizer";
import type { ReaderEvent, SectionRef, SourcePosition, WordEvent } from "../reader/domain/types";
import { defaultReaderSettings, nearestReaderWpm, wordTimingMultiplier, type ReaderWpm } from "../reader/timing/timing";
import type { ReaderSettings } from "../reader/domain/types";

export interface CompileMarkdownOptions {
  documentId: string;
  locale?: string;
  settings?: ReaderSettings;
}

interface Compiler {
  source: string;
  documentId: string;
  locale?: string;
  events: ReaderEvent[];
  sectionPath: SectionRef[];
  headingIds: Map<string, number>;
  nextId: number;
  settings: ReaderSettings;
  continuation?: "manual" | "automatic";
  wpm?: ReaderWpm;
  wordsSinceCheckpoint: number;
  recentWords: string[];
}

type EmittableReaderEvent<T extends ReaderEvent = ReaderEvent> = T extends ReaderEvent ? Omit<T, "id" | "documentId" | "sectionPath"> : never;

const parser = unified().use(remarkParse).use(remarkGfm);

export function parseMarkdown(markdown: string): Root {
  return parser.parse(markdown);
}

export function compileMarkdown(tree: Root, source: string, options: CompileMarkdownOptions): ReaderEvent[] {
  const compiler: Compiler = {
    source,
    documentId: options.documentId,
    locale: options.locale,
    events: [],
    sectionPath: [],
    headingIds: new Map(),
    nextId: 1, settings: options.settings ?? defaultReaderSettings, wordsSinceCheckpoint: 0, recentWords: [],
  };
  compileBlocks(compiler, tree.children, 0);
  emit(compiler, { type: "end", sourcePosition: positionOf(tree) });
  return compiler.events;
}

export function parseAndCompileMarkdown(markdown: string, options: CompileMarkdownOptions): ReaderEvent[] {
  if (!markdown.includes(":::")) return compileMarkdown(parseMarkdown(markdown), markdown, options);
  const compiler: Compiler = { source: markdown, documentId: options.documentId, locale: options.locale, settings: options.settings ?? defaultReaderSettings, events: [], sectionPath: [], headingIds: new Map(), nextId: 1, wordsSinceCheckpoint: 0, recentWords: [] };
  const chunks = markdown.split(/(^:::(?:pause|reader)[^\n]*\n(?:[\s\S]*?\n)?:::[ \t]*$|^:::checkpoint[ \t]*$)/m);
  for (const chunk of chunks) {
    if (/^:::checkpoint[ \t]*$/.test(chunk)) { emitCheckpoint(compiler); continue; }
    const match = chunk.match(/^:::(pause|reader)([^\n]*)\n([\s\S]*?)\n?:::[ \t]*$/);
    if (!match) { compileBlocks(compiler, parseMarkdown(chunk).children, 0); continue; }
    const [, kind, attrs, body] = match;
    if (kind === "pause") {
      const seconds = attrs.match(/\bduration=(\d+(?:\.\d+)?)s\b/)?.[1];
      if (seconds) emit(compiler, { type: "pause", reason: "custom", fixedDurationMs: Number(seconds) * 1_000 });
      continue;
    }
    const mode = attrs.match(/\bmode=(manual|skip)\b/)?.[1];
    if (mode === "skip") continue;
    const oldContinuation = compiler.continuation; const oldWpm = compiler.wpm;
    compiler.continuation = mode === "manual" ? "manual" : undefined;
    const directiveWpm = Number(attrs.match(/\bwpm=(\d+)\b/)?.[1]);
    compiler.wpm = Number.isFinite(directiveWpm) && directiveWpm > 0 ? nearestReaderWpm(directiveWpm) : undefined;
    compileBlocks(compiler, parseMarkdown(body).children, 0);
    if (mode === "manual") emit(compiler, { type: "manual-gate", label: "Continue" });
    compiler.continuation = oldContinuation; compiler.wpm = oldWpm;
  }
  emit(compiler, { type: "end" });
  return compiler.events;
}

function compileBlocks(compiler: Compiler, nodes: Content[], listDepth: number): void {
  for (const node of nodes) {
    switch (node.type) {
      case "heading":
        compileHeading(compiler, node);
        break;
      case "paragraph":
        compileInline(compiler, node.children, "normal");
        emit(compiler, { type: "pause", reason: "paragraph", timingMultiplier: compiler.settings.structure.paragraphMultiplier, sourcePosition: positionOf(node) });
        maybeEmitCheckpoint(compiler);
        break;
      case "list":
        compileList(compiler, node, listDepth + 1);
        break;
      case "blockquote":
        emit(compiler, { type: "quote-boundary", phase: "start", sourcePosition: positionOf(node) });
        compileBlocks(compiler, node.children, listDepth);
        emit(compiler, { type: "quote-boundary", phase: "end", sourcePosition: positionOf(node) });
        break;
      case "code":
        emit(compiler, { type: "code-block", language: node.lang ?? undefined, code: node.value, continuation: compiler.continuation ?? (compiler.settings.codeBlocksRequireTap ? "manual" : "automatic"), sourcePosition: positionOf(node) });
        break;
      case "table":
        emit(compiler, {
          type: "table",
          columns: node.children[0]?.children.map(textOf) ?? [],
          rows: node.children.slice(1).map((row) => row.children.map(textOf)),
          continuation: compiler.continuation ?? (compiler.settings.tablesRequireTap ? "manual" : "automatic"),
          sourcePosition: positionOf(node),
        });
        break;
      case "thematicBreak":
        emit(compiler, { type: "pause", reason: "thematic-break", timingMultiplier: compiler.settings.structure.thematicBreakMultiplier, sourcePosition: positionOf(node) });
        break;
      case "html":
        break;
      default:
        if ("children" in node) compileBlocks(compiler, node.children as Content[], listDepth);
    }
  }
}

function compileHeading(compiler: Compiler, node: Extract<Content, { type: "heading" }>): void {
  const title = textOf(node).trim();
  const id = headingId(compiler, title);
  compiler.sectionPath = [...compiler.sectionPath.filter((section) => section.depth < node.depth), { id, depth: node.depth, title }];
  emit(compiler, {
    type: "heading",
    depth: node.depth,
    text: title,
    continuation: compiler.continuation ?? (compiler.settings.headingsRequireTap ? "manual" : "automatic"),
    timingMultiplier: headingMultiplier(compiler, node.depth),
    sourcePosition: positionOf(node),
  });
  emit(compiler, { type: "pause", reason: "heading", timingMultiplier: headingMultiplier(compiler, node.depth), sourcePosition: positionOf(node) });
  maybeEmitCheckpoint(compiler);
}

function compileList(compiler: Compiler, list: Extract<Content, { type: "list" }>, depth: number): void {
  for (let index = 0; index < list.children.length; index += 1) {
    const item = list.children[index];
    emit(compiler, { type: "list-boundary", phase: "item-start", depth, ordered: Boolean(list.ordered), ordinal: list.ordered ? (list.start ?? 1) + index : undefined, sourcePosition: positionOf(item) });
    compileBlocks(compiler, item.children, depth);
    emit(compiler, { type: "list-boundary", phase: "item-end", depth, ordered: Boolean(list.ordered), ordinal: list.ordered ? (list.start ?? 1) + index : undefined, sourcePosition: positionOf(item) });
    emit(compiler, { type: "pause", reason: "list-item", timingMultiplier: compiler.settings.structure.listItemMultiplier, sourcePosition: positionOf(item) });
  }
  emit(compiler, { type: "list-boundary", phase: "list-end", depth, ordered: Boolean(list.ordered), sourcePosition: positionOf(list) });
  maybeEmitCheckpoint(compiler);
}

function compileInline(compiler: Compiler, nodes: PhrasingContent[], emphasis: WordEvent["emphasis"]): void {
  for (const node of nodes) {
    switch (node.type) {
      case "text":
        emitWords(compiler, node.value, emphasis, node.position?.start.offset);
        break;
      case "emphasis":
        compileInline(compiler, node.children, "emphasis");
        break;
      case "strong":
        compileInline(compiler, node.children, "strong");
        break;
      case "delete":
        compileInline(compiler, node.children, emphasis);
        break;
      case "inlineCode":
        emitWords(compiler, node.value, "code", node.position?.start.offset);
        break;
      case "link":
        compileInline(compiler, node.children, emphasis);
        break;
      case "image":
        emit(compiler, { type: "image", src: node.url, alt: node.alt ?? "", title: node.title ?? undefined, continuation: compiler.continuation ?? (compiler.settings.imagesRequireTap ? "manual" : "automatic"), sourcePosition: positionOf(node) });
        break;
      case "break":
        emit(compiler, { type: "pause", reason: "paragraph", timingMultiplier: defaultReaderSettings.structure.paragraphMultiplier, sourcePosition: positionOf(node) });
        break;
      case "html":
        break;
    }
  }
}

function emitWords(compiler: Compiler, text: string, emphasis: WordEvent["emphasis"], startOffset?: number): void {
  let searchOffset = 0;
  for (const raw of tokenize(text, compiler.locale)) {
    const index = text.indexOf(raw, searchOffset);
    searchOffset = index + raw.length;
    const parts = splitToken(raw);
    const sourcePosition = startOffset === undefined || index === -1 ? undefined : positionAt(compiler.source, startOffset + index, raw.length);
    if (parts.core) {
      emit(compiler, {
        type: "word",
        raw,
        spokenText: parts.core,
        prefix: parts.prefix,
        core: parts.core,
        suffix: parts.suffix,
        orpIndex: calculateOrpIndex(parts.core),
        emphasis,
        timingMultiplier: wordTimingMultiplier(parts.core, parts.suffix, compiler.settings), wpm: compiler.wpm,
        sourcePosition,
      });
      compiler.wordsSinceCheckpoint += 1;
      compiler.recentWords.push(raw);
      if (compiler.recentWords.length > 48) compiler.recentWords.shift();
    }
    if (/[.!?…][”"')\]}]*$/u.test(parts.core ? parts.suffix : raw) || /[,;:][”"')\]}]*$/u.test(parts.core ? parts.suffix : raw)) {
      emit(compiler, { type: "pause", reason: "punctuation", sourcePosition });
    }
  }
}

const checkpointPrompt = "Stanna upp: vad var huvudidén i det du just läste?";

function maybeEmitCheckpoint(compiler: Compiler): void {
  if (compiler.settings.checkpoints.enabled && compiler.wordsSinceCheckpoint >= compiler.settings.checkpoints.intervalWords) emitCheckpoint(compiler);
}

function emitCheckpoint(compiler: Compiler): void {
  if (!compiler.settings.checkpoints.enabled || compiler.wordsSinceCheckpoint === 0) return;
  emit(compiler, { type: "checkpoint", prompt: checkpointPrompt, excerpt: compiler.recentWords.join(" ") });
  compiler.wordsSinceCheckpoint = 0;
  compiler.recentWords = [];
}

function emit(compiler: Compiler, event: EmittableReaderEvent): void {
  compiler.events.push({ ...event, id: `event-${compiler.nextId++}`, documentId: compiler.documentId, sectionPath: [...compiler.sectionPath] } as ReaderEvent);
}

function headingId(compiler: Compiler, title: string): string {
  const base = title.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/(^-|-$)/gu, "") || "section";
  const count = compiler.headingIds.get(base) ?? 0;
  compiler.headingIds.set(base, count + 1);
  return count === 0 ? base : `${base}-${count + 1}`;
}

function headingMultiplier(compiler: Compiler, depth: number): number {
  return depth === 1 ? compiler.settings.structure.h1Multiplier : depth === 2 ? compiler.settings.structure.h2Multiplier : compiler.settings.structure.h3ToH6Multiplier;
}

function textOf(node: Parent): string {
  return node.children.map((child) => "value" in child ? child.value : "children" in child ? textOf(child) : "").join("");
}

function positionOf(node: { position?: { start: { line: number; column: number }; end: { line: number; column: number } } }): SourcePosition | undefined {
  if (!node.position) return undefined;
  return { startLine: node.position.start.line, startColumn: node.position.start.column, endLine: node.position.end.line, endColumn: node.position.end.column };
}

function positionAt(source: string, offset: number, length: number): SourcePosition {
  const start = pointAt(source, offset);
  const end = pointAt(source, offset + length);
  return { startLine: start.line, startColumn: start.column, endLine: end.line, endColumn: end.column };
}

function pointAt(source: string, offset: number): { line: number; column: number } {
  const before = source.slice(0, offset);
  const line = before.split("\n").length;
  return { line, column: offset - before.lastIndexOf("\n") };
}
