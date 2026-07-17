import { describe, expect, it } from "vitest";
import { parseBackup } from "./repository";

const backup = {
  format: "fixpunkt-backup",
  version: 1,
  exportedAt: "2026-01-01T00:00:00.000Z",
  documents: [{ id: "document", title: "Title", markdown: "# Hello", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }],
  progress: [{ documentId: "document", readerIndex: 2, updatedAt: "2026-01-01T00:00:00.000Z" }],
  preferences: { id: "preferences", activeDocumentId: "document", updatedAt: "2026-01-01T00:00:00.000Z" },
} as const;

describe("parseBackup", () => {
  it("accepts a valid, self-contained backup and supplies safe settings defaults", () => expect(parseBackup(backup)).toMatchObject({ ...backup, preferences: { reader: { wpm: 200 }, appearance: "system" } }));
  it("rejects progress for a missing document", () => expect(parseBackup({ ...backup, progress: [{ ...backup.progress[0], documentId: "missing" }] })).toBeUndefined());
  it("normalizes invalid imported settings field by field", () => expect(parseBackup({ ...backup, preferences: { ...backup.preferences, reader: { wpm: 0, fontScale: 1.5 } } })).toMatchObject({ preferences: { reader: { wpm: 200, fontScale: 1.5 } } }));
});
