import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { answers, attempts, packages } from "@/db/schema";
import { recomputeAndSaveAttemptScore } from "@/lib/queries";
import { getApiSession } from "@/lib/session";
import { syncAttemptPayloadSchema, uuidSchema } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ attemptId: string }> },
) {
  const session = await getApiSession(request.headers);
  if (!session) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const { attemptId } = await context.params;
  const idParsed = uuidSchema.safeParse(attemptId);
  if (!idParsed.success) {
    return NextResponse.json({ error: "ID percobaan tidak valid." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format JSON tidak valid." }, { status: 400 });
  }

  const parsed = syncAttemptPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Payload sinkronisasi tidak valid." },
      { status: 400 },
    );
  }

  // Pastikan percobaan ini benar milik pengguna yang sedang login.
  const [attemptRow] = await db
    .select({
      attemptId: attempts.id,
      finishedAt: attempts.finishedAt,
      category: packages.category,
      totalQuestions: packages.totalQuestions,
    })
    .from(attempts)
    .innerJoin(packages, eq(attempts.packageId, packages.id))
    .where(and(eq(attempts.id, idParsed.data), eq(packages.userId, session.userId)))
    .limit(1);

  if (!attemptRow) {
    return NextResponse.json({ error: "Percobaan tidak ditemukan." }, { status: 404 });
  }

  const { answers: incomingAnswers, meta } = parsed.data;
  let shouldRecomputeScore = false;

  if (incomingAnswers.length > 0) {
    const validRows = incomingAnswers
      .filter((item) => item.questionNumber <= attemptRow.totalQuestions)
      .map((item) => {
        const parsedDate = new Date(item.updatedAt);
        const safeDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
        if (item.isCorrect !== null || item.points !== null) {
          shouldRecomputeScore = true;
        }
        return {
          attemptId: attemptRow.attemptId,
          questionNumber: item.questionNumber,
          choice: item.choice,
          isDoubtful: item.isDoubtful,
          isCorrect: item.isCorrect,
          points: item.points,
          correctChoice: item.correctChoice,
          updatedAt: safeDate,
        };
      });

    if (validRows.length > 0) {
      await db
        .insert(answers)
        .values(validRows)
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
          // Idempoten & aman terhadap urutan request: hanya timpa jika timestamp lebih baru/sama.
          setWhere: sql`excluded.updated_at >= ${answers.updatedAt}`,
        });
    }
  }

  if (meta) {
    const patch: Partial<typeof attempts.$inferInsert> = {};
    if (meta.lastQuestion !== undefined) {
      patch.lastQuestion = Math.min(Math.max(1, meta.lastQuestion), attemptRow.totalQuestions);
    }
    if (meta.lastReviewed !== undefined) {
      patch.lastReviewed = Math.min(Math.max(1, meta.lastReviewed), attemptRow.totalQuestions);
    }
    if (meta.finishedAt !== undefined && meta.finishedAt !== null && !attemptRow.finishedAt) {
      const finishedDate = new Date(meta.finishedAt);
      if (!Number.isNaN(finishedDate.getTime())) {
        patch.finishedAt = finishedDate;
        shouldRecomputeScore = true;
      }
    }

    if (Object.keys(patch).length > 0) {
      await db.update(attempts).set(patch).where(eq(attempts.id, attemptRow.attemptId));
    }
  }

  let updatedScore: number | null = null;
  if (shouldRecomputeScore || attemptRow.finishedAt) {
    updatedScore = await recomputeAndSaveAttemptScore(
      attemptRow.attemptId,
      attemptRow.category,
      attemptRow.totalQuestions,
    );
  }

  return NextResponse.json({
    ok: true,
    syncedCount: incomingAnswers.length,
    score: updatedScore,
    serverTime: new Date().toISOString(),
  });
}
