import { normalizeReaderSettings } from "../reader/timing/timing";

export interface StoredDocument {
  id: string;
  title: string;
  markdown: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReaderProgress {
  documentId: string;
  readerIndex: number;
  updatedAt: string;
}

export interface Preferences {
  id: "preferences";
  activeDocumentId?: string;
  reader?: import("../reader/domain/types").ReaderSettings;
  appearance?: "system" | "dark" | "light";
  updatedAt: string;
}

export interface BackupEnvelope {
  format: "fixpunkt-backup";
  version: 1;
  exportedAt: string;
  documents: StoredDocument[];
  progress: ReaderProgress[];
  preferences: Preferences;
}

const DATABASE_NAME = "fixpunkt";
const DATABASE_VERSION = 1;
const DOCUMENTS = "documents";
const PROGRESS = "progress";
const PREFERENCES = "preferences";

function request<T>(value: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    value.onsuccess = () => resolve(value.result);
    value.onerror = () => reject(value.error);
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    open.onupgradeneeded = () => {
      const database = open.result;
      if (!database.objectStoreNames.contains(DOCUMENTS)) database.createObjectStore(DOCUMENTS, { keyPath: "id" });
      if (!database.objectStoreNames.contains(PROGRESS)) database.createObjectStore(PROGRESS, { keyPath: "documentId" });
      if (!database.objectStoreNames.contains(PREFERENCES)) database.createObjectStore(PREFERENCES, { keyPath: "id" });
    };
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
}

export async function listDocuments(): Promise<StoredDocument[]> {
  const database = await openDatabase();
  const transaction = database.transaction(DOCUMENTS, "readonly");
  const documents = await request(transaction.objectStore(DOCUMENTS).getAll());
  await transactionDone(transaction);
  database.close();
  return documents;
}

export async function saveDocument(document: StoredDocument): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(DOCUMENTS, "readwrite");
  transaction.objectStore(DOCUMENTS).put(document);
  await transactionDone(transaction);
  database.close();
}

export async function getProgress(documentId: string): Promise<ReaderProgress | undefined> {
  const database = await openDatabase();
  const transaction = database.transaction(PROGRESS, "readonly");
  const progress = await request(transaction.objectStore(PROGRESS).get(documentId));
  await transactionDone(transaction);
  database.close();
  return progress;
}

export async function saveProgress(progress: ReaderProgress): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(PROGRESS, "readwrite");
  transaction.objectStore(PROGRESS).put(progress);
  await transactionDone(transaction);
  database.close();
}

export async function getPreferences(): Promise<Preferences | undefined> {
  const database = await openDatabase();
  const transaction = database.transaction(PREFERENCES, "readonly");
  const preferences = await request(transaction.objectStore(PREFERENCES).get("preferences"));
  await transactionDone(transaction);
  database.close();
  return preferences;
}

export async function savePreferences(preferences: Preferences): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(PREFERENCES, "readwrite");
  transaction.objectStore(PREFERENCES).put(preferences);
  await transactionDone(transaction);
  database.close();
}

export async function createBackup(): Promise<BackupEnvelope> {
  const [documents, preferences] = await Promise.all([listDocuments(), getPreferences()]);
  const progress = await Promise.all(documents.map((document) => getProgress(document.id))).then((items) => items.filter((item): item is ReaderProgress => item !== undefined));
  return { format: "fixpunkt-backup", version: 1, exportedAt: new Date().toISOString(), documents, progress, preferences: preferences ?? { id: "preferences", updatedAt: new Date().toISOString() } };
}

export async function restoreBackup(backup: BackupEnvelope): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction([DOCUMENTS, PROGRESS, PREFERENCES], "readwrite");
  transaction.objectStore(DOCUMENTS).clear();
  transaction.objectStore(PROGRESS).clear();
  transaction.objectStore(PREFERENCES).clear();
  for (const document of backup.documents) transaction.objectStore(DOCUMENTS).put(document);
  for (const progress of backup.progress) transaction.objectStore(PROGRESS).put(progress);
  transaction.objectStore(PREFERENCES).put(backup.preferences);
  await transactionDone(transaction);
  database.close();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isDocument(value: unknown): value is StoredDocument {
  return isRecord(value) && ["id", "title", "markdown", "createdAt", "updatedAt"].every((key) => typeof value[key] === "string");
}

function isProgress(value: unknown): value is ReaderProgress {
  return isRecord(value) && typeof value.documentId === "string" && typeof value.readerIndex === "number" && Number.isInteger(value.readerIndex) && value.readerIndex >= 0 && typeof value.updatedAt === "string";
}

function isPreferences(value: unknown): value is Preferences {
  return isRecord(value) && value.id === "preferences" && (value.activeDocumentId === undefined || typeof value.activeDocumentId === "string") && typeof value.updatedAt === "string";
}

export function parseBackup(value: unknown): BackupEnvelope | undefined {
  if (!isRecord(value) || value.format !== "fixpunkt-backup" || value.version !== 1 || typeof value.exportedAt !== "string" || !Array.isArray(value.documents) || !Array.isArray(value.progress) || !isPreferences(value.preferences)) return undefined;
  if (!value.documents.every(isDocument) || !value.progress.every(isProgress)) return undefined;
  const documentIds = new Set(value.documents.map((document) => document.id));
  if (documentIds.size !== value.documents.length || value.progress.some((item) => !documentIds.has(item.documentId))) return undefined;
  if (value.preferences.activeDocumentId && !documentIds.has(value.preferences.activeDocumentId)) return undefined;
  // Settings are normalized on read so old backups remain usable field by field.
  return { ...value, preferences: { ...value.preferences, reader: normalizeReaderSettings(value.preferences.reader), appearance: value.preferences.appearance === "dark" || value.preferences.appearance === "light" ? value.preferences.appearance : "system" } } as BackupEnvelope;
}

export function downloadText(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
