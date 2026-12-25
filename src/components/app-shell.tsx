"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/lib/auth-client";
import { OfflineNoticeBanner } from "./offline-status";
import { clearPwaUserCache } from "./pwa-register";
import {
  IconHistory,
  IconLogout,
  IconPackages,
  IconUser,
  LogoMark,
} from "./ui/icons";

interface AppShellProps {
  userEmail: string;
  userName: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/paket", label: "Paket", icon: IconPackages },
  { href: "/riwayat", label: "Riwayat", icon: IconHistory },
  { href: "/akun", label: "Akun", icon: IconUser },
] as const;

export function AppShell({ userEmail, userName, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const isWorkspaceRoute =
    pathname.startsWith("/kerjakan/") || pathname.startsWith("/review/");

  function isActive(href: string) {
    if (href === "/paket") {
      return pathname === "/paket" || pathname.startsWith("/paket/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await clearPwaUserCache();
      await signOut({
        fetchOptions: {
          onSuccess: () => {
            router.push("/");
            router.refresh();
          },
        },
      });
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar desktop: biru tua */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-navy text-white lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <Link href="/paket" className="flex items-center gap-3 rounded-[10px]">
            <LogoMark className="h-8 w-8 shrink-0" />
            <span className="text-lg font-extrabold tracking-tight text-white">
              Lembar
            </span>
          </Link>
        </div>

        <nav aria-label="Navigasi utama" className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-11 items-center gap-3 rounded-[10px] px-3.5 text-sm font-semibold transition-colors duration-150 ${
                  active
                    ? "bg-primary text-white"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="mb-3 min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {userName || "Pengguna"}
            </p>
            <p className="truncate text-xs text-white/70" title={userEmail}>
              {userEmail}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-white/20 bg-white/5 px-3 text-xs font-semibold text-white transition-colors duration-150 hover:bg-white/15 disabled:opacity-60"
          >
            <IconLogout className="h-4 w-4 shrink-0" />
            <span>{signingOut ? "Keluar..." : "Keluar"}</span>
          </button>
        </div>
      </aside>

      {/* Header atas khusus HP */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-navy px-4 text-white lg:hidden">
        <Link href="/paket" className="flex items-center gap-2.5 rounded-[10px]">
          <LogoMark className="h-7 w-7 shrink-0" />
          <span className="text-base font-extrabold tracking-tight text-white">
            Lembar
          </span>
        </Link>
        <span className="max-w-[180px] truncate text-xs font-medium text-white/80">
          {userName || userEmail}
        </span>
      </header>

      {/* Konten utama */}
      <div className="lg:pl-60">
        <main
          className={`mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8 ${
            isWorkspaceRoute ? "pb-28 lg:pb-8" : "pb-24 lg:pb-8"
          }`}
        >
          <OfflineNoticeBanner />
          {children}
        </main>
      </div>

      {/* Navigasi bawah khusus HP (disembunyikan saat mode pengerjaan/review agar tidak tabrakan dengan panel bawah) */}
      {!isWorkspaceRoute ? (
        <nav
          aria-label="Navigasi bawah"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface lg:hidden"
        >
          <div className="mx-auto grid max-w-lg grid-cols-3">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors duration-150 ${
                    active ? "text-primary" : "text-muted hover:text-foreground"
                  }`}
                >
                  {active ? (
                    <span
                      className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-primary"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span
                    className={`inline-flex h-7 w-12 items-center justify-center rounded-[10px] transition-colors duration-150 ${
                      active ? "bg-primary-soft text-primary" : "bg-transparent"
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
