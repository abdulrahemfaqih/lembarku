import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PackageDetailClient } from "@/components/package-detail-client";
import { getPackageDetailForUser } from "@/lib/queries";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Riwayat Paket",
};

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ packageId: string }>;
}) {
  const session = await requireSession();
  const { packageId } = await params;
  const detail = await getPackageDetailForUser(session.userId, packageId);

  if (!detail) {
    notFound();
  }

  return <PackageDetailClient data={detail} />;
}
