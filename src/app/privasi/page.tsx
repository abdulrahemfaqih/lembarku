import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowLeft, LogoMark } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description: "Ringkasan cara Lembarku menyimpan dan melindungi data akun serta jawaban latihan.",
};

export default function PrivasiPage() {
  return (
    <main className="min-h-screen bg-background">
      <header className="bg-navy px-6 py-5 text-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
          >
            <LogoMark className="h-8 w-8" />
            <span className="text-lg font-extrabold tracking-tight text-white">
              Lembarku
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-white/85 transition-colors duration-150 hover:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
          >
            <IconArrowLeft className="h-4 w-4" />
            <span>Kembali</span>
          </Link>
        </div>
      </header>

      <article className="mx-auto max-w-2xl space-y-6 px-6 py-10">
        <div className="rounded-2xl bg-surface p-7 sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-navy">
            Kebijakan Privasi
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Lembarku dirancang khusus untuk menyimpan catatan jawaban latihan soal SKD secara pribadi dan rapi.
          </p>

          <div className="mt-7 space-y-6 text-sm leading-relaxed text-foreground">
            <section className="space-y-1.5">
              <h2 className="text-base font-bold text-navy">Data yang disimpan</h2>
              <p className="text-muted">
                Saat kamu masuk dengan Google, kami hanya menyimpan nama, alamat email, dan foto profil dasar untuk mengenali akunmu. Selain itu, kami menyimpan paket soal, riwayat percobaan, dan jawaban latihan yang kamu catat sendiri.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-base font-bold text-navy">Penyimpanan lokal dan sinkronisasi</h2>
              <p className="text-muted">
                Jawaban ditulis terlebih dahulu ke IndexedDB pada perangkatmu agar tidak hilang saat koneksi terputus, lalu disinkronkan ke database PostgreSQL. Data dipisahkan per akun pengguna sehingga tidak dapat diakses oleh akun lain.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-base font-bold text-navy">Penggunaan dan berbagi data</h2>
              <p className="text-muted">
                Data tidak dijual, tidak dibagikan kepada pihak ketiga untuk iklan, dan hanya digunakan agar fitur latihan, review, skor, serta cadangan JSON berjalan dengan baik.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-base font-bold text-navy">Kendali atas datamu</h2>
              <p className="text-muted">
                Kamu dapat menghapus paket atau riwayat percobaan kapan saja melalui aplikasi, mengunduh seluruh salinan data lewat fitur Cadangan JSON, serta keluar dari akun untuk membersihkan cache halaman lokal.
              </p>
            </section>
          </div>
        </div>
      </article>
    </main>
  );
}
