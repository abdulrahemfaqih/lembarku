import type { Metadata } from "next";
import Link from "next/link";
import { OfflineRetryButton } from "@/components/offline-status";
import { IconCloudOff, LogoMark } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Sedang Offline",
  robots: {
    index: false,
    follow: false,
  },
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <section className="w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-card)]">
        <div className="bg-navy px-8 py-7 text-center">
          <div className="mx-auto flex justify-center">
            <LogoMark className="h-12 w-12" />
          </div>
          <p className="mt-3 text-lg font-extrabold tracking-tight text-white">
            Lembar
          </p>
        </div>

        <div className="p-7 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
            <IconCloudOff className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-navy">
            Koneksi internet terputus
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Halaman ini belum tersimpan di perangkat. Jawaban yang sudah kamu pilih tetap aman di IndexedDB dan akan disinkronkan saat online.
          </p>

          <div className="mt-6 flex flex-col gap-2">
            <OfflineRetryButton />
            <Link
              href="/paket"
              className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-primary-soft"
            >
              Coba buka beranda
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
