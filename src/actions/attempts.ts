"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import crypto from "node:crypto";
import { db } from "@/db";
import { attempts, packages } from "@/db/schema";
import { recomputeAndSaveAttemptScore } from "@/lib/queries";
import { requireSession } from "@/lib/session";
import { uuidSchema } from "@/lib/validation";
import type { ActionResult } from "./packages";

export async function startAttemptAction(
  packageId: string,
): Promise<ActionResult<{ attemptId: string }>> {
  const session = await requireSession();
  const idParsed = uuidSchema.safeParse(packageId);
  if (!idParsed.success) {
    return { ok: false, error: "ID paket tidak valid." };
  }

  const [pkg] = await db
    .select({ id: packages.id })
    .from(packages)
    .where(and(eq(packages.id, idParsed.data), eq(packages.userId, session.userId)))
    .limit(1);

  if (!pkg) {
    return { ok: false, error: "Paket tidak ditemukan." };
  }

  const attemptId = crypto.randomUUID();
  await db.insert(attempts).values({
    id: attemptId,
    packageId: pkg.id,
    lastQuestion: 1,
    lastReviewed: 1,
  });

  revalidatePath("/paket");
  revalidatePath(`/paket/${pkg.id}`);
  return { ok: true, data: { attemptId } };
}

export async function finishAttemptAction(
  attemptId: string,
): Promise<ActionResult<{ packageId: string }>> {
  const session = await requireSession();
  const idParsed = uuidSchema.safeParse(attemptId);
  if (!idParsed.success) {
    return { ok: false, error: "ID percobaan tidak valid." };
  }

  const [row] = await db
    .select({
      attemptId: attempts.id,
      packageId: attempts.packageId,
      finishedAt: attempts.finishedAt,
      category: packages.category,
      totalQuestions: packages.totalQuestions,
    })
    .from(attempts)
    .innerJoin(packages, eq(attempts.packageId, packages.id))
    .where(and(eq(attempts.id, idParsed.data), eq(packages.userId, session.userId)))
    .limit(1);

  if (!row) {
    return { ok: false, error: "Percobaan tidak ditemukan." };
  }

  if (!row.finishedAt) {
    await db
      .update(attempts)
      .set({ finishedAt: new Date() })
      .where(eq(attempts.id, row.attemptId));
  }

  await recomputeAndSaveAttemptScore(row.attemptId, row.category, row.totalQuestions);

  revalidatePath("/paket");
  revalidatePath(`/paket/${row.packageId}`);
  revalidatePath(`/hasil/${row.attemptId}`);
  return { ok: true, data: { packageId: row.packageId } };
}

export async function deleteAttemptAction(attemptId: string): Promise<ActionResult> {
  const session = await requireSession();
  const idParsed = uuidSchema.safeParse(attemptId);
  if (!idParsed.success) {
    return { ok: false, error: "ID percobaan tidak valid." };
  }

  const [row] = await db
    .select({ attemptId: attempts.id, packageId: attempts.packageId })
    .from(attempts)
    .innerJoin(packages, eq(attempts.packageId, packages.id))
    .where(and(eq(attempts.id, idParsed.data), eq(packages.userId, session.userId)))
    .limit(1);

  if (!row) {
    return { ok: false, error: "Percobaan tidak ditemukan." };
  }

  await db.delete(attempts).where(eq(attempts.id, row.attemptId));

  revalidatePath("/paket");
  revalidatePath(`/paket/${row.packageId}`);
  return { ok: true };
}
