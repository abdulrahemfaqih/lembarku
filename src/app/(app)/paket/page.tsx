import type { Metadata } from "next";
import { PackageManager } from "@/components/package-manager";
import { getHomeDashboardForUser } from "@/lib/queries";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Beranda",
};

export default async function PaketPage() {
  const session = await requireSession();
  const dashboard = await getHomeDashboardForUser(session.userId);

  return <PackageManager dashboard={dashboard} />;
}
