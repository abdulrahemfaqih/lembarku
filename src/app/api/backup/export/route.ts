import { asc, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { answers, attempts, packages } from "@/db/schema";
import { formatBackupFilename } from "@/lib/format";
import { getApiSession } from "@/lib/session";

export async function GET(request: Request) {
  const session = await getApiSession(request.headers);
  if (!session) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const pkgRows = await db
    .select({
      id: packages.id,
      category: packages.category,
      topic: packages.topic,
      number: packages.number,
      totalQuestions: packages.totalQuestions,
      createdAt: packages.createdAt,
    })
    .from(packages)
    .where(eq(packages.userId, session.userId))
    .orderBy(asc(packages.createdAt));

  const pkgIds = pkgRows.map((p) => p.id);

  const attemptRows =
    pkgIds.length > 0
      ? await db
          .select({
            id: attempts.id,
            packageId: attempts.packageId,
            startedAt: attempts.startedAt,
            finishedAt: attempts.finishedAt,
            lastQuestion: attempts.lastQuestion,
            lastReviewed: attempts.lastReviewed,
            score: attempts.score,
          })
          .from(attempts)
          .where(inArray(attempts.packageId, pkgIds))
          .orderBy(asc(attempts.startedAt))
      : [];

  const attemptIds = attemptRows.map((a) => a.id);

  const answerRows =
    attemptIds.length > 0
      ? await db
          .select({
            attemptId: answers.attemptId,
            questionNumber: answers.questionNumber,
            choice: answers.choice,
            isDoubtful: answers.isDoubtful,
            isCorrect: answers.isCorrect,
            points: answers.points,
            correctChoice: answers.correctChoice,
            updatedAt: answers.updatedAt,
          })
          .from(answers)
          .where(inArray(answers.attemptId, attemptIds))
          .orderBy(asc(answers.questionNumber))
      : [];

  const answersByAttempt = new Map<string, typeof answerRows>();
  for (const row of answerRows) {
    const list = answersByAttempt.get(row.attemptId);
    if (list) {
      list.push(row);
    } else {
      answersByAttempt.set(row.attemptId, [row]);
    }
  }

  const payload = {
    app: "lembar" as const,
    version: 1 as const,
    exportedAt: new Date().toISOString(),
    packages: pkgRows.map((p) => ({
      id: p.id,
      category: p.category,
      topic: p.topic,
      number: p.number,
      totalQuestions: p.totalQuestions,
      createdAt: p.createdAt.toISOString(),
    })),
    attempts: attemptRows.map((a) => ({
      id: a.id,
      packageId: a.packageId,
      startedAt: a.startedAt.toISOString(),
      finishedAt: a.finishedAt ? a.finishedAt.toISOString() : null,
      lastQuestion: a.lastQuestion,
      lastReviewed: a.lastReviewed,
      score: a.score,
      answers: (answersByAttempt.get(a.id) ?? []).map((ans) => ({
        questionNumber: ans.questionNumber,
        choice: ans.choice,
        isDoubtful: ans.isDoubtful,
        isCorrect: ans.isCorrect,
        points: ans.points,
        correctChoice: ans.correctChoice,
        updatedAt: ans.updatedAt.toISOString(),
      })),
    })),
  };

  const filename = formatBackupFilename();

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
