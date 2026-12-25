"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAnswerSync, type AnswerState } from "@/hooks/use-answer-sync";
import {
  CHOICES,
  GRID_CHUNK_SIZE,
  GRID_CHUNK_THRESHOLD,
  TKP_POINTS,
  type Choice,
} from "@/lib/constants";
import type { AttemptWorkspaceData } from "@/lib/queries";
import { calculateScoreSummary, isQuestionReviewed } from "@/lib/scoring";
import { AnswerGrid, MobileGridDrawer } from "./answer-grid";
import { SyncIndicator } from "./sync-indicator";
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconFlag,
  IconGrid,
  IconX,
} from "./ui/icons";

type ReviewFilter = "all" | "unreviewed" | "wrong" | "doubtful";

interface ReviewWorkspaceProps {
  userId: string;
  data: AttemptWorkspaceData;
  initialQuestionParam?: number;
}

function buildInitialMap(answers: AnswerState[]): Map<number, AnswerState> {
  const map = new Map<number, AnswerState>();
  for (const a of answers) {
    map.set(a.questionNumber, a);
  }
  return map;
}

export function ReviewWorkspace({
  userId,
  data,
  initialQuestionParam,
}: ReviewWorkspaceProps) {
  const { attempt, pkg } = data;
  const totalQuestions = pkg.totalQuestions;
  const isTkp = pkg.category === "TKP";

  const startQ = useMemo(() => {
    const candidate = initialQuestionParam ?? attempt.lastReviewed;
    return Math.min(Math.max(1, candidate || 1), totalQuestions);
  }, [attempt.lastReviewed, initialQuestionParam, totalQuestions]);

  const [answersMap, setAnswersMap] = useState<Map<number, AnswerState>>(() =>
    buildInitialMap(data.answers),
  );
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [currentQuestion, setCurrentQuestion] = useState<number>(startQ);
  const [gridChunkIndex, setGridChunkIndex] = useState<number>(() =>
    totalQuestions > GRID_CHUNK_THRESHOLD
      ? Math.floor((startQ - 1) / GRID_CHUNK_SIZE)
      : 0,
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const autoAdvanceRef = useRef<number | null>(null);

  const handleHydrateLocal = useCallback(
    (
      mergedAnswers: Map<number, AnswerState>,
      localMeta: { lastReviewed?: number } | null,
    ) => {
      setAnswersMap(mergedAnswers);
      if (!initialQuestionParam && localMeta?.lastReviewed) {
        const clamped = Math.min(Math.max(1, localMeta.lastReviewed), totalQuestions);
        setCurrentQuestion(clamped);
        if (totalQuestions > GRID_CHUNK_THRESHOLD) {
          setGridChunkIndex(Math.floor((clamped - 1) / GRID_CHUNK_SIZE));
        }
      }
    },
    [initialQuestionParam, totalQuestions],
  );

  const { status, pendingCount, queueAnswer, queueMeta, flush } = useAnswerSync({
    userId,
    attemptId: attempt.id,
    initialAnswers: data.answers,
    onHydrateLocal: handleHydrateLocal,
  });

  useEffect(() => {
    return () => {
      if (autoAdvanceRef.current !== null) {
        window.clearTimeout(autoAdvanceRef.current);
      }
    };
  }, []);

  const allAnswersArray = useMemo(
    () => Array.from(answersMap.values()),
    [answersMap],
  );

  const summary = useMemo(
    () => calculateScoreSummary(pkg.category, totalQuestions, allAnswersArray),
    [allAnswersArray, pkg.category, totalQuestions],
  );

  const filteredNumbers = useMemo(() => {
    const result: number[] = [];
    for (let n = 1; n <= totalQuestions; n++) {
      const ans = answersMap.get(n);
      if (filter === "all") {
        result.push(n);
      } else if (filter === "unreviewed") {
        if (!isQuestionReviewed(pkg.category, ans)) result.push(n);
      } else if (filter === "wrong") {
        if (isTkp) {
          if (ans?.choice && ans.points !== null && ans.points < 5) {
            result.push(n);
          } else if (!ans?.choice) {
            result.push(n);
          }
        } else if (ans?.choice && ans.isCorrect === false) {
          result.push(n);
        }
      } else if (filter === "doubtful") {
        if (ans?.isDoubtful) result.push(n);
      }
    }
    return result;
  }, [answersMap, filter, isTkp, pkg.category, totalQuestions]);

  const filterCounts = useMemo(() => {
    let unreviewed = 0;
    let wrong = 0;
    let doubtful = 0;
    for (let n = 1; n <= totalQuestions; n++) {
      const ans = answersMap.get(n);
      if (!isQuestionReviewed(pkg.category, ans)) unreviewed += 1;
      if (isTkp) {
        if (!ans?.choice || (ans.points !== null && ans.points < 5)) wrong += 1;
      } else if (ans?.choice && ans.isCorrect === false) {
        wrong += 1;
      }
      if (ans?.isDoubtful) doubtful += 1;
    }
    return { all: totalQuestions, unreviewed, wrong, doubtful };
  }, [answersMap, isTkp, pkg.category, totalQuestions]);

  const currentAnswer = answersMap.get(currentQuestion);
  const currentIsEmpty = !currentAnswer?.choice;

  const goToQuestion = useCallback(
    (target: number) => {
      const clamped = Math.min(Math.max(1, target), totalQuestions);
      setCurrentQuestion(clamped);
      const posInFiltered = filteredNumbers.indexOf(clamped);
      if (posInFiltered >= 0 && filteredNumbers.length > GRID_CHUNK_THRESHOLD) {
        setGridChunkIndex(Math.floor(posInFiltered / GRID_CHUNK_SIZE));
      } else if (filter === "all" && totalQuestions > GRID_CHUNK_THRESHOLD) {
        setGridChunkIndex(Math.floor((clamped - 1) / GRID_CHUNK_SIZE));
      }
      queueMeta({ lastReviewed: clamped });
    },
    [filter, filteredNumbers, queueMeta, totalQuestions],
  );

  const advanceNext = useCallback(
    (fromQuestion: number) => {
      const list = filteredNumbers.length > 0 ? filteredNumbers : [];
      const currentIdx = list.indexOf(fromQuestion);
      if (currentIdx >= 0 && currentIdx + 1 < list.length) {
        goToQuestion(list[currentIdx + 1]);
        return;
      }
      if (currentIdx === -1) {
        const nextAfter = list.find((num) => num > fromQuestion);
        if (nextAfter !== undefined) {
          goToQuestion(nextAfter);
        }
        return;
      }
      if (filter === "all" && fromQuestion < totalQuestions) {
        goToQuestion(fromQuestion + 1);
      }
    },
    [filter, filteredNumbers, goToQuestion, totalQuestions],
  );

  const applyAnswerPatch = useCallback(
    (
      patch: Partial<Pick<AnswerState, "isCorrect" | "points" | "correctChoice">>,
      shouldAdvance: boolean,
    ) => {
      if (autoAdvanceRef.current !== null) {
        window.clearTimeout(autoAdvanceRef.current);
        autoAdvanceRef.current = null;
      }
      const existing = answersMap.get(currentQuestion);
      if (!existing?.choice) return;

      const updated: AnswerState = {
        questionNumber: currentQuestion,
        choice: existing.choice,
        isDoubtful: existing.isDoubtful,
        isCorrect: patch.isCorrect !== undefined ? patch.isCorrect : existing.isCorrect,
        points: patch.points !== undefined ? patch.points : existing.points,
        correctChoice:
          patch.correctChoice !== undefined ? patch.correctChoice : existing.correctChoice,
        updatedAt: new Date().toISOString(),
      };

      setAnswersMap((prev) => {
        const next = new Map(prev);
        next.set(currentQuestion, updated);
        return next;
      });
      queueAnswer(updated);

      if (shouldAdvance) {
        const q = currentQuestion;
        autoAdvanceRef.current = window.setTimeout(() => {
          autoAdvanceRef.current = null;
          advanceNext(q);
        }, 150);
      }
    },
    [advanceNext, answersMap, currentQuestion, queueAnswer],
  );

  const handleMarkCorrect = useCallback(
    (isCorrect: boolean) => {
      applyAnswerPatch(
        {
          isCorrect,
          correctChoice: isCorrect ? null : currentAnswer?.correctChoice ?? null,
        },
        true,
      );
    },
    [applyAnswerPatch, currentAnswer?.correctChoice],
  );

  const handleSetTkpPoint = useCallback(
    (point: number) => {
      applyAnswerPatch({ points: point }, true);
    },
    [applyAnswerPatch],
  );

  const handleSetCorrectChoice = useCallback(
    (choice: Choice) => {
      const next = currentAnswer?.correctChoice === choice ? null : choice;
      applyAnswerPatch({ correctChoice: next }, false);
    },
    [applyAnswerPatch, currentAnswer?.correctChoice],
  );

  useEffect(() => {
    if (drawerOpen) return;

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
      if (!currentIsEmpty) {
        if (isTkp && ["1", "2", "3", "4", "5"].includes(key)) {
          event.preventDefault();
          handleSetTkpPoint(Number(key));
          return;
        }
        if (!isTkp && key === "B") {
          event.preventDefault();
          handleMarkCorrect(true);
          return;
        }
        if (!isTkp && key === "S") {
          event.preventDefault();
          handleMarkCorrect(false);
          return;
        }
      }

      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        advanceNext(currentQuestion);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        const idx = filteredNumbers.indexOf(currentQuestion);
        if (idx > 0) {
          goToQuestion(filteredNumbers[idx - 1]);
        } else if (currentQuestion > 1 && filter === "all") {
          goToQuestion(currentQuestion - 1);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    advanceNext,
    currentIsEmpty,
    currentQuestion,
    drawerOpen,
    filter,
    filteredNumbers,
    goToQuestion,
    handleMarkCorrect,
    handleSetTkpPoint,
    isTkp,
  ]);

  const filterTabs: Array<{ key: ReviewFilter; label: string; count: number }> = [
    { key: "all", label: "Semua", count: filterCounts.all },
    { key: "unreviewed", label: "Belum diperiksa", count: filterCounts.unreviewed },
    { key: "wrong", label: isTkp ? "Salah (< 5)" : "Salah", count: filterCounts.wrong },
    { key: "doubtful", label: "Ragu", count: filterCounts.doubtful },
  ];

  const currentIdxInFilter = filteredNumbers.indexOf(currentQuestion);
  const canGoPrev =
    currentIdxInFilter > 0 || (filter === "all" && currentQuestion > 1);
  const canGoNext =
    (currentIdxInFilter >= 0 && currentIdxInFilter + 1 < filteredNumbers.length) ||
    (filter === "all" && currentQuestion < totalQuestions);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-[var(--shadow-card)]">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={`/paket/${pkg.id}`}
            onClick={() => void flush()}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-border bg-surface text-navy transition-colors duration-150 hover:bg-primary-soft"
            aria-label="Jeda review dan kembali ke riwayat"
          >
            <IconArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="rounded-[10px] bg-navy px-2 py-0.5 text-[11px] text-white">
                Review {pkg.category}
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
          <Link
            href={`/hasil/${attempt.id}`}
            onClick={() => void flush()}
            className="hidden min-h-9 items-center rounded-[10px] bg-primary px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-primary-hover lg:inline-flex"
          >
            Lihat hasil
          </Link>
        </div>
      </div>

      {/* Bar skor ringkas */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-navy px-5 py-3.5 text-sm text-white shadow-[var(--shadow-card)] tabular-nums">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            Skor:{" "}
            <strong className="text-base font-extrabold text-white">
              {summary.score} / {summary.maxScore}
            </strong>
          </span>
          {summary.isProvisional ? (
            <span className="rounded-[10px] bg-doubt px-2.5 py-0.5 text-xs font-bold text-foreground">
              skor sementara
            </span>
          ) : (
            <span className="rounded-[10px] bg-correct px-2.5 py-0.5 text-xs font-bold text-white">
              review selesai
            </span>
          )}
        </div>
        <div className="text-xs font-medium text-white/80">
          Belum diperiksa: {summary.unreviewedCount} soal
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter soal review">
        {filterTabs.map((tab) => {
          const active = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setFilter(tab.key);
                setGridChunkIndex(0);
              }}
              className={`min-h-9 rounded-[10px] border px-3 text-xs font-semibold transition-colors duration-150 sm:text-sm ${
                active
                  ? "border-navy bg-navy text-white"
                  : "border-border bg-surface text-muted hover:bg-primary-soft hover:text-navy"
              }`}
            >
              <span>{tab.label}</span>
              <span className="ml-1.5 tabular-nums opacity-85">{tab.count}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-card)]">
          {/* Header nomor soal besar biru muda */}
          <div className="bg-primary-soft px-5 py-5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-4xl font-extrabold tracking-tight text-navy tabular-nums">
                Nomor {currentQuestion}
              </h2>
              {currentAnswer?.isDoubtful ? (
                <span className="inline-flex items-center gap-1 rounded-[10px] border border-[#D9B11C] bg-doubt px-2.5 py-1 text-xs font-bold text-foreground">
                  <IconFlag className="h-3.5 w-3.5" />
                  Ragu
                </span>
              ) : null}
            </div>
            <p className="mt-2.5 text-sm font-medium text-muted">
              Jawaban kamu (terkunci):{" "}
              {currentIsEmpty ? (
                <strong className="font-bold text-navy">Kosong</strong>
              ) : (
                <span className="ml-1.5 inline-flex h-8 w-8 items-center justify-center rounded-[10px] bg-primary text-sm font-extrabold text-white">
                  {currentAnswer.choice}
                </span>
              )}
            </p>
          </div>

          <div className="p-5 sm:p-6">
            {currentIsEmpty ? (
              <div className="rounded-[10px] border border-dashed border-border bg-background p-5 text-center">
                <p className="text-sm font-bold text-navy">
                  Nomor ini kosong dan otomatis bernilai 0.
                </p>
                <p className="mt-1 text-xs text-muted">
                  Lanjutkan ke nomor berikutnya untuk memeriksa jawaban yang terisi.
                </p>
              </div>
            ) : isTkp ? (
              <div className="space-y-3">
                <p className="text-sm font-semibold text-navy">
                  Pilih poin sesuai kunci di buku (1 sampai 5):
                </p>
                <div className="grid grid-cols-5 gap-2">
                  {TKP_POINTS.map((pt) => {
                    const selected = currentAnswer?.points === pt;
                    return (
                      <button
                        key={pt}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handleSetTkpPoint(pt)}
                        className={`flex h-14 flex-col items-center justify-center rounded-[10px] border text-base font-extrabold tabular-nums transition-colors duration-150 active:scale-[0.98] ${
                          selected
                            ? pt === 5
                              ? "border-correct bg-correct text-white"
                              : "border-wrong bg-wrong text-white"
                            : "border-border bg-surface text-navy hover:border-primary hover:bg-primary-soft"
                        }`}
                      >
                        <span>{pt}</span>
                        <span className="text-[10px] font-medium opacity-85">poin</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-muted">Keyboard: tekan 1 sampai 5.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm font-semibold text-navy">
                  Tandai hasil sesuai kunci di buku:
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    aria-pressed={currentAnswer?.isCorrect === true}
                    onClick={() => handleMarkCorrect(true)}
                    className={`flex h-14 items-center justify-center gap-2 rounded-[10px] border text-sm font-bold transition-colors duration-150 active:scale-[0.98] ${
                      currentAnswer?.isCorrect === true
                        ? "border-correct bg-correct text-white"
                        : "border-border bg-surface text-foreground hover:border-correct hover:bg-[#EBF7F0] hover:text-correct"
                    }`}
                  >
                    <IconCheck className="h-5 w-5" />
                    <span>Benar (B)</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={currentAnswer?.isCorrect === false}
                    onClick={() => handleMarkCorrect(false)}
                    className={`flex h-14 items-center justify-center gap-2 rounded-[10px] border text-sm font-bold transition-colors duration-150 active:scale-[0.98] ${
                      currentAnswer?.isCorrect === false
                        ? "border-wrong bg-wrong text-white"
                        : "border-border bg-surface text-foreground hover:border-wrong hover:bg-wrong-tint hover:text-wrong"
                    }`}
                  >
                    <IconX className="h-5 w-5" />
                    <span>Salah (S)</span>
                  </button>
                </div>

                {currentAnswer?.isCorrect === false ? (
                  <div className="rounded-[10px] border border-border bg-background p-4">
                    <p className="text-xs font-semibold text-navy">
                      Huruf jawaban yang benar (opsional):
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {CHOICES.map((ch) => {
                        const chosen = currentAnswer.correctChoice === ch;
                        return (
                          <button
                            key={ch}
                            type="button"
                            aria-pressed={chosen}
                            onClick={() => handleSetCorrectChoice(ch)}
                            className={`h-11 min-w-11 rounded-[10px] border px-3 text-sm font-bold transition-colors duration-150 ${
                              chosen
                                ? "border-primary bg-primary text-white"
                                : "border-border bg-surface text-navy hover:border-primary hover:bg-primary-soft"
                            }`}
                          >
                            {ch}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-4">
              <button
                type="button"
                disabled={!canGoPrev}
                onClick={() => {
                  if (currentIdxInFilter > 0) {
                    goToQuestion(filteredNumbers[currentIdxInFilter - 1]);
                  } else if (filter === "all" && currentQuestion > 1) {
                    goToQuestion(currentQuestion - 1);
                  }
                }}
                className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-primary-soft hover:text-navy disabled:opacity-40"
              >
                <IconArrowLeft className="h-4 w-4" />
                <span>Sebelumnya</span>
              </button>

              <span className="hidden text-xs font-medium text-muted sm:inline">
                {isTkp
                  ? "1-5 poin, Panah pindah"
                  : "B benar, S salah, Panah pindah"}
              </span>

              <button
                type="button"
                disabled={!canGoNext}
                onClick={() => advanceNext(currentQuestion)}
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
            <h2 className="mb-3 text-sm font-bold text-navy">
              Daftar nomor ({filteredNumbers.length})
            </h2>
            <AnswerGrid
              totalQuestions={totalQuestions}
              currentQuestion={currentQuestion}
              answersMap={answersMap}
              activeChunkIndex={gridChunkIndex}
              onChunkChange={setGridChunkIndex}
              onSelectQuestion={goToQuestion}
              mode="review"
              category={pkg.category}
              visibleNumbers={filteredNumbers}
            />
          </div>
        </aside>
      </div>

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
          <Link
            href={`/hasil/${attempt.id}`}
            onClick={() => void flush()}
            className="inline-flex min-h-12 items-center justify-center rounded-[10px] bg-primary px-5 text-sm font-bold text-white transition-colors duration-150 hover:bg-primary-hover active:scale-[0.98]"
          >
            Hasil
          </Link>
        </div>
      </div>

      <MobileGridDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={`Daftar nomor (${filteredNumbers.length})`}
        totalQuestions={totalQuestions}
        currentQuestion={currentQuestion}
        answersMap={answersMap}
        activeChunkIndex={gridChunkIndex}
        onChunkChange={setGridChunkIndex}
        onSelectQuestion={goToQuestion}
        mode="review"
        category={pkg.category}
        visibleNumbers={filteredNumbers}
      />
    </div>
  );
}
