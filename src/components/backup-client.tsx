"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { importBackupAction, type ImportSummary } from "@/actions/backup";
import { backupFileSchema, type BackupFile } from "@/lib/validation";
import { IconCheckCircle, IconDownload, IconUpload } from "./ui/icons";

interface BackupClientProps {
  counts: {
    packages: number;
    attempts: number;
    answers: number;
  };
}

export function BackupClient({ counts }: BackupClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [preview, setPreview] = useState<{
    filename: string;
    data: BackupFile;
    totalAnswers: number;
  } | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportSummary | null>(null);

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    setParseError(null);
    setImportResult(null);
    setPreview(null);

    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      setParseError("Ukuran file terlalu besar (maksimal 15 MB).");
      return;
    }

    try {
      const text = await file.text();
      const raw = JSON.parse(text);
      const parsed = backupFileSchema.safeParse(raw);
      if (!parsed.success) {
        setParseError(
          `Struktur JSON tidak sesuai format cadangan Lembar: ${parsed.error.issues[0]?.message ?? "periksa kembali file."}`,
        );
        return;
      }

      const totalAnswers = parsed.data.attempts.reduce(
        (sum, att) => sum + att.answers.length,
        0,
      );
      setPreview({ filename: file.name, data: parsed.data, totalAnswers });
    } catch {
      setParseError("File bukan JSON yang valid.");
    }
  }

  async function handleImport() {
    if (!preview) return;
    setImporting(true);
    setParseError(null);
    try {
      const result = await importBackupAction(preview.data);
      if (!result.ok || !result.data) {
        setParseError(result.error ?? "Gagal mengimpor cadangan.");
        return;
      }
      setImportResult(result.data);
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      router.refresh();
    } catch {
      setParseError("Gangguan jaringan saat mengimpor data.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy sm:text-[28px]">
          Cadangan Data
        </h1>
        <p className="mt-1 text-sm text-muted">
          Simpan salinan seluruh paket, riwayat percobaan, dan jawaban dalam format JSON.
        </p>
      </div>

      <section className="rounded-2xl bg-navy p-6 text-white shadow-[var(--shadow-card)]">
        <h2 className="text-base font-bold text-white">Ekspor data</h2>
        <p className="mt-1 text-sm text-white/80 tabular-nums">
          Saat ini tersimpan {counts.packages} paket, {counts.attempts} percobaan, dan{" "}
          {counts.answers} catatan jawaban.
        </p>
        <div className="mt-5">
          <a
            href="/api/backup/export"
            download
            className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-primary px-5 text-sm font-bold text-white shadow-[var(--shadow-control)] transition-colors duration-150 hover:bg-primary-hover active:translate-y-px"
          >
            <IconDownload className="h-4 w-4" />
            <span>Unduh cadangan JSON</span>
          </a>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
        <h2 className="text-base font-bold text-navy">Impor data</h2>
        <p className="mt-1 text-sm text-muted">
          Pilih file JSON hasil ekspor Lembar. Data yang ada akan digabung dengan aman berdasarkan waktu perubahan terbaru.
        </p>

        <div className="mt-5">
          <label
            htmlFor="backup-file-input"
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[10px] border border-primary bg-primary-soft px-4 text-sm font-bold text-primary transition-colors duration-150 hover:bg-primary hover:text-white"
          >
            <IconUpload className="h-4 w-4" />
            <span>Pilih file JSON</span>
          </label>
          <input
            ref={fileInputRef}
            id="backup-file-input"
            type="file"
            accept="application/json,.json"
            onChange={handleFileSelect}
            className="sr-only"
          />
        </div>

        {parseError ? (
          <p
            role="alert"
            className="mt-4 rounded-[10px] border border-wrong bg-wrong-tint px-3.5 py-2.5 text-sm font-medium text-wrong"
          >
            {parseError}
          </p>
        ) : null}

        {preview ? (
          <div className="mt-4 space-y-3 rounded-[10px] border border-border bg-primary-soft p-4">
            <p className="text-sm font-bold text-navy">
              Pratinjau: {preview.filename}
            </p>
            <p className="text-sm text-muted tabular-nums">
              {preview.data.packages.length} paket, {preview.data.attempts.length}{" "}
              percobaan, dan {preview.totalAnswers} catatan jawaban siap diimpor.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={importing}
                onClick={handleImport}
                className="min-h-10 rounded-[10px] bg-primary px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-primary-hover disabled:opacity-60"
              >
                {importing ? "Mengimpor..." : "Mulai impor"}
              </button>
              <button
                type="button"
                disabled={importing}
                onClick={() => {
                  setPreview(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="min-h-10 rounded-[10px] border border-border bg-surface px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-background"
              >
                Batal
              </button>
            </div>
          </div>
        ) : null}

        {importResult ? (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#BBDFC8] bg-[#EBF7F0] px-4 py-3 text-sm font-medium text-correct"
          >
            <span className="inline-flex items-center gap-2 tabular-nums">
              <IconCheckCircle className="h-4 w-4 shrink-0" />
              Impor selesai: {importResult.packagesImported} paket,{" "}
              {importResult.attemptsImported} percobaan, {importResult.answersImported}{" "}
              jawaban.
            </span>
            <Link href="/paket" className="font-bold underline">
              Lihat beranda
            </Link>
          </div>
        ) : null}
      </section>
    </div>
  );
}
