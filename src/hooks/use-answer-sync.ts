"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SYNC_DEBOUNCE_MS } from "@/lib/constants";
import type { Choice } from "@/lib/constants";
import {
  getLocalAnswersForAttempt,
  getLocalAttemptMeta,
  markLocalAnswersSynced,
  markLocalMetaSynced,
  putLocalAnswer,
  putLocalAttemptMeta,
  type LocalAnswerRecord,
  type LocalAttemptMetaRecord,
} from "@/lib/local-store";

export type SyncStatus = "saved" | "saving" | "unsynced";

export interface AnswerState {
  questionNumber: number;
  choice: Choice | null;
  isDoubtful: boolean;
  isCorrect: boolean | null;
  points: number | null;
  correctChoice: Choice | null;
  updatedAt: string;
}

export interface MetaUpdate {
  lastQuestion?: number;
  lastReviewed?: number;
  finishedAt?: string | null;
}

interface UseAnswerSyncOptions {
  userId: string;
  attemptId: string;
  initialAnswers: AnswerState[];
  onHydrateLocal?: (mergedAnswers: Map<number, AnswerState>, localMeta: LocalAttemptMetaRecord | null) => void;
}

export function useAnswerSync({
  userId,
  attemptId,
  initialAnswers,
  onHydrateLocal,
}: UseAnswerSyncOptions) {
  const [status, setStatus] = useState<SyncStatus>("saved");
  const [pendingCount, setPendingCount] = useState(0);

  const dirtyAnswersRef = useRef<Map<number, LocalAnswerRecord>>(new Map());
  const dirtyMetaRef = useRef<LocalAttemptMetaRecord | null>(null);
  const timerRef = useRef<number | null>(null);
  const retryTimerRef = useRef<number | null>(null);
  const retryAttemptRef = useRef(0);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);
  const onHydrateRef = useRef(onHydrateLocal);
  useEffect(() => {
    onHydrateRef.current = onHydrateLocal;
  }, [onHydrateLocal]);

  const updatePendingCount = useCallback(() => {
    if (!mountedRef.current) return;
    const count = dirtyAnswersRef.current.size + (dirtyMetaRef.current ? 1 : 0);
    setPendingCount(count);
  }, []);

  const clearTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const buildPayload = useCallback(() => {
    const answers = Array.from(dirtyAnswersRef.current.values()).map((a) => ({
      questionNumber: a.questionNumber,
      choice: a.choice,
      isDoubtful: a.isDoubtful,
      isCorrect: a.isCorrect,
      points: a.points,
      correctChoice: a.correctChoice,
      updatedAt: a.updatedAt,
    }));
    const metaRec = dirtyMetaRef.current;
    const meta = metaRec
      ? {
          ...(metaRec.lastQuestion !== undefined ? { lastQuestion: metaRec.lastQuestion } : {}),
          ...(metaRec.lastReviewed !== undefined ? { lastReviewed: metaRec.lastReviewed } : {}),
          ...(metaRec.finishedAt !== undefined ? { finishedAt: metaRec.finishedAt } : {}),
        }
      : undefined;
    return { answers, meta, metaSnapshot: metaRec ? metaRec.updatedAt : null };
  }, []);

  const flushRef = useRef<() => Promise<boolean>>(async () => true);

  const scheduleRetry = useCallback(() => {
    if (retryTimerRef.current !== null) return;
    const delay = Math.min(30000, 3000 * 2 ** retryAttemptRef.current);
    retryAttemptRef.current = Math.min(retryAttemptRef.current + 1, 5);
    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null;
      void flushRef.current();
    }, delay);
  }, []);

  const flush = useCallback(async (): Promise<boolean> => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (dirtyAnswersRef.current.size === 0 && !dirtyMetaRef.current) {
      if (mountedRef.current) {
        setStatus("saved");
        setPendingCount(0);
      }
      return true;
    }

    if (inFlightRef.current) {
      return false;
    }

    const { answers, meta, metaSnapshot } = buildPayload();
    inFlightRef.current = true;
    if (mountedRef.current) {
      setStatus("saving");
    }

    try {
      const response = await fetch(`/api/attempts/${encodeURIComponent(attemptId)}/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, meta }),
        keepalive: answers.length <= 50,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      // Hapus hanya item yang belum berubah lagi selama request berlangsung.
      const syncedMeta: Array<{ questionNumber: number; updatedAt: string }> = [];
      for (const item of answers) {
        syncedMeta.push({ questionNumber: item.questionNumber, updatedAt: item.updatedAt });
        const current = dirtyAnswersRef.current.get(item.questionNumber);
        if (current && current.updatedAt === item.updatedAt) {
          dirtyAnswersRef.current.delete(item.questionNumber);
        }
      }

      if (metaSnapshot && dirtyMetaRef.current?.updatedAt === metaSnapshot) {
        dirtyMetaRef.current = null;
      }

      await markLocalAnswersSynced(userId, attemptId, syncedMeta).catch(() => undefined);
      if (metaSnapshot) {
        await markLocalMetaSynced(userId, attemptId, metaSnapshot).catch(() => undefined);
      }

      retryAttemptRef.current = 0;
      const hasMoreDirty = dirtyAnswersRef.current.size > 0 || dirtyMetaRef.current !== null;
      if (mountedRef.current) {
        setStatus(hasMoreDirty ? "saving" : "saved");
        updatePendingCount();
      }

      if (hasMoreDirty) {
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          void flushRef.current();
        }, 400);
      }

      return !hasMoreDirty;
    } catch {
      if (mountedRef.current) {
        setStatus("unsynced");
        updatePendingCount();
      }
      scheduleRetry();
      return false;
    } finally {
      inFlightRef.current = false;
    }
  }, [attemptId, buildPayload, scheduleRetry, updatePendingCount, userId]);

  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  const scheduleFlush = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      void flushRef.current();
    }, SYNC_DEBOUNCE_MS);
  }, []);

  const queueAnswer = useCallback(
    (answer: AnswerState) => {
      const record: LocalAnswerRecord = {
        userId,
        attemptId,
        ...answer,
        dirty: 1,
      };
      dirtyAnswersRef.current.set(answer.questionNumber, record);
      if (mountedRef.current) {
        setStatus("saving");
        updatePendingCount();
      }
      void putLocalAnswer(record).catch(() => undefined);
      scheduleFlush();
    },
    [attemptId, scheduleFlush, updatePendingCount, userId],
  );

  const queueMeta = useCallback(
    (update: MetaUpdate) => {
      const now = new Date().toISOString();
      const merged: LocalAttemptMetaRecord = {
        userId,
        attemptId,
        ...dirtyMetaRef.current,
        ...update,
        updatedAt: now,
        dirty: 1,
      };
      dirtyMetaRef.current = merged;
      if (mountedRef.current) {
        setStatus("saving");
        updatePendingCount();
      }
      void putLocalAttemptMeta(merged).catch(() => undefined);
      scheduleFlush();
    },
    [attemptId, scheduleFlush, updatePendingCount, userId],
  );

  const flushWithBeacon = useCallback(() => {
    if (dirtyAnswersRef.current.size === 0 && !dirtyMetaRef.current) return;
    const { answers, meta } = buildPayload();
    const url = `/api/attempts/${encodeURIComponent(attemptId)}/sync`;
    const body = JSON.stringify({ answers, meta });

    try {
      if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        const blob = new Blob([body], { type: "application/json" });
        const sent = navigator.sendBeacon(url, blob);
        if (sent) return;
      }
      void fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      });
    } catch {
      // Data tetap aman di IndexedDB dan akan dikirim ulang saat halaman dibuka lagi.
    }
  }, [attemptId, buildPayload]);

  // Pulihkan data lokal yang belum terkirim saat komponen dimuat.
  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;

    async function hydrate() {
      try {
        const [localAnswers, localMeta] = await Promise.all([
          getLocalAnswersForAttempt(userId, attemptId),
          getLocalAttemptMeta(userId, attemptId),
        ]);
        if (cancelled) return;

        const merged = new Map<number, AnswerState>();
        for (const item of initialAnswers) {
          merged.set(item.questionNumber, item);
        }

        let foundDirty = false;
        for (const rec of localAnswers) {
          const existing = merged.get(rec.questionNumber);
          const localTime = Date.parse(rec.updatedAt);
          const serverTime = existing ? Date.parse(existing.updatedAt) : -1;

          if (rec.dirty === 1 || localTime > serverTime) {
            merged.set(rec.questionNumber, {
              questionNumber: rec.questionNumber,
              choice: rec.choice,
              isDoubtful: rec.isDoubtful,
              isCorrect: rec.isCorrect,
              points: rec.points,
              correctChoice: rec.correctChoice,
              updatedAt: rec.updatedAt,
            });
            if (rec.dirty === 1) {
              dirtyAnswersRef.current.set(rec.questionNumber, rec);
              foundDirty = true;
            }
          }
        }

        if (localMeta?.dirty === 1) {
          dirtyMetaRef.current = localMeta;
          foundDirty = true;
        }

        onHydrateRef.current?.(merged, localMeta);

        if (foundDirty) {
          setStatus("unsynced");
          updatePendingCount();
          void flushRef.current();
        }
      } catch {
        // Jika IndexedDB diblokir (mode privat ketat), tetap jalan dengan state memori + server.
      }
    }

    void hydrate();

    const handleOnline = () => {
      if (dirtyAnswersRef.current.size > 0 || dirtyMetaRef.current) {
        retryAttemptRef.current = 0;
        void flushRef.current();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushWithBeacon();
      }
    };

    const handlePageHide = () => {
      flushWithBeacon();
    };

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirtyAnswersRef.current.size > 0 || dirtyMetaRef.current) {
        flushWithBeacon();
        event.preventDefault();
        event.returnValue = "";
      }
    };

    window.addEventListener("online", handleOnline);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      cancelled = true;
      mountedRef.current = false;
      clearTimers();
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [attemptId, clearTimers, flushWithBeacon, initialAnswers, updatePendingCount, userId]);

  return {
    status,
    pendingCount,
    queueAnswer,
    queueMeta,
    flush,
    flushWithBeacon,
  };
}
