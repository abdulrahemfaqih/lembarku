"use client";

import { useState, useSyncExternalStore } from "react";
import { IconCloudOff, IconRefresh } from "@/components/ui/icons";

export function OfflineRetryButton() {
  const [checking, setChecking] = useState(false);

  function handleRetry() {
    setChecking(true);
    window.location.reload();
  }

  return (
    <button
      type="button"
      onClick={handleRetry}
      disabled={checking}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-primary px-5 text-sm font-bold text-white shadow-[var(--shadow-control)] transition-colors duration-150 hover:bg-primary-hover disabled:opacity-60"
    >
      <IconRefresh className="h-4 w-4" />
      <span>{checking ? "Memeriksa..." : "Coba lagi"}</span>
    </button>
  );
}

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return window.navigator.onLine;
}

function getServerSnapshot() {
  return true;
}

export function OfflineNoticeBanner() {
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getServerSnapshot,
  );

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-4 flex items-center gap-2.5 rounded-[10px] border border-[#D9B11C] bg-doubt px-4 py-2.5 text-xs font-semibold text-foreground sm:text-sm"
    >
      <IconCloudOff className="h-4 w-4 shrink-0" />
      <span>
        Sedang offline. Perubahan jawaban tetap tersimpan di perangkat dan akan disinkronkan saat koneksi kembali.
      </span>
    </div>
  );
}
