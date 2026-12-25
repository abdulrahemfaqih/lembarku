import type { Metadata } from "next";
import { eq, inArray, sql } from "drizzle-orm";
import { BackupClient } from "@/components/backup-client";
import { db } from "@/db";
import { answers, attempts, packages } from "@/db/schema";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Cadangan Data",
};

export default async function CadanganPage() {
  const session = await requireSession();

  const pkgRows = await db
    .select({ id: packages.id })
    .from(packages)
    .where(eq(packages.userId, session.userId));

  const pkgIds = pkgRows.map((p) => p.id);

  let attemptCount = 0;
  let answerCount = 0;

  if (pkgIds.length > 0) {
    const attemptRows = await db
      .select({ id: attempts.id })
      .from(attempts)
      .where(inArray(attempts.packageId, pkgIds));
    attemptCount = attemptRows.length;

    if (attemptRows.length > 0) {
      const attemptIds = attemptRows.map((a) => a.id);
      const [agg] = await db
        .select({ total: sql<number>`count(*)::int` })
        .from(answers)
        .where(inArray(answers.attemptId, attemptIds));
      answerCount = agg?.total ?? 0;
    }
  }

  return (
    <BackupClient
      counts={{
        packages: pkgRows.length,
        attempts: attemptCount,
        answers: answerCount,
      }}
    />
  );
}
