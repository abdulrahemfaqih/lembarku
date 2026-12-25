"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteAttemptAction, startAttemptAction } from "@/actions/attempts";
import type { Category } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { PackageDetailData } from "@/lib/queries";
import { ConfirmDialog } from "./ui/confirm-dialog";
import { IconArrowLeft, IconPlus, IconTrash } from "./ui/icons";

const CATEGORY_BADGE_ON_NAVY: Record<Category, string> = {
  TWK: "bg-white text-navy",
  TIU: "bg-primary text-white",
  TKP: "bg-primary-soft text-navy",
};

interface PackageDetailClientProps {
  data: PackageDetailData;
}

export function PackageDetailClient({ data }: PackageDetailClientProps) {
  const router = useRouter();
  const { pkg, attempts } = data;
  const maxScore = pkg.totalQuestions * 5;
  const hasOngoingAttempt = attempts.some((a) => !a.finishedAt);

  const [starting, setStarting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deletingAttemptId, setDeletingAttemptId] = useState<string | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  async function handleStartNewAttempt() {
    setStarting(true);
    setErrorMessage(null);
    try {
      const result = await startAttemptAction(pkg.id);
      if (!result.ok || !result.data) {
        setErrorMessage(result.error ?? "Gagal memulai percobaan baru.");
        return;
      }
      router.push(`/kerjakan/${result.data.attemptId}`);
    } catch {
      setErrorMessage("Tidak dapat memulai percobaan baru saat ini.");
    } finally {
      setStarting(false);
    }
  }

  async function handleDeleteAttempt() {
    if (!deletingAttemptId) return;
    setDeletingLoading(true);
    setErrorMessage(null);
    try {
      const result = await deleteAttemptAction(deletingAttemptId);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Gagal menghapus riwayat percobaan.");
        return;
      }
      setDeletingAttemptId(null);
      router.refresh();
    } catch {
      setErrorMessage("Gagal menghapus percobaan karena gangguan jaringan.");
    } finally {
      setDeletingLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link
        href="/paket"
        className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] text-sm font-semibold text-muted transition-colors duration-150 hover:text-navy"
      >
        <IconArrowLeft className="h-4 w-4" />
        <span>Kembali ke beranda</span>
      </Link>

      <section className="rounded-2xl bg-navy p-6 text-white">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span
                className={`inline-flex items-center rounded-[10px] px-2.5 py-1 ${CATEGORY_BADGE_ON_NAVY[pkg.category]}`}
              >
                {pkg.category}
              </span>
              <span className="rounded-[10px] bg-white/10 px-2.5 py-1 text-white tabular-nums">
                Paket {pkg.number}
              </span>
              <span className="rounded-[10px] bg-white/10 px-2.5 py-1 text-white tabular-nums">
                {pkg.totalQuestions} soal
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white">
              {pkg.topic}
            </h1>
            <p className="mt-1 text-sm text-white/80">
              Percobaan baru selalu dimulai bersih tanpa menampilkan jawaban atau hasil sebelumnya.
            </p>
          </div>

          {/* Jika ada percobaan belum selesai, "Kerjakan ulang" menjadi sekunder agar "Lanjutkan" satu-satunya tombol utama */}
          <button
            type="button"
            onClick={handleStartNewAttempt}
            disabled={starting}
            className={`inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-[12px] px-5 text-sm font-bold transition-colors duration-150 active:translate-y-px disabled:opacity-60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy ${
              hasOngoingAttempt
                ? "bg-white/15 text-white hover:bg-white/25"
                : "bg-primary text-white hover:bg-primary-hover"
            }`}
          >
            <IconPlus className="h-4 w-4" />
            <span>
              {starting
                ? "Menyiapkan..."
                : attempts.length > 0
                  ? "Kerjakan ulang"
                  : "Mulai percobaan"}
            </span>
          </button>
        </div>
      </section>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl bg-[#FDECEB] px-4 py-3 text-sm font-medium text-wrong"
        >
          {errorMessage}
        </div>
      ) : null}

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-bold text-navy">Riwayat percobaan</h2>
          <span className="text-xs font-semibold text-muted tabular-nums">
            {attempts.length} percobaan
          </span>
        </div>

        {attempts.length === 0 ? (
          <div className="rounded-2xl bg-surface px-6 py-10 text-center">
            <p className="text-sm text-muted">
              Paket ini belum pernah dikerjakan. Mulai percobaan pertama untuk menyimpan jawaban.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {attempts.map((attempt, idx) => {
              const attemptOrder = attempts.length - idx;
              const isOngoing = !attempt.finishedAt;
              const progressPct = Math.round(
                (attempt.filledCount / Math.max(1, pkg.totalQuestions)) * 100,
              );

              return (
                <li
                  key={attempt.id}
                  className="rounded-2xl bg-surface p-4 sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-navy tabular-nums">
                          Percobaan {attemptOrder}
                        </span>
                        {isOngoing ? (
                          <span className="rounded-[10px] bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary">
                            Sedang dikerjakan
                          </span>
                        ) : attempt.isProvisional ? (
                          <span className="rounded-[10px] bg-doubt px-2.5 py-0.5 text-xs font-bold text-foreground">
                            skor sementara
                          </span>
                        ) : (
                          <span className="rounded-[10px] bg-[#EBF7F0] px-2.5 py-0.5 text-xs font-bold text-correct">
                            Review selesai
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted tabular-nums">
                        <span>Mulai: {formatDateTime(attempt.startedAt)}</span>
                        {attempt.finishedAt ? (
                          <span>Selesai: {formatDateTime(attempt.finishedAt)}</span>
                        ) : null}
                        {!isOngoing ? (
                          <span className="font-bold text-navy">
                            Skor: {attempt.score ?? 0}/{maxScore}
                          </span>
                        ) : (
                          <span>Nomor terakhir: {attempt.lastQuestion}</span>
                        )}
                        {!isOngoing && attempt.unreviewedCount > 0 ? (
                          <span>Belum diperiksa: {attempt.unreviewedCount}</span>
                        ) : null}
                      </div>

                      <div className="flex max-w-xs items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-primary-soft">
                          <div
                            className={`h-full rounded-full transition-all duration-150 ${
                              !isOngoing && !attempt.isProvisional
                                ? "bg-correct"
                                : "bg-primary"
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <span className="text-xs font-semibold text-muted tabular-nums">
                          {attempt.filledCount}/{pkg.totalQuestions}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isOngoing ? (
                        <Link
                          href={`/kerjakan/${attempt.id}`}
                          className="inline-flex min-h-10 items-center rounded-[12px] bg-primary px-5 text-sm font-bold text-white transition-colors duration-150 hover:bg-primary-hover"
                        >
                          Lanjutkan
                        </Link>
                      ) : (
                        <>
                          <Link
                            href={`/review/${attempt.id}`}
                            className="inline-flex min-h-10 items-center rounded-[12px] bg-primary-soft px-3.5 text-sm font-semibold text-navy transition-colors duration-150 hover:bg-[#D6E3FF]"
                          >
                            {attempt.isProvisional ? "Lanjut review" : "Ubah review"}
                          </Link>
                          <Link
                            href={`/hasil/${attempt.id}`}
                            className={`inline-flex min-h-10 items-center rounded-[12px] px-4 text-sm font-semibold transition-colors duration-150 ${
                              hasOngoingAttempt
                                ? "bg-background text-navy hover:bg-primary-soft"
                                : "bg-primary text-white hover:bg-primary-hover"
                            }`}
                          >
                            Hasil
                          </Link>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeletingAttemptId(attempt.id)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-background text-muted transition-colors duration-150 hover:bg-[#FDECEB] hover:text-wrong"
                        aria-label={`Hapus percobaan ${attemptOrder}`}
                        title="Hapus percobaan"
                      >
                        <IconTrash className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deletingAttemptId)}
        title="Hapus riwayat percobaan?"
        description="Semua jawaban dan hasil review pada percobaan ini akan dihapus permanen."
        confirmLabel="Hapus percobaan"
        destructive
        loading={deletingLoading}
        onConfirm={handleDeleteAttempt}
        onCancel={() => {
          if (!deletingLoading) setDeletingAttemptId(null);
        }}
      />
    </div>
  );
}
