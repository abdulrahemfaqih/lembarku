"use client";

import type { SyncStatus } from "@/hooks/use-answer-sync";
import { IconCheckCircle, IconCloudOff, IconRefresh } from "./ui/icons";

interface SyncIndicatorProps {
  status: SyncStatus;
  pendingCount?: number;
  onRetry?: () => void;
}

export function SyncIndicator({ status, pendingCount = 0, onRetry }: SyncIndicatorProps) {
  if (status === "saving") {
    return (
      <span
        className="inline-flex min-h-8 items-center gap-1.5 rounded-[10px] border border-border bg-primary-soft px-2.5 text-xs font-semibold text-navy"
        role="status"
        aria-live="polite"
      >
        <IconRefresh className="h-3.5 w-3.5 shrink-0 text-primary" />
        <span>Menyimpan</span>
      </span>
    );
  }

  if (status === "unsynced") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-8 items-center gap-1.5 rounded-[10px] border border-wrong bg-[#FDECEB] px-2.5 text-xs font-semibold text-wrong transition-colors duration-150 hover:bg-[#FADBD9]"
        title="Ketuk untuk mencoba sinkronisasi ulang"
      >
        <IconCloudOff className="h-3.5 w-3.5 shrink-0" />
        <span>
          Belum tersinkron
          {pendingCount > 0 ? (
            <span className="ml-1 tabular-nums">({pendingCount})</span>
          ) : null}
        </span>
      </button>
    );
  }

  return (
    <span
      className="inline-flex min-h-8 items-center gap-1.5 rounded-[10px] border border-[#BBDFC8] bg-[#EBF7F0] px-2.5 text-xs font-semibold text-correct"
      role="status"
      aria-live="polite"
    >
      <IconCheckCircle className="h-3.5 w-3.5 shrink-0" />
      <span>Tersimpan</span>
    </span>
  );
}
