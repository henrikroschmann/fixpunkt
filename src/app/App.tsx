import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { parseAndCompileMarkdown } from "../features/markdown/markdown";
import type { ReaderEvent } from "../features/reader/domain/types";
import { splitForOrp } from "../features/reader/orp/orp";
import { createPlaybackController, type PlaybackController } from "../features/reader/playback/controller";
import { browserScheduler } from "../features/reader/playback/scheduler";
import { adjacentReaderWpm, defaultReaderSettings, normalizeReaderSettings, readerWpmPresets } from "../features/reader/timing/timing";
import { createBackup, downloadText, getPreferences, getProgress, listDocuments, parseBackup, restoreBackup, saveDocument, savePreferences, saveProgress } from "../features/persistence/repository";

const initialMarkdown = `# Reading with a fixed point

Fixpunkt preserves the shape of a document while helping you move through it with calm attention.

## A considered rhythm

The reader holds each word at one visual anchor, then leaves room for headings and paragraphs to breathe.

> Structure is not interruption. It is context.



### Notes in the margin

Use the outline to begin at any section. Code and tables stop for you rather than passing in a blur.



\`\`\`ts
const pace = 300;
reader.start(pace);
\`\`\`

| Moment | Intent |
| --- | --- |
| Heading | Reorient |
| Paragraph | Reflect |
`;
const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
const newId = () => crypto.randomUUID?.() ?? `document-${Date.now()}-${Math.random().toString(36).slice(2)}`;

type OutlineItem = { id: string; title: string; depth: number; eventIndex: number };

function isEditable(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
}

function usePlayback(controller: PlaybackController | null) {
  return useSyncExternalStore(
    (listener) => controller ? controller.subscribe(listener) : () => undefined,
    () => controller?.getState() ?? { status: "idle" as const, index: 0 },
  );
}

export function App() {
  const [documentId, setDocumentId] = useState("local-document");
  const [title, setTitle] = useState("A Fixed Point");
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const [readerStart, setReaderStart] = useState(0);
  const [readerOpen, setReaderOpen] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [storageMessage, setStorageMessage] = useState("");
  const [documents, setDocuments] = useState<Awaited<ReturnType<typeof listDocuments>>>([]);
  const [settings, setSettings] = useState(defaultReaderSettings);
  const [appearance, setAppearance] = useState<"system" | "dark" | "light">("system");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const createdAt = useRef(new Date().toISOString());
  const events = parseAndCompileMarkdown(markdown, { documentId, settings });
  const outline: OutlineItem[] = events.flatMap((event, eventIndex) => event.type === "heading" ? [{ id: event.sectionPath.at(-1)?.id ?? event.id, title: event.text, depth: event.depth, eventIndex }] : []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [documents, preferences] = await Promise.all([listDocuments(), getPreferences()]);
        setDocuments(documents);
        setSettings(normalizeReaderSettings(preferences?.reader));
        setAppearance(preferences?.appearance ?? "system");
        const document = documents.find((item) => item.id === preferences?.activeDocumentId) ?? documents[0];
        if (document && !cancelled) {
          const progress = await getProgress(document.id);
          if (cancelled) return;
          setDocumentId(document.id);
          setTitle(document.title);
          setMarkdown(document.markdown);
          createdAt.current = document.createdAt;
          setReaderStart(Math.min(Math.max(progress?.readerIndex ?? 0, 0), Math.max(0, parseAndCompileMarkdown(document.markdown, { documentId: document.id }).length - 1)));
        }
      } catch {
        if (!cancelled) setStorageMessage("Local storage is unavailable; changes will remain in this tab.");
      } finally {
        if (!cancelled) setIsLoaded(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    const timeout = window.setTimeout(() => {
      const now = new Date().toISOString();
      void Promise.all([
        saveDocument({ id: documentId, title, markdown, createdAt: createdAt.current, updatedAt: now }),
        savePreferences({ id: "preferences", activeDocumentId: documentId, reader: settings, appearance, updatedAt: now }),
      ]).catch(() => setStorageMessage("Could not save locally."));
    }, 500);
    return () => window.clearTimeout(timeout);
  }, [appearance, documentId, isLoaded, markdown, settings, title]);

  useEffect(() => { document.documentElement.dataset.appearance = appearance; }, [appearance]);

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      if (file.size > MAX_IMPORT_BYTES) throw new Error("This file is larger than the 5 MB import limit.");
      const content = await file.text();
      if (file.name.toLowerCase().endsWith(".json")) {
        const backup = parseBackup(JSON.parse(content));
        if (!backup) throw new Error("Invalid backup");
        await restoreBackup(backup);
        const document = backup.documents.find((item) => item.id === backup.preferences.activeDocumentId) ?? backup.documents[0];
        if (!document) throw new Error("Backup has no documents");
        const progress = backup.progress.find((item) => item.documentId === document.id);
        setDocuments(backup.documents); setSettings(normalizeReaderSettings(backup.preferences.reader)); setAppearance(backup.preferences.appearance ?? "system");
        setDocumentId(document.id); setTitle(document.title); setMarkdown(document.markdown); createdAt.current = document.createdAt;
        setReaderStart(Math.min(Math.max(progress?.readerIndex ?? 0, 0), Math.max(0, parseAndCompileMarkdown(document.markdown, { documentId: document.id }).length - 1)));
        setStorageMessage("Backup restored.");
      } else {
        if (!/\.(md|markdown|txt)$/i.test(file.name)) throw new Error("Unsupported document type");
        const imported = { id: newId(), title: file.name.replace(/\.(md|markdown|txt)$/i, "") || "Untitled document", markdown: content, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        await saveDocument(imported);
        setDocuments((items) => [imported, ...items]);
        setDocumentId(imported.id);
        setTitle(imported.title);
        setMarkdown(content);
        createdAt.current = imported.createdAt;
        setReaderStart(0);
        setStorageMessage("Document imported.");
      }
    } catch (error) {
      setStorageMessage(error instanceof Error && error.message.includes("5 MB") ? error.message : "Import failed. Choose a valid .md, .markdown, .txt, or Fixpunkt JSON backup.");
    }
  };

  const exportBackup = async () => {
    try {
      await saveDocument({ id: documentId, title, markdown, createdAt: createdAt.current, updatedAt: new Date().toISOString() });
      downloadText("fixpunkt-backup.json", JSON.stringify(await createBackup(), null, 2), "application/json");
    } catch {
      setStorageMessage("Could not create a backup.");
    }
  };

  const selectDocument = async (item: Awaited<ReturnType<typeof listDocuments>>[number]) => { const progress = await getProgress(item.id); setDocumentId(item.id); setTitle(item.title); setMarkdown(item.markdown); createdAt.current = item.createdAt; setReaderStart(progress?.readerIndex ?? 0); };
  const createDocument = () => { const now = new Date().toISOString(); const item = { id: newId(), title: "Untitled document", markdown: "", createdAt: now, updatedAt: now }; setDocuments((items) => [item, ...items]); setDocumentId(item.id); setTitle(item.title); setMarkdown(item.markdown); createdAt.current = now; setReaderStart(0); };

  if (readerOpen) return <Reader documentId={documentId} events={events} title={title} startIndex={readerStart} settings={settings} onExit={() => setReaderOpen(false)} />;

  const startReading = (index = 0) => {
    setReaderStart(index);
    setReaderOpen(true);
  };

  return <main className="app-shell workspace">
    <header className="workspace-header">
      <div><span className="wordmark">FIXPUNKT</span><span className="eyebrow">Document workspace</span></div>
      <div className="document-actions"><button className="secondary-button" type="button" onClick={createDocument}>New document</button><label className="secondary-button" htmlFor="document-import">Import<input id="document-import" type="file" accept=".md,.markdown,.txt,.json,text/markdown,text/plain,application/json" onChange={(event) => { void importFile(event.target.files?.[0]); event.target.value = ""; }} /></label><button className="secondary-button" type="button" onClick={() => setSettingsOpen((value) => !value)}>Settings</button><button className="secondary-button" type="button" onClick={() => downloadText(`${title || "document"}.md`, markdown, "text/markdown")}>Export Markdown</button><button className="secondary-button" type="button" onClick={() => void exportBackup()}>Export backup</button><button className="primary-button" type="button" onClick={() => startReading()}>Start reading</button></div>
    </header>
    <section className="document-meta">
      <label htmlFor="document-title">Title</label>
      <input id="document-title" value={title} onChange={(event) => setTitle(event.target.value)} />
      <span>{events.filter((event) => event.type === "word").length} words</span>
    </section>{storageMessage && <p className="storage-message" role="status">{storageMessage}</p>}
    <div className="workspace-grid">
      <aside className="outline-panel" aria-label="Document outline">
        <p className="panel-label">Library</p>{documents.map((item) => <button key={item.id} className="outline-item" type="button" aria-current={item.id === documentId} onClick={() => void selectDocument(item)}>{item.title}</button>)}
        <p className="panel-label">Outline</p>
        {outline.length ? outline.map((item) => <button key={item.id} type="button" className="outline-item" style={{ paddingInlineStart: `${(item.depth - 1) * 14 + 12}px` }} onClick={() => startReading(item.eventIndex)}>{item.title}</button>) : <p className="muted">Add a heading to build an outline.</p>}
      </aside>
      <section className="editor-panel">
        <label className="panel-label" htmlFor="markdown-editor">Markdown</label>
        <textarea id="markdown-editor" aria-label="Markdown editor" value={markdown} onChange={(event) => setMarkdown(event.target.value)} spellCheck="true" />
      </section>
      <section className="preview-panel" aria-label="Rendered preview">
        <p className="panel-label">Preview</p>
        <article className="markdown-preview"><ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]} skipHtml>{markdown}</ReactMarkdown></article>
      </section>
    </div>
    {settingsOpen && <Settings settings={settings} appearance={appearance} onSettings={setSettings} onAppearance={setAppearance} />}
  </main>;
}

function Reader({ documentId, events, title, startIndex, settings, onExit }: { documentId: string; events: ReaderEvent[]; title: string; startIndex: number; settings: typeof defaultReaderSettings; onExit: () => void }) {
  const [controller] = useState(() => {
    const playback = createPlaybackController(settings, browserScheduler);
    playback.dispatch({ type: "LOAD", events, startIndex });
    return playback;
  });
  const state = usePlayback(controller);
  const [wpm, setWpm] = useState(settings.wpm);
  const event = events[state.index];
  const heading = event?.sectionPath.at(-1)?.title ?? title;
  const wordCount = events.filter((item) => item.type === "word").length;
  const completedWords = events.slice(0, state.index + 1).filter((item) => item.type === "word").length;
  const progress = wordCount ? Math.round((completedWords / wordCount) * 100) : 0;

  useEffect(() => {
    void saveProgress({ documentId, readerIndex: state.index, updatedAt: new Date().toISOString() }).catch(() => undefined);
  }, [documentId, state.index]);

  const adjustWpm = (direction: -1 | 1) => {
    const next = adjacentReaderWpm(wpm, direction);
    setWpm(next);
    controller.dispatch({ type: "SET_WPM", wpm: next });
  };
  const togglePlayback = () => controller.dispatch({ type: state.status === "playing" ? "PAUSE" : "PLAY" });

  useEffect(() => {
    const onKeyDown = (keyboardEvent: KeyboardEvent) => {
      if (isEditable(keyboardEvent.target)) return;
      if ([" ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "-", "+", "Escape", "5", "1", "2"].includes(keyboardEvent.key)) keyboardEvent.preventDefault();
      if (keyboardEvent.key === " ") togglePlayback();
      if (keyboardEvent.key === "ArrowLeft") controller.dispatch(keyboardEvent.shiftKey ? { type: "SKIP_BY", delta: -10 } : { type: "PREVIOUS" });
      if (keyboardEvent.key === "ArrowRight") controller.dispatch(keyboardEvent.shiftKey ? { type: "SKIP_BY", delta: 10 } : { type: "NEXT" });
      if (keyboardEvent.key === "5") controller.dispatch({ type: "SKIP_BY", delta: 5 }); if (keyboardEvent.key === "1") controller.dispatch({ type: "SKIP_BY", delta: 10 }); if (keyboardEvent.key === "2") controller.dispatch({ type: "SKIP_BY", delta: 25 });
      if (keyboardEvent.key === "ArrowDown" || keyboardEvent.key === "-") adjustWpm(-1);
      if (keyboardEvent.key === "ArrowUp" || keyboardEvent.key === "+") adjustWpm(1);
      if (keyboardEvent.key === "Escape") onExit();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return <main className="reader-shell">
    <header className="reader-header"><button type="button" className="icon-button" onClick={onExit} aria-label="Exit reader">×</button><div><span className="eyebrow">Reading</span><p>{heading}</p></div><span className="progress-label">{progress}% complete</span></header>
    <section className="reader-stage" aria-label="Reader display">
      <ReaderDisplay event={event} waiting={state.status === "waiting"} onContinue={() => controller.dispatch({ type: "CONTINUE_MANUAL_GATE" })} onCheckpointContinue={() => controller.dispatch({ type: "CONTINUE_CHECKPOINT" })} onCheckpointSkip={() => controller.dispatch({ type: "SKIP_CHECKPOINT" })} onDisableCheckpoints={() => controller.dispatch({ type: "DISABLE_CHECKPOINTS_FOR_SESSION" })} />
    </section>
    <footer className="reader-controls">
      <div className="wpm-control"><button type="button" onClick={() => adjustWpm(-1)} aria-label="Reduce words per minute">−</button><output>{wpm} WPM</output><button type="button" onClick={() => adjustWpm(1)} aria-label="Increase words per minute">+</button></div>
      <div className="transport"><button type="button" onClick={() => controller.dispatch({ type: "PREVIOUS" })} aria-label="Previous event">Previous</button><button type="button" onClick={() => controller.dispatch({ type: "SKIP_BY", delta: -5 })}>-5</button><button type="button" onClick={() => controller.dispatch({ type: "SKIP_BY", delta: 5 })}>+5</button><button type="button" onClick={() => controller.dispatch({ type: "SKIP_BY", delta: 10 })}>+10</button><button type="button" onClick={() => controller.dispatch({ type: "SKIP_BY", delta: 25 })}>+25</button><button className="play-button" type="button" onClick={togglePlayback} aria-label={state.status === "playing" ? "Pause" : "Play"}>{state.status === "playing" ? "Pause" : "Play"}</button><button type="button" onClick={() => controller.dispatch({ type: "NEXT" })} aria-label="Next event">Next</button></div>
      <div className="progress-track" aria-label={`${progress}% complete`}><span style={{ width: `${progress}%` }} /></div>
    </footer>
  </main>;
}

function ReaderDisplay({ event, waiting, onContinue, onCheckpointContinue, onCheckpointSkip, onDisableCheckpoints }: { event: ReaderEvent | undefined; waiting: boolean; onContinue: () => void; onCheckpointContinue: () => void; onCheckpointSkip: () => void; onDisableCheckpoints: () => void }) {
  if (!event || event.type === "end") return <div className="transition"><span className="eyebrow">Complete</span><h1>That is the end.</h1></div>;
  if (event.type === "word") {
    const split = splitForOrp(event);
    return <div className="reader-word" aria-label={event.raw}><span className="reader-word__left">{split.left}</span><span className="reader-word__focus">{split.focus}</span><span className="reader-word__right">{split.right}</span></div>;
  }
  if (event.type === "heading") return <div className="transition"><span className="eyebrow">Heading {event.depth}</span><h1>{event.text}</h1>{waiting && <button className="primary-button" type="button" onClick={onContinue}>Continue</button>}</div>;
  if (event.type === "code-block") return <SpecialBlock title={event.language ? `${event.language} code` : "Code"} waiting={waiting} onContinue={onContinue}><pre><code>{event.code}</code></pre></SpecialBlock>;
  if (event.type === "table") return <SpecialBlock title="Table" waiting={waiting} onContinue={onContinue}><div className="table-scroll"><table><thead><tr>{event.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{event.rows.map((row, index) => <tr key={index}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div></SpecialBlock>;
  if (event.type === "image") return <SpecialBlock title="Image" waiting={waiting} onContinue={onContinue}><img src={event.src} alt={event.alt} /><p>{event.alt || "Image"}</p></SpecialBlock>;
  if (event.type === "manual-gate") return <SpecialBlock title={event.label} waiting={waiting} onContinue={onContinue}><p>Continue when you are ready.</p></SpecialBlock>;
  if (event.type === "checkpoint") return <Checkpoint event={event} waiting={waiting} onContinue={onCheckpointContinue} onSkip={onCheckpointSkip} onDisable={onDisableCheckpoints} />;
  return <div className="reader-pause" aria-hidden="true">·</div>;
}

function Checkpoint({ event, waiting, onContinue, onSkip, onDisable }: { event: Extract<ReaderEvent, { type: "checkpoint" }>; waiting: boolean; onContinue: () => void; onSkip: () => void; onDisable: () => void }) {
  const [showPassage, setShowPassage] = useState(false);
  return <article className="special-block checkpoint"><span className="eyebrow">Frivillig läspaus</span><h1>{event.prompt}</h1><p className="muted">Det här är en privat studiehjälp, inte ett prov eller en bedömning. Ditt svar sparas inte.</p><label htmlFor={`checkpoint-response-${event.id}`}>Egen reflektion (valfri)<textarea id={`checkpoint-response-${event.id}`} aria-label="Egen reflektion (valfri)" /></label><button type="button" onClick={() => setShowPassage((value) => !value)}>{showPassage ? "Dölj passage" : "Visa passage"}</button>{showPassage && <blockquote>{event.excerpt}</blockquote>}<div className="checkpoint-actions"><button className="primary-button" type="button" disabled={!waiting} onClick={onContinue}>Fortsätt</button><button type="button" disabled={!waiting} onClick={onSkip}>Hoppa över</button><button type="button" disabled={!waiting} onClick={onDisable}>Stäng av checkpoints för detta läspass</button></div></article>;
}

function SpecialBlock({ title, children, waiting, onContinue }: { title: string; children: React.ReactNode; waiting: boolean; onContinue: () => void }) {
  return <article className="special-block"><span className="eyebrow">{title}</span>{children}{waiting && <button className="primary-button" type="button" onClick={onContinue}>Continue</button>}</article>;
}

function Settings({ settings, appearance, onSettings, onAppearance }: { settings: typeof defaultReaderSettings; appearance: "system" | "dark" | "light"; onSettings: (settings: typeof defaultReaderSettings) => void; onAppearance: (appearance: "system" | "dark" | "light") => void }) {
  const number = (key: "specialBlockDurationMs", value: string) => onSettings(normalizeReaderSettings({ ...settings, [key]: Number(value) }));
  const multiplier = (key: keyof typeof settings.structure, value: string) => onSettings(normalizeReaderSettings({ ...settings, structure: { ...settings.structure, [key]: Number(value) } }));
  const check = (key: "headingsRequireTap" | "codeBlocksRequireTap" | "tablesRequireTap" | "imagesRequireTap" | "reducedMotion", value: boolean) => onSettings({ ...settings, [key]: value });
  return <section className="settings-panel" aria-label="Reader settings"><h2>Reader settings</h2><label>WPM <select value={settings.wpm} onChange={(event) => onSettings(normalizeReaderSettings({ ...settings, wpm: Number(event.target.value) }))}>{readerWpmPresets.map((wpm) => <option key={wpm} value={wpm}>{wpm} WPM</option>)}</select></label><label>Appearance <select value={appearance} onChange={(event) => onAppearance(event.target.value as "system" | "dark" | "light")}><option value="system">System</option><option value="dark">Dark</option><option value="light">Light</option></select></label><fieldset><legend>Studieinställningar: förståelsepauser</legend><p className="muted">Valfria, privata pauser för aktiv återkallning. De är inte diagnostik, betyg eller automatisk förståelsebedömning och inga fritextsvar sparas.</p><label><input type="checkbox" checked={settings.checkpoints.enabled} onChange={(event) => onSettings(normalizeReaderSettings({ ...settings, checkpoints: { ...settings.checkpoints, enabled: event.target.checked } }))} /> Aktivera förståelsepauser</label><label>Ord mellan förslag <select value={settings.checkpoints.intervalWords} onChange={(event) => onSettings(normalizeReaderSettings({ ...settings, checkpoints: { ...settings.checkpoints, intervalWords: Number(event.target.value) as 150 | 250 | 400 } }))}><option value={150}>150 ord</option><option value={250}>250 ord</option><option value={400}>400 ord</option></select></label><label>Högst per läspass <input type="number" min="0" max="3" value={settings.checkpoints.maxCheckpointsPerSession} onChange={(event) => onSettings(normalizeReaderSettings({ ...settings, checkpoints: { ...settings.checkpoints, maxCheckpointsPerSession: Number(event.target.value) } }))} /></label></fieldset><label>Paragraph pause <input type="number" min="0" max="15" step=".1" value={settings.structure.paragraphMultiplier} onChange={(event) => multiplier("paragraphMultiplier", event.target.value)} /></label><label>List pause <input type="number" min="0" max="15" step=".1" value={settings.structure.listItemMultiplier} onChange={(event) => multiplier("listItemMultiplier", event.target.value)} /></label><label>Heading pause <input type="number" min="0" max="15" step=".1" value={settings.structure.h2Multiplier} onChange={(event) => multiplier("h2Multiplier", event.target.value)} /></label><label>Special block duration (ms) <input type="number" min="0" max="10000" value={settings.specialBlockDurationMs} onChange={(event) => number("specialBlockDurationMs", event.target.value)} /></label>{([ ["headingsRequireTap", "Headings require continue"], ["codeBlocksRequireTap", "Code requires continue"], ["tablesRequireTap", "Tables require continue"], ["imagesRequireTap", "Images require continue"], ["reducedMotion", "Reduced motion"] ] as const).map(([key, label]) => <label key={key}><input type="checkbox" checked={settings[key]} onChange={(event) => check(key, event.target.checked)} /> {label}</label>)}</section>;
}
