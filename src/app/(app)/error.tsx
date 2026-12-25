"use client";

import Link from "next/link";
import { IconAlertCircle } from "@/components/ui/icons";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-border bg-surface p-6 text-center shadow-[var(--shadow-card)]">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[10px] bg-wrong-tint text-wrong">
        <IconAlertCircle className="h-5 w-5" />
      </div>
      <h1 className="mt-4 text-base font-bold text-navy">Halaman gagal dimuat</h1>
      <p className="mt-2 text-sm text-muted">
        Terjadi kendala saat mengambil data. Coba muat ulang beberapa saat lagi.
      </p>
      <div className="mt-5 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="min-h-10 rounded-[10px] bg-primary px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-primary-hover"
        >
          Coba lagi
        </button>
        <Link
          href="/paket"
          className="inline-flex min-h-10 items-center rounded-[10px] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-primary-soft"
        >
          Ke beranda
        </Link>
      </div>
    </div>
  );
}
