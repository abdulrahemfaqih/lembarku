import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheckCircle,
  IconFlag,
} from "@/components/ui/icons";
import type { Category } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { getAttemptWorkspaceForUser } from "@/lib/queries";
import { calculateScoreSummary } from "@/lib/scoring";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Hasil Latihan",
};

const CATEGORY_BADGE_ON_NAVY: Record<Category, string> = {
  TWK: "bg-white text-navy",
  TIU: "bg-primary text-white",
  TKP: "bg-primary-soft text-navy",
};

export default async function HasilPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const session = await requireSession();
  const { attemptId } = await params;
  const data = await getAttemptWorkspaceForUser(session.userId, attemptId);

  if (!data) {
    notFound();
  }

  const { pkg, attempt, answers } = data;
  const isTkp = pkg.category === "TKP";
  const summary = calculateScoreSummary(pkg.category, pkg.totalQuestions, answers);

  const total = Math.max(1, summary.totalQuestions);
  const correctPct = Math.round((summary.correctCount / total) * 100);
  const wrongPct = Math.round((summary.wrongCount / total) * 100);
  const emptyPct = Math.round((summary.emptyCount / total) * 100);
  const unreviewedPct = Math.round((summary.unreviewedCount / total) * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/paket/${pkg.id}`}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] text-sm font-semibold text-muted transition-colors duration-150 hover:text-navy"
        >
          <IconArrowLeft className="h-4 w-4" />
          <span>Kembali ke riwayat paket</span>
        </Link>

        <Link
          href={`/review/${attempt.id}`}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] bg-primary px-4 text-sm font-semibold text-white shadow-[var(--shadow-control)] transition-colors duration-150 hover:bg-primary-hover active:translate-y-px"
        >
          <span>{summary.isProvisional ? "Lanjutkan review" : "Ubah review"}</span>
          <IconArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Panel biru tua dengan skor besar */}
      <section className="rounded-2xl bg-navy p-6 text-white shadow-[var(--shadow-card)] sm:p-8">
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
          {summary.isProvisional ? (
            <span className="inline-flex items-center gap-1 rounded-[10px] bg-doubt px-2.5 py-1 text-foreground">
              <IconFlag className="h-3.5 w-3.5" />
              skor sementara
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-[10px] bg-correct px-2.5 py-1 text-white">
              <IconCheckCircle className="h-3.5 w-3.5" />
              review selesai
            </span>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
              {pkg.topic}
            </h1>
            <p className="mt-1 text-xs text-white/75 tabular-nums">
              Dikerjakan: {formatDateTime(attempt.startedAt)}
              {attempt.finishedAt
                ? ` | Selesai: ${formatDateTime(attempt.finishedAt)}`
                : ""}
            </p>
          </div>

          <div className="sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/75">
              Total skor
            </p>
            <div className="mt-1 flex items-baseline gap-2 sm:justify-end">
              <span className="text-5xl font-extrabold tracking-tight text-white tabular-nums sm:text-6xl">
                {summary.score}
              </span>
              <span className="text-xl font-semibold text-white/70 tabular-nums">
                / {summary.maxScore}
              </span>
            </div>
          </div>
        </div>

        {summary.isProvisional ? (
          <p className="mt-5 rounded-[10px] bg-white/10 px-4 py-2.5 text-sm text-white/90">
            Masih ada{" "}
            <strong className="font-bold text-doubt tabular-nums">
              {summary.unreviewedCount}
            </strong>{" "}
            soal terisi yang belum diperiksa. Skor akan diperbarui saat review selesai.
          </p>
        ) : null}
      </section>

      {/* Bar proporsi benar, salah, kosong, belum diperiksa */}
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-navy">Proporsi jawaban</h2>
          <span className="text-xs font-semibold text-muted tabular-nums">
            Total {summary.totalQuestions} soal
          </span>
        </div>

        <div
          className="mt-4 flex h-5 w-full overflow-hidden rounded-[10px] bg-background"
          role="img"
          aria-label={`Benar ${summary.correctCount}, salah ${summary.wrongCount}, kosong ${summary.emptyCount}, belum diperiksa ${summary.unreviewedCount}`}
        >
          {summary.correctCount > 0 ? (
            <div
              className="h-full bg-correct transition-all duration-150"
              style={{ width: `${(summary.correctCount / total) * 100}%` }}
              title={`${isTkp ? "Poin 5" : "Benar"}: ${summary.correctCount}`}
            />
          ) : null}
          {summary.wrongCount > 0 ? (
            <div
              className="h-full bg-wrong transition-all duration-150"
              style={{ width: `${(summary.wrongCount / total) * 100}%` }}
              title={`${isTkp ? "Poin 1 sampai 4" : "Salah"}: ${summary.wrongCount}`}
            />
          ) : null}
          {summary.emptyCount > 0 ? (
            <div
              className="h-full bg-[#C7D4EC] transition-all duration-150"
              style={{ width: `${(summary.emptyCount / total) * 100}%` }}
              title={`Kosong: ${summary.emptyCount}`}
            />
          ) : null}
          {summary.unreviewedCount > 0 ? (
            <div
              className="h-full bg-doubt transition-all duration-150"
              style={{ width: `${(summary.unreviewedCount / total) * 100}%` }}
              title={`Belum diperiksa: ${summary.unreviewedCount}`}
            />
          ) : null}
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="space-y-1">
            <dt className="flex items-center gap-2 text-xs font-semibold text-muted">
              <span
                className="h-3 w-3 shrink-0 rounded-[4px] bg-correct"
                aria-hidden="true"
              />
              <span>{isTkp ? "Poin 5" : "Benar"}</span>
            </dt>
            <dd className="text-xl font-extrabold text-correct tabular-nums">
              {summary.correctCount}
              <span className="ml-1.5 text-xs font-semibold text-muted">
                ({correctPct}%)
              </span>
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="flex items-center gap-2 text-xs font-semibold text-muted">
              <span
                className="h-3 w-3 shrink-0 rounded-[4px] bg-wrong"
                aria-hidden="true"
              />
              <span>{isTkp ? "Poin 1-4" : "Salah"}</span>
            </dt>
            <dd className="text-xl font-extrabold text-wrong tabular-nums">
              {summary.wrongCount}
              <span className="ml-1.5 text-xs font-semibold text-muted">
                ({wrongPct}%)
              </span>
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="flex items-center gap-2 text-xs font-semibold text-muted">
              <span
                className="h-3 w-3 shrink-0 rounded-[4px] bg-[#C7D4EC]"
                aria-hidden="true"
              />
              <span>Kosong (0)</span>
            </dt>
            <dd className="text-xl font-extrabold text-navy tabular-nums">
              {summary.emptyCount}
              <span className="ml-1.5 text-xs font-semibold text-muted">
                ({emptyPct}%)
              </span>
            </dd>
          </div>

          <div className="space-y-1">
            <dt className="flex items-center gap-2 text-xs font-semibold text-muted">
              <span
                className="h-3 w-3 shrink-0 rounded-[4px] bg-doubt"
                aria-hidden="true"
              />
              <span>Belum diperiksa</span>
            </dt>
            <dd className="text-xl font-extrabold text-foreground tabular-nums">
              {summary.unreviewedCount}
              <span className="ml-1.5 text-xs font-semibold text-muted">
                ({unreviewedPct}%)
              </span>
            </dd>
          </div>
        </dl>
      </section>

      {/* Daftar nomor salah atau poin di bawah 5 */}
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
        <h2 className="text-base font-bold text-navy">
          {isTkp ? "Daftar nomor dengan poin di bawah 5" : "Daftar nomor salah"}
        </h2>

        {isTkp ? (
          summary.belowFiveItems.length === 0 ? (
            <p className="mt-3 text-sm text-muted">
              {summary.isProvisional
                ? "Belum ada nomor dengan poin di bawah 5 dari soal yang sudah diperiksa."
                : "Semua nomor mendapatkan poin 5."}
            </p>
          ) : (
            <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {summary.belowFiveItems.map((item) => (
                <li key={item.questionNumber}>
                  <Link
                    href={`/review/${attempt.id}?q=${item.questionNumber}`}
                    className="flex items-center justify-between rounded-[10px] border border-border bg-background px-3.5 py-3 text-sm transition-colors duration-150 hover:border-primary hover:bg-primary-soft"
                  >
                    <span className="font-bold text-navy tabular-nums">
                      Nomor {item.questionNumber}
                    </span>
                    <span className="flex items-center gap-2 text-xs tabular-nums">
                      <span className="font-medium text-muted">
                        Jawab: {item.choice ?? "Kosong"}
                      </span>
                      <span className="rounded-[10px] bg-wrong px-2 py-0.5 font-bold text-white">
                        {item.points ?? 0}p
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )
        ) : summary.wrongNumbers.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            {summary.isProvisional
              ? "Belum ada nomor yang ditandai salah dari soal yang sudah diperiksa."
              : "Tidak ada nomor yang salah."}
          </p>
        ) : (
          <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {summary.wrongNumbers.map((item) => (
              <li key={item.questionNumber}>
                <Link
                  href={`/review/${attempt.id}?q=${item.questionNumber}`}
                  className="flex items-center justify-between rounded-[10px] border border-border bg-background px-3.5 py-3 text-sm transition-colors duration-150 hover:border-wrong hover:bg-wrong-tint"
                >
                  <span className="font-bold text-navy tabular-nums">
                    Nomor {item.questionNumber}
                  </span>
                  <span className="flex items-center gap-2 text-xs tabular-nums">
                    <span className="rounded-[10px] bg-wrong px-2 py-0.5 font-bold text-white">
                      Saya: {item.choice ?? "-"}
                    </span>
                    {item.correctChoice ? (
                      <span className="rounded-[10px] bg-correct px-2 py-0.5 font-bold text-white">
                        Benar: {item.correctChoice}
                      </span>
                    ) : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
