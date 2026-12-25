"use server";

import { eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { answers, attempts, packages } from "@/db/schema";
import { calculateScoreSummary } from "@/lib/scoring";
import { requireSession } from "@/lib/session";
import { backupFileSchema } from "@/lib/validation";
import type { ActionResult } from "./packages";

export interface ImportSummary {
  packagesImported: number;
  attemptsImported: number;
  answersImported: number;
}

export async function importBackupAction(
  rawJson: unknown,
): Promise<ActionResult<ImportSummary>> {
  const session = await requireSession();
  const parsed = backupFileSchema.safeParse(rawJson);

  if (!parsed.success) {
    return {
      ok: false,
      error: `Format file cadangan tidak valid: ${parsed.error.issues[0]?.message ?? "periksa isi JSON."}`,
    };
  }

  const data = parsed.data;
  const userId = session.userId;

  // Pastikan id yang berasal dari file tidak pernah menimpa data milik pengguna lain.
  const existingUserPkgs = await db
    .select({ id: packages.id })
    .from(packages)
    .where(eq(packages.userId, userId));
  const ownedPkgIds = new Set(existingUserPkgs.map((p) => p.id));

  const incomingPkgIds = data.packages.map((p) => p.id);
  const collidingPkgIds = new Set<string>();
  if (incomingPkgIds.length > 0) {
    const existingAll = await db
      .select({ id: packages.id, userId: packages.userId })
      .from(packages)
      .where(inArray(packages.id, incomingPkgIds));
    for (const row of existingAll) {
      if (row.userId !== userId) collidingPkgIds.add(row.id);
    }
  }

  const pkgIdMap = new Map<string, string>();
  const pkgMetaMap = new Map<string, { category: "TWK" | "TIU" | "TKP"; totalQuestions: number }>();

  let packagesImported = 0;
  for (const pkg of data.packages) {
    const targetId = collidingPkgIds.has(pkg.id) ? crypto.randomUUID() : pkg.id;
    pkgIdMap.set(pkg.id, targetId);
    pkgMetaMap.set(targetId, {
      category: pkg.category,
      totalQuestions: pkg.totalQuestions,
    });

    const createdAt = new Date(pkg.createdAt);
    const validCreatedAt = Number.isNaN(createdAt.getTime()) ? new Date() : createdAt;

    await db
      .insert(packages)
      .values({
        id: targetId,
        userId,
        category: pkg.category,
        topic: pkg.topic,
        number: pkg.number,
        totalQuestions: pkg.totalQuestions,
        createdAt: validCreatedAt,
      })
      .onConflictDoUpdate({
        target: packages.id,
        set: {
          category: sql`excluded.category`,
          topic: sql`excluded.topic`,
          number: sql`excluded.number`,
          totalQuestions: sql`excluded.total_questions`,
        },
        setWhere: eq(packages.userId, userId),
      });

    ownedPkgIds.add(targetId);
    packagesImported += 1;
  }

  const existingAttempts = await db
    .select({ id: attempts.id, packageId: attempts.packageId })
    .from(attempts)
    .innerJoin(packages, eq(attempts.packageId, packages.id))
    .where(eq(packages.userId, userId));
  const ownedAttemptIds = new Set(existingAttempts.map((a) => a.id));

  const incomingAttemptIds = data.attempts.map((a) => a.id);
  const collidingAttemptIds = new Set<string>();
  if (incomingAttemptIds.length > 0) {
    const foundAttempts = await db
      .select({ id: attempts.id })
      .from(attempts)
      .where(inArray(attempts.id, incomingAttemptIds));
    for (const row of foundAttempts) {
      if (!ownedAttemptIds.has(row.id)) {
        collidingAttemptIds.add(row.id);
      }
    }
  }

  let attemptsImported = 0;
  let answersImported = 0;

  for (const att of data.attempts) {
    const targetPkgId = pkgIdMap.get(att.packageId) ?? att.packageId;
    if (!ownedPkgIds.has(targetPkgId)) continue;

    const targetAttemptId = collidingAttemptIds.has(att.id) ? crypto.randomUUID() : att.id;
    const pkgMeta = pkgMetaMap.get(targetPkgId);

    const startedAt = new Date(att.startedAt);
    const validStartedAt = Number.isNaN(startedAt.getTime()) ? new Date() : startedAt;
    const finishedAtRaw = att.finishedAt ? new Date(att.finishedAt) : null;
    const validFinishedAt =
      finishedAtRaw && !Number.isNaN(finishedAtRaw.getTime()) ? finishedAtRaw : null;

    const computedScore = pkgMeta
      ? calculateScoreSummary(pkgMeta.category, pkgMeta.totalQuestions, att.answers).score
      : att.score;

    await db
      .insert(attempts)
      .values({
        id: targetAttemptId,
        packageId: targetPkgId,
        startedAt: validStartedAt,
        finishedAt: validFinishedAt,
        lastQuestion: att.lastQuestion,
        lastReviewed: att.lastReviewed,
        score: validFinishedAt ? computedScore : null,
      })
      .onConflictDoUpdate({
        target: attempts.id,
        set: {
          finishedAt: sql`coalesce(excluded.finished_at, ${attempts.finishedAt})`,
          lastQuestion: sql`excluded.last_question`,
          lastReviewed: sql`excluded.last_reviewed`,
          score: sql`excluded.score`,
        },
        setWhere: eq(attempts.packageId, targetPkgId),
      });

    attemptsImported += 1;

    if (att.answers.length > 0) {
      const answerValues = att.answers
        .filter((a) => !pkgMeta || a.questionNumber <= pkgMeta.totalQuestions)
        .map((a) => {
          const updatedAt = new Date(a.updatedAt);
          return {
            attemptId: targetAttemptId,
            questionNumber: a.questionNumber,
            choice: a.choice,
            isDoubtful: a.isDoubtful,
            isCorrect: a.isCorrect,
            points: a.points,
            correctChoice: a.correctChoice,
            updatedAt: Number.isNaN(updatedAt.getTime()) ? new Date() : updatedAt,
          };
        });

      // Bagi per 100 baris agar tetap ringan pada HTTP request ke Neon.
      for (let i = 0; i < answerValues.length; i += 100) {
        const chunk = answerValues.slice(i, i + 100);
        await db
          .insert(answers)
          .values(chunk)
          .onConflictDoUpdate({
            target: [answers.attemptId, answers.questionNumber],
            set: {
              choice: sql`excluded.choice`,
              isDoubtful: sql`excluded.is_doubtful`,
              isCorrect: sql`excluded.is_correct`,
              points: sql`excluded.points`,
              correctChoice: sql`excluded.correct_choice`,
              updatedAt: sql`excluded.updated_at`,
            },
            setWhere: sql`excluded.updated_at >= ${answers.updatedAt}`,
          });
        answersImported += chunk.length;
      }
    }
  }

  revalidatePath("/paket");
  revalidatePath("/cadangan");
  return {
    ok: true,
    data: { packagesImported, attemptsImported, answersImported },
  };
}
