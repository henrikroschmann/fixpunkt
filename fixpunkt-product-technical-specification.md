# Fixpunkt — Product & Technical Specification

## 1. Product identity

**Name:** Fixpunkt  
**Tagline:** Läs snabbare. Behåll sammanhanget.  
**Product type:** Offline-first Progressive Web App for structured RSVP speed reading of Markdown documents.

### Name rationale

“Fixpunkt” describes both the fixed visual anchor used by the ORP reader and the mental anchor created by headings, paragraphs, and section transitions. The name works naturally in Swedish while remaining understandable as a product name internationally.

---

## 2. Product vision

Fixpunkt turns Markdown into a paced, structured reading experience.

Unlike basic RSVP readers that flatten an entire document into a stream of words, Fixpunkt preserves document structure:

- headings become section transitions
- paragraphs create breathing space
- punctuation affects timing
- lists maintain item boundaries
- quotes remain semantically distinct
- code blocks and tables pause the reader and display as structured content
- images are shown with alt text
- the current document section remains visible throughout reading

The product should feel calm, precise, private, and focused rather than gamified.

---

## 3. Primary user stories

### Document creation and import

As a user, I can:

- paste Markdown into an editor
- import a `.md` or `.txt` file
- open a previously saved local document
- drag and drop a Markdown file on desktop
- share text into the app where platform support allows
- preview the Markdown before reading
- give a document a title and optional tags

### Reading

As a user, I can:

- start RSVP reading from the beginning
- start from a selected heading or paragraph
- pause and resume
- go backward or forward by 1, 5, 10, or 25 reading events
- change WPM while reading
- see the current heading and progress
- temporarily reveal surrounding text
- switch between focus mode and rendered-document mode
- configure section, paragraph, list, and punctuation pauses
- tap a code block, table, image, or formula to continue
- automatically save my current reading position

### Personalization

As a user, I can configure:

- WPM
- font family
- font size
- text weight
- focus-character color
- dark, light, or system appearance
- ORP algorithm
- pause strengths
- whether headings require manual continuation
- whether code and tables require manual continuation
- reduced-motion behavior
- screen wake lock where supported
- keyboard and touch controls

### Privacy and portability

As a user, I can:

- use the app without creating an account
- store all documents locally
- export my library and preferences
- delete all local data
- install the app to my home screen
- use previously opened documents offline

---

## 4. Scope

## 4.1 MVP

The first production-worthy release includes:

1. Markdown editor
2. Rendered Markdown preview
3. Markdown AST parsing
4. Reading-event compiler
5. RSVP focus reader
6. ORP focus-character alignment
7. adaptive word timing
8. semantic pauses
9. heading transition screens
10. list-item boundaries
11. manual code-block and table screens
12. progress tracking
13. local document library
14. offline PWA support
15. import/export
16. keyboard and touch controls
17. accessibility baseline
18. automated unit and end-to-end tests

## 4.2 Not in the MVP

Defer these until the reading engine is stable:

- cloud synchronization
- user accounts
- collaboration
- PDF extraction
- EPUB parsing
- OCR
- AI summarization
- text-to-speech
- browser-extension capture
- social features
- reading statistics shared across devices

---

## 5. Information architecture

### Main routes

```text
/
├── Library
├── New document
├── Document/:documentId
│   ├── Edit
│   ├── Preview
│   ├── Outline
│   └── Read
├── Settings
├── Import
└── About
```

### Mobile navigation

Use a bottom navigation bar:

- Library
- New
- Settings

Document screens use contextual top navigation rather than the global bottom navigation.

### Desktop layout

Use a responsive split workspace:

```text
┌─────────────────────────────────────────────────────────┐
│ App header                                              │
├──────────────┬──────────────────────┬───────────────────┤
│ Outline      │ Markdown editor      │ Rendered preview  │
│              │                      │                   │
└──────────────┴──────────────────────┴───────────────────┘
```

Panels should be collapsible. The user can enter reading mode from the selected heading or block.

---

## 6. Visual design specification

## 6.1 Design character

The interface should feel:

- dark and cinematic
- editorial rather than technical
- minimal but not empty
- precise and calm
- high-contrast without harsh glare
- suitable for long sessions

Avoid:

- bright gradients
- excessive glassmorphism
- gamified streaks
- dense toolbars
- large decorative illustrations during reading
- continuously animated UI elements

## 6.2 Design tokens

```css
:root {
  --bg-primary: #080808;
  --bg-secondary: #101010;
  --bg-elevated: #171717;
  --surface-hover: #202020;

  --text-primary: #f4f1ec;
  --text-secondary: #aaa6a0;
  --text-muted: #706d68;

  --focus: #df4444;
  --focus-hover: #ef5555;
  --section-accent: #cbb6e9;

  --border-subtle: rgba(255, 255, 255, 0.10);
  --border-strong: rgba(255, 255, 255, 0.20);

  --success: #71c78a;
  --warning: #e8bc66;
  --danger: #df5c5c;

  --radius-sm: 8px;
  --radius-md: 14px;
  --radius-lg: 24px;

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;
  --space-8: 64px;
}
```

## 6.3 Typography

Recommended roles:

- RSVP word: readable serif or highly legible humanist serif
- application UI: neutral sans-serif
- editor and code: monospace

Do not bundle commercial fonts. Use system fallbacks by default.

```css
--font-reader: ui-serif, Georgia, Cambria, "Times New Roman", serif;
--font-ui: Inter, ui-sans-serif, system-ui, sans-serif;
--font-code: "SFMono-Regular", Consolas, "Liberation Mono", monospace;
```

### Reader typography

- mobile RSVP size: `clamp(2.25rem, 10vw, 4.5rem)`
- desktop RSVP size: `clamp(3rem, 6vw, 6rem)`
- line height: `1`
- font weight: `650–750`
- letter spacing: `-0.02em`
- no text wrapping for ordinary RSVP words

## 6.4 Reading screen

```text
┌──────────────────────────────────────┐
│ ×        Current section       ⋯     │
│          Chapter 3 of 8              │
│                                      │
│          ──────┬──────               │
│              foc|us                  │
│          ──────┴──────               │
│                                      │
│                                      │
│    300 WPM       ◀   ▶       ⚙       │
│          ●──●──●──○──○               │
└──────────────────────────────────────┘
```

Key rules:

- the focus character remains at a fixed horizontal coordinate
- guide marks are subtle and must not compete with the word
- controls fade after inactivity, but remain accessible on tap or pointer movement
- heading breadcrumb remains visible
- progress is visible but subdued
- screen must not shift when word length changes

## 6.5 Section transition

Display the full heading, not one word at a time.

```text
CHAPTER 4

Händelsehantering

Tap to continue
```

Behavior:

- H1: strongest transition
- H2: medium transition
- H3–H6: compact transition
- user setting: automatic or manual continuation
- current heading becomes the breadcrumb for subsequent reading events

## 6.6 Special block presentation

### Code

Show the entire block or a bounded scroll region with syntax styling.

Actions:

- continue
- skip block
- read explanation/alt text where present
- open in document view

### Table

Show a horizontally scrollable table on small screens. Provide an optional “linearized” representation.

### Image

Show the image with alt text. Require manual continuation by default.

### Blockquote

Show a quote card briefly before reading its content, or apply a distinct breadcrumb marker.

---

## 7. Markdown support

## 7.1 Baseline syntax

Support CommonMark-style Markdown plus selected GitHub-flavored features:

- headings
- paragraphs
- emphasis
- strong emphasis
- strikethrough
- ordered lists
- unordered lists
- task lists
- links
- images
- blockquotes
- inline code
- fenced code blocks
- thematic breaks
- tables
- hard breaks
- footnotes, if the selected parser plugins support them reliably

## 7.2 Custom directives

Support optional Fixpunkt directives:

```markdown
:::pause duration=2s
:::
```

```markdown
:::reader mode=manual
This block requires manual continuation.
:::
```

```markdown
:::reader mode=skip
This block is present in document mode but omitted from RSVP.
:::
```

```markdown
:::reader wpm=220
This paragraph temporarily uses 220 WPM.
:::
```

Directives must degrade safely when viewed in another Markdown renderer.

## 7.3 Sanitization

Rendered HTML must be sanitized. Raw HTML should be disabled by default. A future advanced setting may permit raw HTML only with strict sanitization.

---

## 8. Reading-event domain model

```ts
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
  | EndEvent;

export interface ReaderEventBase {
  id: string;
  documentId: string;
  sourcePosition?: SourcePosition;
  sectionPath: SectionRef[];
}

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
  reason:
    | "punctuation"
    | "paragraph"
    | "list-item"
    | "heading"
    | "quote"
    | "thematic-break"
    | "custom";
  timingMultiplier?: number;
  fixedDurationMs?: number;
}

export interface CodeBlockEvent extends ReaderEventBase {
  type: "code-block";
  language?: string;
  code: string;
  continuation: "manual" | "automatic";
}

export interface TableEvent extends ReaderEventBase {
  type: "table";
  columns: string[];
  rows: string[][];
  continuation: "manual" | "automatic";
}

export interface ImageEvent extends ReaderEventBase {
  type: "image";
  src: string;
  alt: string;
  title?: string;
  continuation: "manual" | "automatic";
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

export interface EndEvent extends ReaderEventBase {
  type: "end";
}
```

---

## 9. Parsing and compilation pipeline

```text
Markdown source
    ↓
Markdown parser
    ↓
MDAST syntax tree
    ↓
Document normalization
    ↓
Semantic block traversal
    ↓
Tokenization
    ↓
ORP analysis
    ↓
Timing analysis
    ↓
ReaderEvent[]
    ↓
Playback engine
```

### Responsibilities by stage

#### Markdown parser

Produces a syntax tree while preserving source positions.

#### Normalizer

- assigns stable node IDs
- resolves heading hierarchy
- removes unsupported dangerous content
- records source positions
- normalizes whitespace
- preserves inline emphasis semantics

#### Semantic compiler

Transforms AST blocks into reader events.

#### Tokenizer

Separates:

- opening punctuation
- lexical core
- closing punctuation
- Unicode letters and numbers
- dashes and apostrophes
- abbreviations where practical

Use `Intl.Segmenter` where available, with a deterministic fallback tokenizer.

#### ORP analyzer

Calculates a focus index inside the lexical core.

#### Timing analyzer

Calculates event duration based on:

- WPM
- token length
- punctuation
- paragraph boundaries
- section level
- list boundaries
- custom directives
- user settings

---

## 10. ORP algorithm

The algorithm should align the recognition point, not the geometric center of the full token.

### MVP heuristic

```ts
export function calculateOrpIndex(core: string): number {
  const length = [...core].length;

  if (length <= 1) return 0;
  if (length <= 5) return 1;
  if (length <= 9) return 2;
  if (length <= 13) return 3;
  return 4;
}
```

### Required behavior

- calculate against Unicode code points, not UTF-16 code units
- exclude opening and trailing punctuation
- clamp the index to the lexical core
- preserve punctuation visually
- use the same fixed screen anchor for every event

### Layout

Render with a three-column grid:

```css
.reader-word {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  width: min(92vw, 64rem);
}

.reader-word__left {
  text-align: right;
}

.reader-word__focus {
  color: var(--focus);
}

.reader-word__right {
  text-align: left;
}
```

The focus character belongs in the central column. Prefix punctuation and text before the focus character belong in the left column.

---

## 11. Timing model

### Base duration

```ts
baseWordDurationMs = 60_000 / wpm;
```

### Suggested multipliers

| Event | Multiplier |
|---|---:|
| ordinary word | 1.0 |
| 9–12 characters | 1.15 |
| 13–17 characters | 1.30 |
| 18+ characters | 1.50 |
| comma | +0.35 |
| semicolon/colon | +0.60 |
| sentence ending | +1.20 |
| list item ending | +0.80 |
| paragraph ending | +2.50 |
| H3–H6 transition | 3.0 |
| H2 transition | 4.5 |
| H1 transition | 6.5 |
| thematic break | 8.0 |

### Duration function

```ts
export function durationFor(
  event: ReaderEvent,
  settings: ReaderSettings
): number | "manual" {
  const base = 60_000 / settings.wpm;

  switch (event.type) {
    case "word":
      return clamp(
        base * event.timingMultiplier,
        settings.minimumWordDurationMs,
        settings.maximumWordDurationMs
      );

    case "pause":
      if (event.fixedDurationMs !== undefined) {
        return event.fixedDurationMs;
      }

      return base * (event.timingMultiplier ?? 1);

    case "heading":
      return event.continuation === "manual"
        ? "manual"
        : base * event.timingMultiplier;

    case "code-block":
    case "table":
    case "image":
    case "manual-gate":
      return event.continuation === "automatic"
        ? settings.specialBlockDurationMs
        : "manual";

    case "quote-boundary":
    case "list-boundary":
      return base * 0.6;

    case "end":
      return "manual";
  }
}
```

### Scheduling

Do not use a permanent `setInterval`. Use a self-scheduling timeout based on the current event duration.

Requirements:

- pause immediately without waiting for current timeout
- preserve remaining duration where practical
- respond to WPM changes on the next event
- avoid event skipping when the tab loses focus
- pause automatically after a long background suspension
- use a monotonic clock such as `performance.now()`

---

## 12. Playback engine

Model playback as an explicit state machine.

```ts
export type PlaybackState =
  | { status: "idle"; index: number }
  | { status: "playing"; index: number; startedAt: number }
  | { status: "paused"; index: number }
  | { status: "waiting"; index: number; reason: string }
  | { status: "completed"; index: number }
  | { status: "error"; index: number; message: string };
```

### Commands

```ts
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
  | { type: "RESET" };
```

### Invariants

- index is always within event bounds
- only one timer may exist
- pause cancels the active timer
- loading a new document cancels the old timer
- completion is idempotent
- persisted position updates are debounced
- seeking never mutates compiled events

---

## 13. Reader settings

```ts
export interface ReaderSettings {
  wpm: number;
  minimumWordDurationMs: number;
  maximumWordDurationMs: number;

  punctuation: {
    commaMultiplier: number;
    semicolonMultiplier: number;
    sentenceMultiplier: number;
  };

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
}
```

### Validation

- WPM: 60–1,200
- default WPM: 300
- font scale: 0.75–1.75
- pause multipliers: 0–15
- color must pass contrast rules against the background
- invalid imported settings fall back field-by-field rather than rejecting the entire file

---

## 14. Data model

```ts
export interface DocumentRecord {
  id: string;
  title: string;
  markdown: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  lastOpenedAt?: string;
  contentHash: string;
  parserVersion: number;
}

export interface ReadingProgress {
  documentId: string;
  eventIndex: number;
  sourcePosition?: SourcePosition;
  percentage: number;
  updatedAt: string;
  completedAt?: string;
}

export interface ReadingSession {
  id: string;
  documentId: string;
  startedAt: string;
  endedAt?: string;
  startEventIndex: number;
  endEventIndex?: number;
  averageWpm?: number;
}

export interface AppPreferences {
  schemaVersion: number;
  reader: ReaderSettings;
  appearance: "system" | "dark" | "light";
  locale: string;
}
```

### Storage

Use IndexedDB for:

- documents
- progress
- preferences
- optional reading sessions
- imported files or image blobs

Use `localStorage` only for tiny bootstrap values such as the last selected appearance, if needed.

---

## 15. Local persistence schema

```text
fixpunkt
├── documents
│   ├── key: id
│   ├── index: updatedAt
│   └── index: lastOpenedAt
├── progress
│   └── key: documentId
├── sessions
│   ├── key: id
│   └── index: documentId
├── preferences
│   └── key: singleton
└── assets
    └── key: id
```

Migrations must be versioned and tested.

---

## 16. Import and export

### Import formats

MVP:

- `.md`
- `.markdown`
- `.txt`
- pasted text
- Fixpunkt JSON backup

### Export formats

- original Markdown
- Fixpunkt backup containing:
  - documents
  - progress
  - settings
  - schema version

### Backup envelope

```ts
export interface FixpunktBackup {
  format: "fixpunkt-backup";
  version: 1;
  exportedAt: string;
  documents: DocumentRecord[];
  progress: ReadingProgress[];
  preferences: AppPreferences;
}
```

### Import safety

- validate JSON against a schema
- enforce file-size limits
- reject unsupported versions with a useful message
- never execute imported HTML or scripts
- create new IDs on collision unless the user explicitly chooses replacement

---

## 17. PWA behavior

Requirements:

- installable manifest
- offline application shell
- offline access to locally stored documents
- service-worker update prompt
- cache versioning
- icon set
- standalone display mode
- theme and background colors
- safe-area support on iPhone
- app resumes to last document without automatically starting playback

Do not cache arbitrary remote images forever. Prefer local imported assets or explicit bounded runtime caching.

---

## 18. Accessibility

### Keyboard

Required shortcuts:

| Action | Key |
|---|---|
| play/pause | Space |
| previous event | Left |
| next event | Right |
| back 10 events | Shift+Left |
| forward 10 events | Shift+Right |
| reduce WPM | Down or `-` |
| increase WPM | Up or `+` |
| exit reader | Escape |
| reveal context | `C` |
| settings | `S` |

Shortcuts must not fire while the user is typing in an editor or input control.

### Screen readers

RSVP animation is not inherently suitable for screen readers. Provide:

- a fully accessible rendered-document mode
- labelled controls
- semantic headings
- progress announced only on request, not every word
- no per-word live-region announcements
- textual equivalents for graphical progress indicators

### Visual accessibility

- do not rely on the red focus color alone
- maintain a fixed focus guide
- support increased font size
- support reduced motion
- avoid flashing
- ensure touch targets are at least comfortably tappable
- preserve zoom unless a compelling platform constraint exists

---

## 19. Performance requirements

### Targets

- initial app shell interactive: under 2 seconds on a mid-range phone under reasonable conditions
- reader event transition work: under 8 ms in normal cases
- no visible layout shift between ordinary words
- import and compile a 100,000-word Markdown document without freezing the UI for multiple seconds
- save progress without interrupting playback
- offline startup after first successful load
- memory remains bounded when reading large files

### Strategy

- compile large documents in a Web Worker
- process AST nodes incrementally
- persist compiled event chunks only if profiling proves useful
- virtualize long previews and outlines where needed
- avoid rendering the full Markdown preview while focus mode is active
- memoize document outline and content hash
- debounce editor parsing
- use cancellation when source Markdown changes during compilation

---

## 20. Security and privacy

### Principles

- local-first
- no account required
- no analytics by default
- no document content sent to a server
- no raw HTML execution
- no remote code execution
- explicit user action before opening external links

### Threats and mitigations

| Threat | Mitigation |
|---|---|
| malicious Markdown HTML | raw HTML disabled; sanitize rendered output |
| dangerous URL schemes | allowlist safe schemes |
| huge imported file | size limits and streaming/worker processing |
| corrupted backup | schema validation and transactional import |
| service-worker stale assets | versioned cache and update flow |
| XSS through document title | render as text, never HTML |
| external image tracking | block or proxy only in future; warn before remote loading |
| local data loss | backup/export and migration tests |

---

## 21. Recommended technical stack

### Front end

- React
- TypeScript with strict compiler settings
- Vite
- CSS Modules or plain scoped CSS
- a lightweight state-management approach using React state plus a reducer/state machine
- unified + remark parser ecosystem
- mdast node types
- rehype pipeline for rendered preview
- a sanitizer in the preview pipeline
- IndexedDB wrapper
- vite-plugin-pwa
- Vitest
- Testing Library
- Playwright

### Avoid for the MVP

- a backend
- Redux unless application complexity proves it necessary
- server-side rendering
- micro-frontends
- an AI dependency
- a large component framework that dictates the visual identity
- storing every derived reader event unless profiling justifies it

---

## 22. Suggested project structure

```text
src/
├── app/
│   ├── App.tsx
│   ├── routes.tsx
│   └── providers/
├── features/
│   ├── documents/
│   │   ├── application/
│   │   ├── domain/
│   │   ├── infrastructure/
│   │   └── ui/
│   ├── markdown/
│   │   ├── parser/
│   │   ├── compiler/
│   │   ├── directives/
│   │   └── preview/
│   ├── reader/
│   │   ├── domain/
│   │   ├── playback/
│   │   ├── timing/
│   │   ├── orp/
│   │   └── ui/
│   ├── library/
│   ├── settings/
│   └── import-export/
├── shared/
│   ├── components/
│   ├── hooks/
│   ├── storage/
│   ├── validation/
│   ├── workers/
│   └── styles/
├── tests/
└── main.tsx
```

### Architectural rule

Keep the reading compiler and playback engine framework-independent. They should be testable as pure TypeScript without React or browser rendering.

---

## 23. Core interfaces

```ts
export interface MarkdownParser {
  parse(markdown: string): Promise<MarkdownDocument>;
}

export interface ReaderCompiler {
  compile(
    document: MarkdownDocument,
    settings: ReaderSettings,
    signal?: AbortSignal
  ): Promise<ReaderCompilation>;
}

export interface ReaderCompilation {
  events: ReaderEvent[];
  outline: OutlineNode[];
  diagnostics: CompilationDiagnostic[];
}

export interface PlaybackController {
  getState(): PlaybackState;
  dispatch(command: PlaybackCommand): void;
  subscribe(listener: (state: PlaybackState) => void): () => void;
}

export interface DocumentRepository {
  get(id: string): Promise<DocumentRecord | undefined>;
  list(): Promise<DocumentRecord[]>;
  save(document: DocumentRecord): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface ProgressRepository {
  get(documentId: string): Promise<ReadingProgress | undefined>;
  save(progress: ReadingProgress): Promise<void>;
}
```

---

## 24. Error handling

Errors should be recoverable and user-facing.

### Categories

- parse warning
- unsupported Markdown construct
- failed import
- storage quota issue
- failed migration
- worker failure
- corrupted backup
- unavailable remote asset
- service-worker update problem

### Behavior

- never discard source Markdown because rendering failed
- preserve the last valid compiled document
- display line and column where available
- allow reading to continue around unsupported nodes
- log technical detail locally in development, not to a server by default

---

## 25. Testing strategy

## 25.1 Unit tests

### ORP

Test:

- empty token
- one-character word
- punctuation-only token
- Unicode characters
- Swedish characters
- emoji-surrounded tokens
- apostrophes
- hyphenated words
- very long words

### Timing

Test:

- base WPM calculation
- punctuation multipliers
- word-length multipliers
- clamping
- custom fixed pauses
- manual gates
- setting changes

### Markdown compiler

Golden tests for:

- headings
- paragraphs
- nested lists
- task lists
- blockquotes
- inline code
- fenced code
- tables
- thematic breaks
- links
- images
- custom directives
- source positions
- section-path tracking

### Playback state machine

Test:

- play
- pause
- seek
- end
- timer replacement
- repeated commands
- manual gates
- reload
- background suspension recovery

## 25.2 Integration tests

- Markdown source → AST → events
- document save → reload → resume
- import backup → restore
- settings migration
- worker cancellation
- PWA update prompt

## 25.3 End-to-end tests

With Playwright:

1. create a Markdown document
2. preview it
3. begin from H2
4. observe heading transition
5. play through a paragraph
6. pause on a code block
7. resume
8. change WPM
9. close and reopen
10. verify restored position

Test mobile viewport, desktop viewport, keyboard controls, and offline mode.

---

## 26. Acceptance criteria for the MVP

The MVP is complete when:

- Markdown can be pasted, edited, saved, reopened, and exported
- preview accurately represents supported Markdown
- headings and paragraph boundaries affect playback
- ORP character remains visually fixed across different word lengths
- punctuation and long words affect duration
- code blocks, tables, and images do not get flattened into meaningless word streams
- progress survives page reload and app restart
- the app works offline after installation/first load
- there is no required account or payment
- all core reader-engine tests pass
- keyboard and touch controls work
- the app remains usable with reduced motion and enlarged text
- invalid imported content cannot execute scripts

---

## 27. Implementation phases

### Phase 1 — Reading engine

- domain types
- tokenizer
- ORP calculator
- timing engine
- playback state machine
- unit tests

### Phase 2 — Markdown compiler

- parser integration
- AST traversal
- heading hierarchy
- paragraph and list pauses
- code/table/image special events
- compiler golden tests

### Phase 3 — Reader UI

- fixed ORP layout
- controls
- heading transitions
- special block screens
- responsive mobile behavior
- accessibility controls

### Phase 4 — Document workspace

- editor
- preview
- outline
- starting-point selection
- autosave

### Phase 5 — Persistence and PWA

- IndexedDB repositories
- progress restore
- import/export
- installable app
- offline shell
- update flow

### Phase 6 — Hardening

- Web Worker compilation
- large document tests
- security review
- accessibility review
- end-to-end tests
- release packaging

---

## 28. Future roadmap

### Version 1.1

- EPUB import
- share target
- browser extension
- reading presets
- reading-session statistics
- document search
- multiple themes

### Version 1.2

- optional encrypted sync
- desktop wrapper if justified
- PDF text import
- custom Markdown plugins
- improved language-aware tokenization

### Experimental

- phrase grouping instead of one word at a time
- comprehension checkpoints
- adaptive WPM based on punctuation and syntax
- local-only AI summaries
- semantic pause prediction

These features should remain optional. The core app must stay deterministic and useful without AI.

---

## 29. Product principles

1. Preserve structure instead of flattening text.
2. Keep the focus point visually stable.
3. Prefer deterministic behavior over opaque automation.
4. Make pauses understandable and configurable.
5. Never make the user pay to access their own documents.
6. Store content locally by default.
7. Treat code, tables, and images as structured blocks.
8. Make the ordinary reading view as strong as the RSVP view.
9. Optimize for comprehension, not impressive WPM numbers.
10. Keep the core reading engine independent and thoroughly tested.
