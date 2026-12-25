import type { Metadata } from "next";
import Link from "next/link";
import { AccountSignOutButton } from "@/components/account-sign-out-button";
import { PwaInstallCard } from "@/components/pwa-install-card";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Akun",
};

export default async function AkunPage() {
  const session = await requireSession();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy sm:text-[28px]">
          Akun
        </h1>
        <p className="mt-1 text-sm text-muted">
          Informasi akun Google yang sedang aktif, aplikasi perangkat, dan cadangan data.
        </p>
      </div>

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-card)]">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Masuk sebagai
        </p>
        <p className="mt-1 text-lg font-bold text-navy">{session.name}</p>
        <p className="text-sm text-muted">{session.email}</p>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-5">
          <Link
            href="/cadangan"
            className="inline-flex min-h-11 items-center rounded-[10px] bg-primary px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-primary-hover"
          >
            Cadangan JSON
          </Link>
          <AccountSignOutButton />
        </div>
      </section>

      <PwaInstallCard />
    </div>
  );
}
