import { redirect } from "next/navigation";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { IconAlertCircle, LogoMark } from "@/components/ui/icons";
import { getCurrentSession } from "@/lib/session";
import { SITE_NAME } from "@/lib/site";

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
    return "Email ini tidak memiliki izin untuk masuk ke Lembar. Gunakan akun Google yang sudah terdaftar.";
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
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <section className="w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-card)]">
        <div className="bg-navy px-8 py-8 text-center">
          <div className="mx-auto flex justify-center">
            <LogoMark className="h-14 w-14" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white">
            {SITE_NAME}
          </h1>
        </div>

        <div className="p-8 text-center">
          <p className="text-sm leading-relaxed text-muted">
            Penyimpan jawaban latihan soal SKD dari buku supaya halaman tetap bersih dan riwayat pengerjaan tidak hilang.
          </p>

          {authError ? (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-[10px] border border-wrong bg-wrong-tint px-3 py-2.5 text-left text-sm font-medium text-wrong"
            >
              <IconAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{authError}</span>
            </div>
          ) : null}

          <div className="mt-6">
            <GoogleSignInButton />
          </div>
        </div>
      </section>
    </main>
  );
}
