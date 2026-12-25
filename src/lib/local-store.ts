import type { Choice } from "./constants";

export interface LocalAnswerRecord {
  userId: string;
  attemptId: string;
  questionNumber: number;
  choice: Choice | null;
  isDoubtful: boolean;
  isCorrect: boolean | null;
  points: number | null;
  correctChoice: Choice | null;
  updatedAt: string;
  dirty: 0 | 1;
}

export interface LocalAttemptMetaRecord {
  userId: string;
  attemptId: string;
  lastQuestion?: number;
  lastReviewed?: number;
  finishedAt?: string | null;
  updatedAt: string;
  dirty: 0 | 1;
}

const DB_NAME = "lembar-local-v1";
const DB_VERSION = 1;
const STORE_ANSWERS = "answers";
const STORE_META = "attemptMeta";

let dbPromise: Promise<IDBDatabase> | null = null;

function isIndexedDbAvailable(): boolean {
  return typeof window !== "undefined" && typeof window.indexedDB !== "undefined";
}

function openDb(): Promise<IDBDatabase> {
  if (!isIndexedDbAvailable()) {
    return Promise.reject(new Error("IndexedDB tidak tersedia di peramban ini."));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_ANSWERS)) {
        const answersStore = database.createObjectStore(STORE_ANSWERS, {
          keyPath: ["userId", "attemptId", "questionNumber"],
        });
        answersStore.createIndex("by_attempt", ["userId", "attemptId"], {
          unique: false,
        });
        answersStore.createIndex("by_user", "userId", { unique: false });
      }
      if (!database.objectStoreNames.contains(STORE_META)) {
        const metaStore = database.createObjectStore(STORE_META, {
          keyPath: ["userId", "attemptId"],
        });
        metaStore.createIndex("by_user", "userId", { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error("Gagal membuka IndexedDB."));
    };
  });

  return dbPromise;
}

export async function putLocalAnswer(record: LocalAnswerRecord): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ANSWERS, "readwrite");
    tx.objectStore(STORE_ANSWERS).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getLocalAnswersForAttempt(
  userId: string,
  attemptId: string,
): Promise<LocalAnswerRecord[]> {
  if (!isIndexedDbAvailable()) return [];
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ANSWERS, "readonly");
    const index = tx.objectStore(STORE_ANSWERS).index("by_attempt");
    const request = index.getAll(IDBKeyRange.only([userId, attemptId]));
    request.onsuccess = () => resolve((request.result as LocalAnswerRecord[]) ?? []);
    request.onerror = () => reject(request.error);
  });
}

export async function markLocalAnswersSynced(
  userId: string,
  attemptId: string,
  syncedItems: ReadonlyArray<{ questionNumber: number; updatedAt: string }>,
): Promise<void> {
  if (!isIndexedDbAvailable() || syncedItems.length === 0) return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ANSWERS, "readwrite");
    const store = tx.objectStore(STORE_ANSWERS);

    for (const item of syncedItems) {
      const key = [userId, attemptId, item.questionNumber];
      const getReq = store.get(key);
      getReq.onsuccess = () => {
        const existing = getReq.result as LocalAnswerRecord | undefined;
        // Hanya tandai bersih bila belum ada perubahan lebih baru saat request berlangsung.
        if (existing && existing.updatedAt === item.updatedAt) {
          store.put({ ...existing, dirty: 0 });
        }
      };
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function putLocalAttemptMeta(record: LocalAttemptMetaRecord): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, "readwrite");
    tx.objectStore(STORE_META).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getLocalAttemptMeta(
  userId: string,
  attemptId: string,
): Promise<LocalAttemptMetaRecord | null> {
  if (!isIndexedDbAvailable()) return null;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, "readonly");
    const request = tx.objectStore(STORE_META).get([userId, attemptId]);
    request.onsuccess = () =>
      resolve((request.result as LocalAttemptMetaRecord | undefined) ?? null);
    request.onerror = () => reject(request.error);
  });
}

export async function markLocalMetaSynced(
  userId: string,
  attemptId: string,
  syncedUpdatedAt: string,
): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, "readwrite");
    const store = tx.objectStore(STORE_META);
    const getReq = store.get([userId, attemptId]);
    getReq.onsuccess = () => {
      const existing = getReq.result as LocalAttemptMetaRecord | undefined;
      if (existing && existing.updatedAt === syncedUpdatedAt) {
        store.put({ ...existing, dirty: 0 });
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearUserLocalData(userId: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_ANSWERS, STORE_META], "readwrite");

    for (const storeName of [STORE_ANSWERS, STORE_META]) {
      const index = tx.objectStore(storeName).index("by_user");
      const cursorReq = index.openCursor(IDBKeyRange.only(userId));
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
