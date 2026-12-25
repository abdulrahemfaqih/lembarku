import Link from "next/link";
import { redirect } from "next/navigation";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { IconAlertCircle, LogoMark } from "@/components/ui/icons";
import { getCurrentSession } from "@/lib/session";

export const dynamic = "force-dynamic";

function resolveAuthError(code: string | undefined): string | null {
  if (!code) return null;
  const normalized = code.toLowerCase();
  if (
    normalized.includes("email_not_allowed") ||
    normalized.includes("unable_to_create_user") ||
    normalized.includes("signup_disabled") ||
    normalized.includes("forbidden")
  ) {
    return "Email ini tidak memiliki izin untuk masuk ke Lembarku. Gunakan akun Google yang sudah terdaftar.";
  }
  if (normalized.includes("access_denied")) {
    return "Login Google dibatalkan.";
  }
  return "Terjadi kendala saat masuk dengan Google. Silakan coba kembali.";
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getCurrentSession();
  if (session) {
    redirect("/paket");
  }

  const params = await searchParams;
  const authError = resolveAuthError(params.error);

  return (
    <main className="flex min-h-svh flex-col bg-surface lg:grid lg:grid-cols-2">
      {/* Kolom kiri (laptop) / bagian atas (HP) */}
      <section className="flex h-[40svh] min-h-[220px] flex-col justify-center rounded-b-[28px] bg-navy px-7 py-8 text-white lg:h-auto lg:min-h-screen lg:rounded-none lg:px-16 lg:py-16">
        <div className="mx-auto w-full max-w-[360px] lg:mx-0 lg:ml-auto lg:mr-16 lg:max-w-[420px]">
          <LogoMark className="h-12 w-12 lg:h-14 lg:w-14" />
          <p className="mt-5 text-2xl font-extrabold tracking-tight text-white lg:mt-6 lg:text-4xl">
            Lembarku
          </p>
          <p className="mt-2.5 max-w-sm text-sm leading-relaxed text-white/80 lg:mt-3 lg:text-base">
            Lembar jawaban digital untuk latihan soal SKD dari buku, tersimpan rapi dan siap dibuka kapan saja.
          </p>
        </div>
      </section>

      {/* Kolom kanan (laptop) / bagian bawah (HP) */}
      <section className="flex flex-1 flex-col justify-center bg-surface px-7 py-8 lg:px-16 lg:py-16">
        <div className="mx-auto w-full max-w-[360px] text-left lg:mx-0 lg:ml-8">
          <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-navy">
            Masuk ke Lembarku
          </h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-muted">
            Simpan jawaban latihanmu, buku tetap bersih.
          </p>

          {authError ? (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-[14px] bg-[#FDECEB] px-4 py-3 text-left text-sm font-medium text-wrong"
            >
              <IconAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{authError}</span>
            </div>
          ) : null}

          <div className="mt-7">
            <GoogleSignInButton />
          </div>

          <div className="mt-5">
            <Link
              href="/privasi"
              className="inline-block rounded-md text-xs font-medium text-muted transition-colors duration-150 hover:text-navy focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Kebijakan Privasi
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
