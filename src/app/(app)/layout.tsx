import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await requireSession();

  return (
    <AppShell userEmail={session.email} userName={session.name}>
      {children}
    </AppShell>
  );
}
