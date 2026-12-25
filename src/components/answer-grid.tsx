"use client";

import { memo, useMemo } from "react";
import { GRID_CHUNK_SIZE, GRID_CHUNK_THRESHOLD } from "@/lib/constants";
import type { AnswerState } from "@/hooks/use-answer-sync";
import { IconFlag, IconX } from "./ui/icons";

interface AnswerGridProps {
  totalQuestions: number;
  currentQuestion: number;
  answersMap: Map<number, AnswerState>;
  activeChunkIndex: number;
  onChunkChange: (index: number) => void;
  onSelectQuestion: (questionNumber: number) => void;
  mode?: "practice" | "review";
  category?: "TWK" | "TIU" | "TKP";
  visibleNumbers?: number[];
}

interface GridCellProps {
  number: number;
  isCurrent: boolean;
  answer: AnswerState | undefined;
  mode: "practice" | "review";
  category: "TWK" | "TIU" | "TKP";
  onSelect: (num: number) => void;
}

const GridCell = memo(function GridCell({
  number,
  isCurrent,
  answer,
  mode,
  category,
  onSelect,
}: GridCellProps) {
  const hasChoice = Boolean(answer?.choice);
  const isDoubtful = Boolean(answer?.isDoubtful);

  let statusClass =
    "bg-background text-navy hover:bg-primary-soft";
  let statusText = "kosong";
  let badgeContent: React.ReactNode = null;

  if (mode === "review") {
    if (!hasChoice) {
      statusClass = "bg-background text-muted hover:bg-primary-soft";
      statusText = "kosong, otomatis 0";
      badgeContent = <span className="text-[10px] font-semibold leading-none text-muted">0</span>;
    } else if (category === "TKP") {
      if (answer?.points !== null && answer?.points !== undefined) {
        statusClass =
          answer.points === 5
            ? "bg-[#EBF7F0] text-correct"
            : "bg-wrong-tint text-wrong";
        statusText = `jawaban ${answer.choice}, poin ${answer.points}`;
        badgeContent = (
          <span className="text-[10px] font-bold leading-none tabular-nums">
            {answer.points}p
          </span>
        );
      } else {
        statusClass = "bg-primary-soft text-navy hover:bg-[#D6E3FF]";
        statusText = `jawaban ${answer?.choice}, belum diperiksa`;
        badgeContent = (
          <span className="text-[10px] font-semibold leading-none text-muted">
            {answer?.choice}
          </span>
        );
      }
    } else if (answer?.isCorrect === true) {
      statusClass = "bg-[#EBF7F0] text-correct";
      statusText = `jawaban ${answer.choice}, benar`;
      badgeContent = <span className="text-[10px] font-bold leading-none">B</span>;
    } else if (answer?.isCorrect === false) {
      statusClass = "bg-wrong-tint text-wrong";
      statusText = `jawaban ${answer.choice}, salah`;
      badgeContent = <span className="text-[10px] font-bold leading-none">S</span>;
    } else {
      statusClass = "bg-primary-soft text-navy hover:bg-[#D6E3FF]";
      statusText = `jawaban ${answer?.choice}, belum diperiksa`;
      badgeContent = (
        <span className="text-[10px] font-semibold leading-none text-muted">
          {answer?.choice}
        </span>
      );
    }
  } else if (isDoubtful) {
    statusClass = "bg-doubt text-foreground hover:brightness-95";
    statusText = hasChoice ? `terisi ${answer?.choice}, ragu` : "kosong, ragu";
    badgeContent = (
      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold leading-none text-foreground">
        <IconFlag className="h-2.5 w-2.5 shrink-0" />
        {answer?.choice ? <span>{answer.choice}</span> : null}
      </span>
    );
  } else if (hasChoice) {
    statusClass = "bg-primary text-white hover:bg-primary-hover";
    statusText = `terisi ${answer?.choice}`;
    badgeContent = (
      <span className="text-[10px] font-bold leading-none text-white/95">
        {answer?.choice}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(number)}
      aria-label={`Nomor ${number}, ${statusText}`}
      aria-current={isCurrent ? "true" : undefined}
      className={`relative flex h-12 flex-col items-center justify-center gap-0.5 rounded-[10px] text-xs transition-colors duration-150 active:scale-[0.97] ${statusClass} ${
        isCurrent ? "ring-2 ring-navy ring-offset-2 ring-offset-surface" : ""
      }`}
    >
      <span className="font-bold leading-none tabular-nums">{number}</span>
      {badgeContent}
    </button>
  );
});

export function AnswerGrid({
  totalQuestions,
  currentQuestion,
  answersMap,
  activeChunkIndex,
  onChunkChange,
  onSelectQuestion,
  mode = "practice",
  category = "TWK",
  visibleNumbers,
}: AnswerGridProps) {
  const numbersToShow = useMemo(() => {
    if (visibleNumbers) return visibleNumbers;
    const list: number[] = [];
    for (let i = 1; i <= totalQuestions; i++) list.push(i);
    return list;
  }, [totalQuestions, visibleNumbers]);

  const useChunks = numbersToShow.length > GRID_CHUNK_THRESHOLD;
  const chunkCount = useChunks
    ? Math.ceil(numbersToShow.length / GRID_CHUNK_SIZE)
    : 1;
  const safeChunkIndex = Math.min(Math.max(0, activeChunkIndex), chunkCount - 1);

  const displayedNumbers = useMemo(() => {
    if (!useChunks) return numbersToShow;
    const start = safeChunkIndex * GRID_CHUNK_SIZE;
    return numbersToShow.slice(start, start + GRID_CHUNK_SIZE);
  }, [numbersToShow, safeChunkIndex, useChunks]);

  const summary = useMemo(() => {
    let filled = 0;
    let doubtful = 0;
    for (let i = 1; i <= totalQuestions; i++) {
      const a = answersMap.get(i);
      if (a?.choice) filled += 1;
      if (a?.isDoubtful) doubtful += 1;
    }
    return { filled, doubtful, empty: totalQuestions - filled };
  }, [answersMap, totalQuestions]);

  return (
    <div className="space-y-4">
      {mode === "practice" ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium text-muted tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-primary text-[9px] font-bold text-white">
              A
            </span>
            Terisi {summary.filled}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-doubt text-foreground">
              <IconFlag className="h-2.5 w-2.5" />
            </span>
            Ragu {summary.doubtful}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 rounded bg-background" />
            Kosong {summary.empty}
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium text-muted tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#EBF7F0] text-[9px] font-bold text-correct">
              {category === "TKP" ? "5" : "B"}
            </span>
            {category === "TKP" ? "Poin 5" : "Benar"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-wrong-tint text-[9px] font-bold text-wrong">
              {category === "TKP" ? "<" : "S"}
            </span>
            {category === "TKP" ? "Poin < 5" : "Salah"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-primary-soft text-[9px] font-bold text-navy">
              A
            </span>
            Belum
          </span>
        </div>
      )}

      {useChunks ? (
        <div
          className="flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="Rentang nomor per 25"
        >
          {Array.from({ length: chunkCount }, (_, idx) => {
            const sliceStart = idx * GRID_CHUNK_SIZE;
            const firstNum = numbersToShow[sliceStart];
            const lastNum =
              numbersToShow[
                Math.min(sliceStart + GRID_CHUNK_SIZE - 1, numbersToShow.length - 1)
              ];
            const active = idx === safeChunkIndex;
            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChunkChange(idx)}
                className={`min-h-8 rounded-[10px] px-2.5 text-xs font-semibold tabular-nums transition-colors duration-150 ${
                  active
                    ? "bg-navy text-white"
                    : "bg-background text-muted hover:bg-primary-soft hover:text-navy"
                }`}
              >
                {firstNum}-{lastNum}
              </button>
            );
          })}
        </div>
      ) : null}

      {displayedNumbers.length === 0 ? (
        <p className="rounded-[12px] bg-background px-4 py-6 text-center text-xs text-muted">
          Tidak ada nomor pada filter ini.
        </p>
      ) : (
        <div className="grid grid-cols-5 gap-2">
          {displayedNumbers.map((num) => (
            <GridCell
              key={num}
              number={num}
              isCurrent={num === currentQuestion}
              answer={answersMap.get(num)}
              mode={mode}
              category={category}
              onSelect={onSelectQuestion}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface MobileGridDrawerProps extends AnswerGridProps {
  open: boolean;
  onClose: () => void;
  title?: string;
}

export function MobileGridDrawer({
  open,
  onClose,
  title = "Daftar nomor soal",
  ...gridProps
}: MobileGridDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-navy/45 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[82vh] w-full overflow-y-auto rounded-t-2xl bg-surface p-4 pb-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-navy">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary-soft text-navy transition-colors duration-150 hover:bg-[#D6E3FF]"
            aria-label="Tutup panel nomor"
          >
            <IconX className="h-4 w-4" />
          </button>
        </div>
        <AnswerGrid
          {...gridProps}
          onSelectQuestion={(num) => {
            gridProps.onSelectQuestion(num);
            onClose();
          }}
        />
      </div>
    </div>
  );
}
