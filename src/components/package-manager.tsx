"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { startAttemptAction } from "@/actions/attempts";
import {
  createPackageAction,
  deletePackageAction,
  updatePackageAction,
} from "@/actions/packages";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  MAX_QUESTIONS,
  MIN_QUESTIONS,
  type Category,
} from "@/lib/constants";
import { formatDate } from "@/lib/format";
import type { HomeDashboardData, PackageListItem } from "@/lib/queries";
import { ConfirmDialog } from "./ui/confirm-dialog";
import {
  IconArrowRight,
  IconEdit,
  IconPlus,
  IconTrash,
} from "./ui/icons";

interface PackageFormState {
  category: Category;
  topic: string;
  number: string;
  totalQuestions: string;
}

const DEFAULT_FORM: PackageFormState = {
  category: "TWK",
  topic: "",
  number: "1",
  totalQuestions: "30",
};

const CATEGORY_BADGE_CLASS: Record<Category, string> = {
  TWK: "bg-navy text-white",
  TIU: "bg-primary text-white",
  TKP: "bg-primary-soft text-navy",
};

interface PackageManagerProps {
  dashboard: HomeDashboardData;
}

export function PackageManager({ dashboard }: PackageManagerProps) {
  const router = useRouter();
  const { packages: initialPackages, stats, continueItem } = dashboard;

  const [filterCategory, setFilterCategory] = useState<"SEMUA" | Category>("SEMUA");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<PackageListItem | null>(null);
  const [form, setForm] = useState<PackageFormState>(DEFAULT_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deletingPkg, setDeletingPkg] = useState<PackageListItem | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const visiblePackages = useMemo(
    () =>
      filterCategory === "SEMUA"
        ? initialPackages
        : initialPackages.filter((pkg) => pkg.category === filterCategory),
    [filterCategory, initialPackages],
  );

  const groupedPackages = useMemo(() => {
    const groups: Array<{ category: Category; items: PackageListItem[] }> = [];
    for (const cat of CATEGORIES) {
      const items = visiblePackages.filter((p) => p.category === cat);
      if (items.length > 0) {
        groups.push({ category: cat, items });
      }
    }
    return groups;
  }, [visiblePackages]);

  function openCreateModal(defaultCategory?: Category) {
    setEditingPkg(null);
    setForm({
      ...DEFAULT_FORM,
      category: defaultCategory ?? "TWK",
    });
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(pkg: PackageListItem) {
    setEditingPkg(pkg);
    setForm({
      category: pkg.category,
      topic: pkg.topic,
      number: String(pkg.number),
      totalQuestions: String(pkg.totalQuestions),
    });
    setFormError(null);
    setModalOpen(true);
  }

  function closeModal() {
    if (submitting) return;
    setModalOpen(false);
    setEditingPkg(null);
    setFormError(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);

    const payload = {
      category: form.category,
      topic: form.topic.trim(),
      number: Number(form.number),
      totalQuestions: Number(form.totalQuestions),
    };

    try {
      const result = editingPkg
        ? await updatePackageAction(editingPkg.id, payload)
        : await createPackageAction(payload);

      if (!result.ok) {
        setFormError(result.error ?? "Gagal menyimpan paket.");
        return;
      }

      setModalOpen(false);
      setEditingPkg(null);
      router.refresh();
    } catch {
      setFormError("Terjadi gangguan jaringan saat menyimpan paket.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingPkg) return;
    setDeletingLoading(true);
    setBannerError(null);
    try {
      const result = await deletePackageAction(deletingPkg.id);
      if (!result.ok) {
        setBannerError(result.error ?? "Gagal menghapus paket.");
      } else {
        setDeletingPkg(null);
        router.refresh();
      }
    } catch {
      setBannerError("Gagal menghapus paket karena gangguan jaringan.");
    } finally {
      setDeletingLoading(false);
    }
  }

  async function handleStartNew(packageId: string) {
    setStartingId(packageId);
    setBannerError(null);
    try {
      const result = await startAttemptAction(packageId);
      if (!result.ok || !result.data) {
        setBannerError(result.error ?? "Gagal memulai percobaan baru.");
        return;
      }
      router.push(`/kerjakan/${result.data.attemptId}`);
    } catch {
      setBannerError("Tidak dapat memulai percobaan baru saat ini.");
    } finally {
      setStartingId(null);
    }
  }

  const continueProgress = continueItem
    ? Math.round(
        (continueItem.filledCount / Math.max(1, continueItem.totalQuestions)) * 100,
      )
    : 0;

  return (
    <div className="space-y-6">
      {/* Header halaman */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy sm:text-[28px]">
            Beranda
          </h1>
          <p className="mt-1 text-sm text-muted">
            Kelola dan lanjutkan lembar jawaban latihan SKD dari bukumu.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            openCreateModal(filterCategory === "SEMUA" ? "TWK" : filterCategory)
          }
          className="inline-flex min-h-11 items-center gap-2 rounded-[12px] bg-primary px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-primary-hover active:translate-y-px"
        >
          <IconPlus className="h-4 w-4" />
          <span>Tambah paket</span>
        </button>
      </div>

      {/* Panel biru utama: Lanjutkan */}
      <section className="rounded-2xl bg-primary p-5 text-white sm:p-6">
        {continueItem ? (
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="rounded-[10px] bg-white/15 px-2.5 py-1 text-white">
                  {continueItem.mode === "practice"
                    ? "Lanjutkan pengerjaan"
                    : "Lanjutkan review"}
                </span>
                <span className="rounded-[10px] bg-navy px-2.5 py-1 text-white">
                  {continueItem.category}
                </span>
                <span className="text-white/85 tabular-nums">
                  Paket {continueItem.number}
                </span>
              </div>

              <div>
                <h2 className="truncate text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                  {continueItem.topic}
                </h2>
                <p className="mt-1 text-sm text-white/85 tabular-nums">
                  {continueItem.mode === "practice"
                    ? `Nomor terakhir: ${continueItem.lastQuestion} dari ${continueItem.totalQuestions} soal`
                    : `${continueItem.unreviewedCount} soal terisi belum diperiksa`}
                </p>
              </div>

              <div className="max-w-md space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-white/90 tabular-nums">
                  <span>Progres pengisian</span>
                  <span>
                    {continueItem.filledCount}/{continueItem.totalQuestions} ({continueProgress}%)
                  </span>
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full bg-white/25"
                  role="progressbar"
                  aria-valuenow={continueProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progres paket terakhir"
                >
                  <div
                    className="h-full rounded-full bg-doubt transition-all duration-150"
                    style={{ width: `${continueProgress}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="shrink-0">
              <Link
                href={
                  continueItem.mode === "practice"
                    ? `/kerjakan/${continueItem.attemptId}`
                    : `/review/${continueItem.attemptId}`
                }
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-surface px-6 text-sm font-bold text-primary transition-colors duration-150 hover:bg-primary-soft active:translate-y-px sm:w-auto"
              >
                <span>
                  {continueItem.mode === "practice" ? "Lanjutkan" : "Mulai review"}
                </span>
                <IconArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-white/80">
                Siap berlatih
              </p>
              <h2 className="text-xl font-extrabold tracking-tight text-white">
                {initialPackages.length > 0
                  ? "Pilih paket di bawah untuk memulai latihan baru."
                  : "Buat paket soal pertamamu untuk mulai mencatat jawaban."}
              </h2>
              <p className="text-sm text-white/85">
                Setiap jawaban langsung tersimpan otomatis ke perangkat lalu disinkronkan.
              </p>
            </div>
            {initialPackages.length === 0 ? (
              <button
                type="button"
                onClick={() => openCreateModal("TWK")}
                className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-[12px] bg-surface px-5 text-sm font-bold text-primary transition-colors duration-150 hover:bg-primary-soft"
              >
                <IconPlus className="h-4 w-4" />
                <span>Buat paket pertama</span>
              </button>
            ) : null}
          </div>
        )}
      </section>

      {/* Ringkasan satu baris tanpa border */}
      <section
        aria-label="Ringkasan latihan"
        className="rounded-2xl bg-surface px-5 py-5 sm:px-6"
      >
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6">
          <div className="rounded-[12px] bg-primary-soft px-4 py-3 sm:bg-transparent sm:p-0">
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Soal dikerjakan
            </dt>
            <dd className="mt-1 text-3xl font-extrabold tracking-tight text-navy tabular-nums">
              {stats.totalAnsweredQuestions}
            </dd>
          </div>
          <div className="rounded-[12px] bg-background px-4 py-3 sm:bg-transparent sm:p-0">
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Paket selesai
            </dt>
            <dd className="mt-1 text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {stats.completedPackages}
            </dd>
          </div>
          <div className="rounded-[12px] bg-background px-4 py-3 sm:bg-transparent sm:p-0">
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Rata-rata skor
            </dt>
            <dd className="mt-1 text-2xl font-bold tracking-tight text-primary tabular-nums">
              {stats.averageScore !== null ? stats.averageScore : "-"}
            </dd>
          </div>
        </dl>
      </section>

      {bannerError ? (
        <div
          role="alert"
          className="rounded-2xl bg-[#FDECEB] px-4 py-3 text-sm font-medium text-wrong"
        >
          {bannerError}
        </div>
      ) : null}

      {/* Filter kategori tanpa border */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter kategori">
        {(["SEMUA", ...CATEGORIES] as const).map((cat) => {
          const active = filterCategory === cat;
          const label = cat === "SEMUA" ? "Semua" : cat;
          const count =
            cat === "SEMUA"
              ? initialPackages.length
              : initialPackages.filter((p) => p.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilterCategory(cat)}
              className={`min-h-10 rounded-[12px] px-4 text-sm font-semibold transition-colors duration-150 ${
                active
                  ? "bg-navy text-white"
                  : "bg-surface text-muted hover:bg-primary-soft hover:text-navy"
              }`}
            >
              <span>{label}</span>
              <span className="ml-1.5 text-xs tabular-nums opacity-80">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Daftar paket dikelompokkan per kategori */}
      {groupedPackages.length === 0 ? (
        <div className="rounded-2xl bg-surface px-6 py-12 text-center">
          <p className="text-sm font-bold text-navy">
            {initialPackages.length === 0
              ? "Belum ada paket soal."
              : `Belum ada paket untuk kategori ${filterCategory}.`}
          </p>
          <p className="mt-1 text-sm text-muted">
            Tambahkan paket sesuai materi dan jumlah soal di bukumu.
          </p>
          <button
            type="button"
            onClick={() =>
              openCreateModal(filterCategory === "SEMUA" ? "TWK" : filterCategory)
            }
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-[12px] bg-primary-soft px-4 text-sm font-bold text-navy transition-colors duration-150 hover:bg-[#D6E3FF]"
          >
            <IconPlus className="h-4 w-4" />
            <span>Buat paket baru</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedPackages.map(({ category, items }) => (
            <section key={category} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex items-center rounded-[10px] px-2.5 py-1 text-xs font-extrabold tracking-wide ${CATEGORY_BADGE_CLASS[category]}`}
                  >
                    {category}
                  </span>
                  <h2 className="text-sm font-bold text-navy">
                    {CATEGORY_LABELS[category]}
                  </h2>
                </div>
                <span className="text-xs font-semibold text-muted tabular-nums">
                  {items.length} paket
                </span>
              </div>

              <ul className="space-y-3">
                {items.map((pkg) => {
                  const latest = pkg.latestAttempt;
                  const isOngoing = Boolean(latest && !latest.finishedAt);
                  const needsReview = Boolean(
                    latest && latest.finishedAt && latest.unreviewedCount > 0,
                  );
                  const maxScore = pkg.totalQuestions * 5;
                  const filled = latest?.filledCount ?? 0;
                  const progressPct = Math.round(
                    (filled / Math.max(1, pkg.totalQuestions)) * 100,
                  );

                  return (
                    <li
                      key={pkg.id}
                      className="rounded-2xl bg-surface p-4 transition-colors duration-150 hover:bg-[#FAFBFD] sm:p-5"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1 space-y-2.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                            <span
                              className={`inline-flex items-center rounded-[8px] px-2 py-0.5 ${CATEGORY_BADGE_CLASS[pkg.category]}`}
                            >
                              {pkg.category}
                            </span>
                            <span className="text-muted tabular-nums">
                              Paket {pkg.number}
                            </span>
                            <span className="text-muted tabular-nums">
                              {pkg.totalQuestions} soal
                            </span>
                            <span className="text-muted tabular-nums">
                              {pkg.attemptCount} percobaan
                            </span>
                          </div>

                          <div>
                            <Link
                              href={`/paket/${pkg.id}`}
                              className="block rounded-md text-base font-bold text-navy transition-colors duration-150 hover:text-primary hover:underline"
                            >
                              {pkg.topic}
                            </Link>
                            <p className="mt-0.5 text-xs text-muted tabular-nums">
                              Dibuat {formatDate(pkg.createdAt)}
                              {latest ? (
                                isOngoing ? (
                                  <span className="ml-2 font-semibold text-primary">
                                    Berlangsung di nomor {latest.lastQuestion}
                                  </span>
                                ) : (
                                  <span className="ml-2">
                                    Skor terakhir:{" "}
                                    <strong className="font-bold text-navy">
                                      {latest.score ?? 0}/{maxScore}
                                    </strong>
                                    {needsReview ? (
                                      <span className="ml-1.5 rounded-[8px] bg-doubt px-2 py-0.5 text-[11px] font-bold text-foreground">
                                        skor sementara
                                      </span>
                                    ) : null}
                                  </span>
                                )
                              ) : (
                                <span className="ml-2">Belum dikerjakan</span>
                              )}
                            </p>
                          </div>

                          <div className="flex max-w-sm items-center gap-3">
                            <div
                              className="h-2 flex-1 overflow-hidden rounded-full bg-primary-soft"
                              role="progressbar"
                              aria-valuenow={progressPct}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-label={`Progres ${pkg.topic}`}
                            >
                              <div
                                className={`h-full rounded-full transition-all duration-150 ${
                                  latest?.finishedAt && !needsReview
                                    ? "bg-correct"
                                    : "bg-primary"
                                }`}
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                            <span className="shrink-0 text-xs font-semibold text-muted tabular-nums">
                              {filled}/{pkg.totalQuestions}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                          {isOngoing && latest ? (
                            <Link
                              href={`/kerjakan/${latest.id}`}
                              className="inline-flex min-h-10 items-center justify-center rounded-[12px] bg-primary px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-primary-hover active:translate-y-px"
                            >
                              Lanjutkan
                            </Link>
                          ) : needsReview && latest ? (
                            <Link
                              href={`/review/${latest.id}`}
                              className="inline-flex min-h-10 items-center justify-center rounded-[12px] bg-primary px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-primary-hover active:translate-y-px"
                            >
                              Review
                            </Link>
                          ) : (
                            <button
                              type="button"
                              disabled={startingId === pkg.id}
                              onClick={() => handleStartNew(pkg.id)}
                              className="inline-flex min-h-10 items-center justify-center rounded-[12px] bg-primary px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-primary-hover active:translate-y-px disabled:opacity-60"
                            >
                              {startingId === pkg.id ? "Menyiapkan..." : "Mulai"}
                            </button>
                          )}

                          <Link
                            href={`/paket/${pkg.id}`}
                            className="inline-flex min-h-10 items-center justify-center rounded-[12px] bg-primary-soft px-3.5 text-sm font-semibold text-navy transition-colors duration-150 hover:bg-[#D6E3FF]"
                          >
                            Riwayat
                          </Link>

                          <button
                            type="button"
                            onClick={() => openEditModal(pkg)}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-background text-muted transition-colors duration-150 hover:bg-primary-soft hover:text-primary"
                            aria-label={`Ubah paket ${pkg.topic} nomor ${pkg.number}`}
                            title="Ubah paket"
                          >
                            <IconEdit className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingPkg(pkg)}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-background text-muted transition-colors duration-150 hover:bg-[#FDECEB] hover:text-wrong"
                            aria-label={`Hapus paket ${pkg.topic} nomor ${pkg.number}`}
                            title="Hapus paket"
                          >
                            <IconTrash className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* Modal tambah/ubah paket tanpa border */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="package-form-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-surface p-6">
            <h2 id="package-form-title" className="text-lg font-bold text-navy">
              {editingPkg ? "Ubah paket soal" : "Tambah paket soal"}
            </h2>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <span className="block text-sm font-semibold text-foreground">
                  Kategori
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {CATEGORIES.map((cat) => {
                    const selected = form.category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, category: cat }))}
                        className={`min-h-11 rounded-[12px] text-sm font-bold transition-colors duration-150 ${
                          selected
                            ? "bg-primary text-white"
                            : "bg-primary-soft text-navy hover:bg-[#D6E3FF]"
                        }`}
                        aria-pressed={selected}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="pkg-topic"
                  className="block text-sm font-semibold text-foreground"
                >
                  Materi
                </label>
                <input
                  id="pkg-topic"
                  type="text"
                  required
                  maxLength={80}
                  value={form.topic}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, topic: e.target.value }))
                  }
                  placeholder="Contoh: Verbal, Penalaran, Pancasila"
                  className="mt-1.5 h-11 w-full rounded-[12px] bg-background px-3.5 text-sm text-foreground placeholder:text-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pkg-number"
                    className="block text-sm font-semibold text-foreground"
                  >
                    Nomor paket
                  </label>
                  <input
                    id="pkg-number"
                    type="number"
                    required
                    min={1}
                    max={9999}
                    value={form.number}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, number: e.target.value }))
                    }
                    className="mt-1.5 h-11 w-full rounded-[12px] bg-background px-3.5 text-sm tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pkg-total"
                    className="block text-sm font-semibold text-foreground"
                  >
                    Jumlah soal
                  </label>
                  <input
                    id="pkg-total"
                    type="number"
                    required
                    min={MIN_QUESTIONS}
                    max={MAX_QUESTIONS}
                    value={form.totalQuestions}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, totalQuestions: e.target.value }))
                    }
                    className="mt-1.5 h-11 w-full rounded-[12px] bg-background px-3.5 text-sm tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                  <p className="mt-1 text-xs text-muted">Rentang 1 sampai 500.</p>
                </div>
              </div>

              {formError ? (
                <p
                  role="alert"
                  className="rounded-[12px] bg-[#FDECEB] px-3.5 py-2.5 text-sm font-medium text-wrong"
                >
                  {formError}
                </p>
              ) : null}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={closeModal}
                  className="min-h-10 rounded-[12px] bg-primary-soft px-4 text-sm font-semibold text-navy transition-colors duration-150 hover:bg-[#D6E3FF] disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-10 rounded-[12px] bg-primary px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-primary-hover disabled:opacity-50"
                >
                  {submitting
                    ? "Menyimpan..."
                    : editingPkg
                      ? "Simpan perubahan"
                      : "Simpan paket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deletingPkg)}
        title="Hapus paket soal?"
        description={
          deletingPkg
            ? `Paket ${deletingPkg.category} "${deletingPkg.topic}" nomor ${deletingPkg.number} beserta seluruh riwayat percobaan dan jawabannya akan dihapus permanen.`
            : ""
        }
        confirmLabel="Hapus paket"
        destructive
        loading={deletingLoading}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!deletingLoading) setDeletingPkg(null);
        }}
      />
    </div>
  );
}
