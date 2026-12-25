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
      return (
        pathname === "/paket" ||
        pathname.startsWith("/paket/") ||
        pathname.startsWith("/kerjakan/")
      );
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
      {/* Sidebar desktop: biru tua tanpa border */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-navy text-white lg:flex">
        <div className="flex h-16 items-center gap-3 px-5">
          <Link
            href="/paket"
            className="flex items-center gap-3 rounded-[10px] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
          >
            <LogoMark className="h-8 w-8 shrink-0" />
            <span className="text-lg font-extrabold tracking-tight text-white">
              Lembarku
            </span>
          </Link>
        </div>

        <nav aria-label="Navigasi utama" className="mt-2 flex-1 space-y-1.5 px-3">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-[12px] px-3.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy ${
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

        <div className="p-4">
          <div className="mb-3 rounded-[12px] bg-white/10 px-3.5 py-3">
            <p className="truncate text-sm font-semibold text-white">
              {userName || "Pengguna"}
            </p>
            <p className="truncate text-xs text-white/75" title={userEmail}>
              {userEmail}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-[12px] bg-white/10 px-3 text-xs font-semibold text-white transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy disabled:opacity-60"
          >
            <IconLogout className="h-4 w-4 shrink-0" />
            <span>{signingOut ? "Keluar..." : "Keluar"}</span>
          </button>
        </div>
      </aside>

      {/* Header atas khusus HP tanpa border */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-navy px-4 text-white lg:hidden">
        <Link
          href="/paket"
          className="flex items-center gap-2.5 rounded-[10px] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
        >
          <LogoMark className="h-7 w-7 shrink-0" />
          <span className="text-base font-extrabold tracking-tight text-white">
            Lembarku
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

      {/* Navigasi bawah khusus HP tanpa border */}
      {!isWorkspaceRoute ? (
        <nav
          aria-label="Navigasi bawah"
          className="fixed inset-x-0 bottom-0 z-30 bg-surface lg:hidden"
        >
          <div className="mx-auto grid max-w-lg grid-cols-3 py-1.5">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-[12px] text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary focus-visible:ring-offset-2 ${
                    active ? "text-primary" : "text-muted hover:text-navy"
                  }`}
                >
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
