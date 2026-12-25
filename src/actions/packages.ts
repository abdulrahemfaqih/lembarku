"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import crypto from "node:crypto";
import { db } from "@/db";
import { packages } from "@/db/schema";
import { requireSession } from "@/lib/session";
import { packageInputSchema, uuidSchema } from "@/lib/validation";

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

export async function createPackageAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const session = await requireSession();
  const parsed = packageInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data paket tidak valid.",
    };
  }

  const id = crypto.randomUUID();
  await db.insert(packages).values({
    id,
    userId: session.userId,
    category: parsed.data.category,
    topic: parsed.data.topic,
    number: parsed.data.number,
    totalQuestions: parsed.data.totalQuestions,
  });

  revalidatePath("/paket");
  return { ok: true, data: { id } };
}

export async function updatePackageAction(
  packageId: string,
  input: unknown,
): Promise<ActionResult> {
  const session = await requireSession();
  const idParsed = uuidSchema.safeParse(packageId);
  const parsed = packageInputSchema.safeParse(input);

  if (!idParsed.success) {
    return { ok: false, error: "ID paket tidak valid." };
  }
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data paket tidak valid.",
    };
  }

  const updated = await db
    .update(packages)
    .set({
      category: parsed.data.category,
      topic: parsed.data.topic,
      number: parsed.data.number,
      totalQuestions: parsed.data.totalQuestions,
    })
    .where(and(eq(packages.id, idParsed.data), eq(packages.userId, session.userId)))
    .returning({ id: packages.id });

  if (updated.length === 0) {
    return { ok: false, error: "Paket tidak ditemukan." };
  }

  revalidatePath("/paket");
  revalidatePath(`/paket/${idParsed.data}`);
  return { ok: true };
}

export async function deletePackageAction(packageId: string): Promise<ActionResult> {
  const session = await requireSession();
  const idParsed = uuidSchema.safeParse(packageId);
  if (!idParsed.success) {
    return { ok: false, error: "ID paket tidak valid." };
  }

  const deleted = await db
    .delete(packages)
    .where(and(eq(packages.id, idParsed.data), eq(packages.userId, session.userId)))
    .returning({ id: packages.id });

  if (deleted.length === 0) {
    return { ok: false, error: "Paket tidak ditemukan." };
  }

  revalidatePath("/paket");
  return { ok: true };
}
