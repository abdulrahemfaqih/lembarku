"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { finishAttemptAction } from "@/actions/attempts";
import { useAnswerSync, type AnswerState } from "@/hooks/use-answer-sync";
import {
  CHOICES,
  GRID_CHUNK_SIZE,
  GRID_CHUNK_THRESHOLD,
  type Choice,
} from "@/lib/constants";
import type { AttemptWorkspaceData } from "@/lib/queries";
import { AnswerGrid, MobileGridDrawer } from "./answer-grid";
import { SyncIndicator } from "./sync-indicator";
import { ConfirmDialog } from "./ui/confirm-dialog";
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconFlag,
  IconGrid,
} from "./ui/icons";

interface PracticeWorkspaceProps {
  userId: string;
  data: AttemptWorkspaceData;
}

function buildInitialMap(answers: AnswerState[]): Map<number, AnswerState> {
  const map = new Map<number, AnswerState>();
  for (const a of answers) {
    map.set(a.questionNumber, a);
  }
  return map;
}

export function PracticeWorkspace({ userId, data }: PracticeWorkspaceProps) {
  const router = useRouter();
  const { attempt, pkg } = data;
  const totalQuestions = pkg.totalQuestions;

  const [answersMap, setAnswersMap] = useState<Map<number, AnswerState>>(() =>
    buildInitialMap(data.answers),
  );
  const [currentQuestion, setCurrentQuestion] = useState<number>(() =>
    Math.min(Math.max(1, attempt.lastQuestion), totalQuestions),
  );
  const [gridChunkIndex, setGridChunkIndex] = useState<number>(() =>
    totalQuestions > GRID_CHUNK_THRESHOLD
      ? Math.floor(
          (Math.min(Math.max(1, attempt.lastQuestion), totalQuestions) - 1) /
            GRID_CHUNK_SIZE,
        )
      : 0,
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);
  const autoAdvanceTimerRef = useRef<number | null>(null);

  const handleHydrateLocal = useCallback(
    (
      mergedAnswers: Map<number, AnswerState>,
      localMeta: { lastQuestion?: number } | null,
    ) => {
      setAnswersMap(mergedAnswers);
      if (localMeta?.lastQuestion) {
        const clamped = Math.min(Math.max(1, localMeta.lastQuestion), totalQuestions);
        setCurrentQuestion(clamped);
        if (totalQuestions > GRID_CHUNK_THRESHOLD) {
          setGridChunkIndex(Math.floor((clamped - 1) / GRID_CHUNK_SIZE));
        }
      }
    },
    [totalQuestions],
  );

  const { status, pendingCount, queueAnswer, queueMeta, flush } = useAnswerSync({
    userId,
    attemptId: attempt.id,
    initialAnswers: data.answers,
    onHydrateLocal: handleHydrateLocal,
  });

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

  const currentAnswer = answersMap.get(currentQuestion);

  const filledCount = useMemo(() => {
    let count = 0;
    for (let i = 1; i <= totalQuestions; i++) {
      if (answersMap.get(i)?.choice) count += 1;
    }
    return count;
  }, [answersMap, totalQuestions]);

  const goToQuestion = useCallback(
    (target: number) => {
      const clamped = Math.min(Math.max(1, target), totalQuestions);
      setCurrentQuestion(clamped);
      if (totalQuestions > GRID_CHUNK_THRESHOLD) {
        setGridChunkIndex(Math.floor((clamped - 1) / GRID_CHUNK_SIZE));
      }
      queueMeta({ lastQuestion: clamped });
    },
    [queueMeta, totalQuestions],
  );

  const handleSelectChoice = useCallback(
    (choice: Choice) => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }

      const now = new Date().toISOString();
      const existing = answersMap.get(currentQuestion);
      const nextChoice: Choice | null = existing?.choice === choice ? null : choice;

      const updated: AnswerState = {
        questionNumber: currentQuestion,
        choice: nextChoice,
        isDoubtful: existing?.isDoubtful ?? false,
        isCorrect: existing?.isCorrect ?? null,
        points: existing?.points ?? null,
        correctChoice: existing?.correctChoice ?? null,
        updatedAt: now,
      };

      setAnswersMap((prev) => {
        const next = new Map(prev);
        next.set(currentQuestion, updated);
        return next;
      });
      queueAnswer(updated);

      if (nextChoice !== null && currentQuestion < totalQuestions) {
        const nextNum = currentQuestion + 1;
        autoAdvanceTimerRef.current = window.setTimeout(() => {
          autoAdvanceTimerRef.current = null;
          goToQuestion(nextNum);
        }, 150);
      }
    },
    [answersMap, currentQuestion, goToQuestion, queueAnswer, totalQuestions],
  );

  const handleToggleDoubtful = useCallback(() => {
    const now = new Date().toISOString();
    const existing = answersMap.get(currentQuestion);
    const updated: AnswerState = {
      questionNumber: currentQuestion,
      choice: existing?.choice ?? null,
      isDoubtful: !(existing?.isDoubtful ?? false),
      isCorrect: existing?.isCorrect ?? null,
      points: existing?.points ?? null,
      correctChoice: existing?.correctChoice ?? null,
      updatedAt: now,
    };

    setAnswersMap((prev) => {
      const next = new Map(prev);
      next.set(currentQuestion, updated);
      return next;
    });
    queueAnswer(updated);
  }, [answersMap, currentQuestion, queueAnswer]);

  useEffect(() => {
    if (finishOpen || drawerOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const key = event.key.toUpperCase();
      if (CHOICES.includes(key as Choice)) {
        event.preventDefault();
        handleSelectChoice(key as Choice);
        return;
      }
      if (key === "R") {
        event.preventDefault();
        handleToggleDoubtful();
        return;
      }
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        if (currentQuestion < totalQuestions) goToQuestion(currentQuestion + 1);
        return;
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        if (currentQuestion > 1) goToQuestion(currentQuestion - 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    currentQuestion,
    drawerOpen,
    finishOpen,
    goToQuestion,
    handleSelectChoice,
    handleToggleDoubtful,
    totalQuestions,
  ]);

  async function handleConfirmFinish() {
    setFinishing(true);
    setFinishError(null);
    const finishedAt = new Date().toISOString();
    queueMeta({ finishedAt, lastQuestion: currentQuestion });

    try {
      await flush();
      const result = await finishAttemptAction(attempt.id);
      if (!result.ok) {
        setFinishError(result.error ?? "Gagal menyelesaikan percobaan.");
        setFinishing(false);
        return;
      }
      router.push(`/review/${attempt.id}`);
    } catch {
      setFinishError("Koneksi terganggu. Coba lagi untuk menyelesaikan.");
      setFinishing(false);
    }
  }

  const progressPercent = Math.round((filledCount / Math.max(1, totalQuestions)) * 100);

  return (
    <div className="space-y-4">
      {/* Bar info paket & status simpan */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-[var(--shadow-card)]">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={`/paket/${pkg.id}`}
            onClick={() => {
              void flush();
            }}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-border bg-surface text-navy transition-colors duration-150 hover:bg-primary-soft"
            aria-label="Kembali ke riwayat paket"
            title="Simpan dan keluar"
          >
            <IconArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="rounded-[10px] bg-navy px-2 py-0.5 text-[11px] text-white">
                {pkg.category}
              </span>
              <span className="text-muted tabular-nums">Paket {pkg.number}</span>
            </div>
            <h1 className="mt-0.5 truncate text-sm font-bold text-navy sm:text-base">
              {pkg.topic}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <SyncIndicator
            status={status}
            pendingCount={pendingCount}
            onRetry={() => void flush()}
          />
          <button
            type="button"
            onClick={() => setFinishOpen(true)}
            className="hidden min-h-9 items-center gap-1.5 rounded-[10px] bg-primary px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-primary-hover active:translate-y-px lg:inline-flex"
          >
            <IconCheck className="h-3.5 w-3.5" />
            <span>Selesai</span>
          </button>
        </div>
      </div>

      {finishError ? (
        <div
          role="alert"
          className="rounded-2xl border border-wrong bg-wrong-tint px-4 py-3 text-sm font-medium text-wrong"
        >
          {finishError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-card)]">
          {/* Area nomor soal besar berlatar biru muda */}
          <div className="bg-primary-soft px-5 py-5 sm:px-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted tabular-nums">
                  Terisi {filledCount} dari {totalQuestions} soal ({progressPercent}%)
                </p>
                <h2 className="mt-1 text-4xl font-extrabold tracking-tight text-navy tabular-nums sm:text-5xl">
                  Nomor {currentQuestion}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleToggleDoubtful}
                aria-pressed={Boolean(currentAnswer?.isDoubtful)}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[10px] border px-4 text-sm font-bold transition-colors duration-150 active:scale-[0.98] ${
                  currentAnswer?.isDoubtful
                    ? "border-[#D9B11C] bg-doubt text-foreground"
                    : "border-[#B9CEFA] bg-surface text-navy hover:border-primary hover:bg-white"
                }`}
              >
                <IconFlag className="h-4 w-4" />
                <span>Ragu</span>
              </button>
            </div>

            <div
              className="mt-4 h-2 w-full overflow-hidden rounded-full bg-surface"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progres pengerjaan"
            >
              <div
                className="h-full rounded-full bg-primary transition-all duration-150"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Pilihan A sampai E: tinggi 56px */}
          <div className="p-5 sm:p-6">
            <div
              className="space-y-3"
              role="radiogroup"
              aria-label={`Pilihan jawaban nomor ${currentQuestion}`}
            >
              {CHOICES.map((choice) => {
                const selected = currentAnswer?.choice === choice;
                return (
                  <button
                    key={choice}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleSelectChoice(choice)}
                    className={`flex h-14 w-full items-center justify-between rounded-[10px] border px-4 text-left transition-all duration-150 active:scale-[0.99] ${
                      selected
                        ? "border-primary bg-primary text-white shadow-[var(--shadow-control)] hover:bg-primary-hover"
                        : "border-border bg-surface text-foreground hover:border-primary hover:bg-primary-soft"
                    }`}
                  >
                    <span className="flex items-center gap-3.5">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-[10px] border text-sm font-extrabold ${
                          selected
                            ? "border-white/30 bg-white/15 text-white"
                            : "border-border bg-background text-navy"
                        }`}
                      >
                        {choice}
                      </span>
                      <span className="text-sm font-semibold">
                        {selected
                          ? `Dipilih (${choice}) - ketuk lagi untuk batal`
                          : `Pilih jawaban ${choice}`}
                      </span>
                    </span>
                    {selected ? <IconCheck className="h-5 w-5 shrink-0" /> : null}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => goToQuestion(currentQuestion - 1)}
                disabled={currentQuestion <= 1}
                className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-primary-soft hover:text-navy disabled:opacity-40"
              >
                <IconArrowLeft className="h-4 w-4" />
                <span>Sebelumnya</span>
              </button>

              <span className="hidden text-xs font-medium text-muted sm:inline">
                A-E jawab, Panah pindah, R ragu
              </span>

              <button
                type="button"
                onClick={() => goToQuestion(currentQuestion + 1)}
                disabled={currentQuestion >= totalQuestions}
                className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-primary-soft hover:text-navy disabled:opacity-40"
              >
                <span>Berikutnya</span>
                <IconArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        <aside className="hidden lg:block">
          <div className="sticky top-6 rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
            <h2 className="mb-3 text-sm font-bold text-navy">Daftar nomor soal</h2>
            <AnswerGrid
              totalQuestions={totalQuestions}
              currentQuestion={currentQuestion}
              answersMap={answersMap}
              activeChunkIndex={gridChunkIndex}
              onChunkChange={setGridChunkIndex}
              onSelectQuestion={goToQuestion}
              mode="practice"
              category={pkg.category}
            />
          </div>
        </aside>
      </div>

      {/* Bar bawah khusus HP */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface px-4 py-3 lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[10px] border border-border bg-primary-soft px-3 text-sm font-bold text-navy tabular-nums transition-colors duration-150 active:scale-[0.98]"
          >
            <IconGrid className="h-4 w-4 text-primary" />
            <span>
              Nomor {currentQuestion}/{totalQuestions}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setFinishOpen(true)}
            className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-[10px] bg-primary px-5 text-sm font-bold text-white transition-colors duration-150 hover:bg-primary-hover active:scale-[0.98]"
          >
            <IconCheck className="h-4 w-4" />
            <span>Selesai</span>
          </button>
        </div>
      </div>

      <MobileGridDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        totalQuestions={totalQuestions}
        currentQuestion={currentQuestion}
        answersMap={answersMap}
        activeChunkIndex={gridChunkIndex}
        onChunkChange={setGridChunkIndex}
        onSelectQuestion={goToQuestion}
        mode="practice"
        category={pkg.category}
      />

      <ConfirmDialog
        open={finishOpen}
        title="Selesaikan pengerjaan?"
        description={`Kamu sudah mengisi ${filledCount} dari ${totalQuestions} soal. Setelah selesai, jawaban dikunci dan kamu bisa mulai memeriksa hasil bersama buku.`}
        confirmLabel="Selesai & Review"
        loading={finishing}
        onConfirm={handleConfirmFinish}
        onCancel={() => {
          if (!finishing) setFinishOpen(false);
        }}
      />
    </div>
  );
}
