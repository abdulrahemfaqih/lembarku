import type { Metadata } from "next";
import Link from "next/link";
import type { Category } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { getAllAttemptsForUser } from "@/lib/queries";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Riwayat",
};

const CATEGORY_BADGE_CLASS: Record<Category, string> = {
  TWK: "bg-navy text-white",
  TIU: "bg-primary text-white",
  TKP: "bg-primary-soft text-navy border border-[#B9CEFA]",
};

export default async function RiwayatPage() {
  const session = await requireSession();
  const attempts = await getAllAttemptsForUser(session.userId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy sm:text-[28px]">
          Riwayat Percobaan
        </h1>
        <p className="mt-1 text-sm text-muted">
          Daftar percobaan terbaru dari seluruh paket latihanmu.
        </p>
      </div>

      {attempts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center shadow-[var(--shadow-card)]">
          <p className="text-sm font-bold text-navy">
            Belum ada riwayat pengerjaan.
          </p>
          <p className="mt-1 text-sm text-muted">
            Mulai latihan dari salah satu paket di halaman Beranda.
          </p>
          <Link
            href="/paket"
            className="mt-5 inline-flex min-h-11 items-center rounded-[10px] bg-primary px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-primary-hover"
          >
            Buka beranda
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {attempts.map((item) => {
            const maxScore = item.totalQuestions * 5;
            const isOngoing = !item.finishedAt;
            const isProvisional = !isOngoing && item.unreviewedCount > 0;
            const progressPct = Math.round(
              (item.filledCount / Math.max(1, item.totalQuestions)) * 100,
            );

            return (
              <li
                key={item.id}
                className="rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)] transition-colors duration-150 hover:border-[#B9CEFA] sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                      <span
                        className={`rounded-[10px] px-2.5 py-0.5 ${CATEGORY_BADGE_CLASS[item.category]}`}
                      >
                        {item.category}
                      </span>
                      <span className="text-muted tabular-nums">Paket {item.number}</span>
                      {isOngoing ? (
                        <span className="rounded-[10px] bg-primary-soft px-2.5 py-0.5 text-primary">
                          Berlangsung
                        </span>
                      ) : isProvisional ? (
                        <span className="rounded-[10px] bg-doubt px-2.5 py-0.5 text-foreground">
                          skor sementara
                        </span>
                      ) : (
                        <span className="rounded-[10px] bg-[#EBF7F0] px-2.5 py-0.5 text-correct">
                          Selesai
                        </span>
                      )}
                    </div>

                    <div>
                      <Link
                        href={`/paket/${item.packageId}`}
                        className="text-base font-bold text-navy hover:text-primary hover:underline"
                      >
                        {item.topic}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted tabular-nums">
                        {formatDateTime(item.startedAt)}
                        {!isOngoing ? (
                          <span className="ml-2 font-bold text-navy">
                            Skor {item.score ?? 0}/{maxScore}
                          </span>
                        ) : null}
                      </p>
                    </div>

                    <div className="flex max-w-xs items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-primary-soft">
                        <div
                          className={`h-full rounded-full transition-all duration-150 ${
                            !isOngoing && !isProvisional ? "bg-correct" : "bg-primary"
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-muted tabular-nums">
                        {item.filledCount}/{item.totalQuestions}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isOngoing ? (
                      <Link
                        href={`/kerjakan/${item.id}`}
                        className="inline-flex min-h-10 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-primary-hover"
                      >
                        Lanjutkan
                      </Link>
                    ) : (
                      <>
                        {isProvisional ? (
                          <Link
                            href={`/review/${item.id}`}
                            className="inline-flex min-h-10 items-center rounded-[10px] border border-border bg-surface px-3.5 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-primary-soft"
                          >
                            Review
                          </Link>
                        ) : null}
                        <Link
                          href={`/hasil/${item.id}`}
                          className="inline-flex min-h-10 items-center rounded-[10px] bg-primary px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-primary-hover"
                        >
                          Lihat hasil
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
