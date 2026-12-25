import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { answers, attempts, packages } from "@/db/schema";
import type { Category, Choice } from "@/lib/constants";
import { calculateScoreSummary } from "@/lib/scoring";

export interface PackageListItem {
  id: string;
  category: Category;
  topic: string;
  number: number;
  totalQuestions: number;
  createdAt: string;
  attemptCount: number;
  latestAttempt: {
    id: string;
    startedAt: string;
    finishedAt: string | null;
    score: number | null;
    lastQuestion: number;
    filledCount: number;
    unreviewedCount: number;
  } | null;
}

export interface HomeDashboardData {
  packages: PackageListItem[];
  stats: {
    totalAnsweredQuestions: number;
    completedPackages: number;
    averageScore: number | null;
  };
  continueItem: {
    attemptId: string;
    packageId: string;
    category: Category;
    topic: string;
    number: number;
    totalQuestions: number;
    lastQuestion: number;
    filledCount: number;
    mode: "practice" | "review";
    unreviewedCount: number;
  } | null;
}

export async function getPackagesForUser(userId: string): Promise<PackageListItem[]> {
  const data = await getHomeDashboardForUser(userId);
  return data.packages;
}

export async function getHomeDashboardForUser(userId: string): Promise<HomeDashboardData> {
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
    .where(eq(packages.userId, userId))
    .orderBy(desc(packages.createdAt));

  if (pkgRows.length === 0) {
    return {
      packages: [],
      stats: {
        totalAnsweredQuestions: 0,
        completedPackages: 0,
        averageScore: null,
      },
      continueItem: null,
    };
  }

  const pkgIds = pkgRows.map((p) => p.id);
  const pkgById = new Map(pkgRows.map((p) => [p.id, p]));

  // Ambil seluruh percobaan milik pengguna dalam satu query.
  const attemptRows = await db
    .select({
      id: attempts.id,
      packageId: attempts.packageId,
      startedAt: attempts.startedAt,
      finishedAt: attempts.finishedAt,
      score: attempts.score,
      lastQuestion: attempts.lastQuestion,
    })
    .from(attempts)
    .where(inArray(attempts.packageId, pkgIds))
    .orderBy(desc(attempts.startedAt));

  const countByPkg = new Map<string, number>();
  const latestByPkg = new Map<string, (typeof attemptRows)[number]>();
  const completedPkgIds = new Set<string>();
  const finishedScores: number[] = [];

  for (const row of attemptRows) {
    countByPkg.set(row.packageId, (countByPkg.get(row.packageId) ?? 0) + 1);
    if (!latestByPkg.has(row.packageId)) {
      latestByPkg.set(row.packageId, row);
    }
    if (row.finishedAt) {
      completedPkgIds.add(row.packageId);
      if (row.score !== null) {
        finishedScores.push(row.score);
      }
    }
  }

  const filledCountByAttempt = new Map<string, number>();
  const reviewedCountByAttempt = new Map<string, number>();
  let totalAnsweredQuestions = 0;

  if (attemptRows.length > 0) {
    const allAttemptIds = attemptRows.map((a) => a.id);
    const statRows = await db
      .select({
        attemptId: answers.attemptId,
        filled: sql<number>`count(*) filter (where ${answers.choice} is not null)::int`,
        reviewedTk: sql<number>`count(*) filter (where ${answers.choice} is not null and ${answers.isCorrect} is not null)::int`,
        reviewedTkp: sql<number>`count(*) filter (where ${answers.choice} is not null and ${answers.points} between 1 and 5)::int`,
      })
      .from(answers)
      .where(inArray(answers.attemptId, allAttemptIds))
      .groupBy(answers.attemptId);

    const attemptPkgMap = new Map(attemptRows.map((a) => [a.id, a.packageId]));

    for (const st of statRows) {
      filledCountByAttempt.set(st.attemptId, st.filled);
      totalAnsweredQuestions += st.filled;
      const pkgId = attemptPkgMap.get(st.attemptId);
      const pkg = pkgId ? pkgById.get(pkgId) : undefined;
      reviewedCountByAttempt.set(
        st.attemptId,
        pkg?.category === "TKP" ? st.reviewedTkp : st.reviewedTk,
      );
    }
  }

  const packageItems: PackageListItem[] = pkgRows.map((pkg) => {
    const latest = latestByPkg.get(pkg.id) ?? null;
    const filled = latest ? (filledCountByAttempt.get(latest.id) ?? 0) : 0;
    const reviewed = latest ? (reviewedCountByAttempt.get(latest.id) ?? 0) : 0;
    const unreviewedCount = latest?.finishedAt ? Math.max(0, filled - reviewed) : 0;

    return {
      id: pkg.id,
      category: pkg.category,
      topic: pkg.topic,
      number: pkg.number,
      totalQuestions: pkg.totalQuestions,
      createdAt: pkg.createdAt.toISOString(),
      attemptCount: countByPkg.get(pkg.id) ?? 0,
      latestAttempt: latest
        ? {
            id: latest.id,
            startedAt: latest.startedAt.toISOString(),
            finishedAt: latest.finishedAt ? latest.finishedAt.toISOString() : null,
            score: latest.score,
            lastQuestion: latest.lastQuestion,
            filledCount: filled,
            unreviewedCount,
          }
        : null,
    };
  });

  // Pilih percobaan untuk panel utama "Lanjutkan": prioritaskan yang sedang dikerjakan.
  let continueItem: HomeDashboardData["continueItem"] = null;
  const ongoingAttempt = attemptRows.find((a) => !a.finishedAt);
  if (ongoingAttempt) {
    const pkg = pkgById.get(ongoingAttempt.packageId);
    if (pkg) {
      continueItem = {
        attemptId: ongoingAttempt.id,
        packageId: pkg.id,
        category: pkg.category,
        topic: pkg.topic,
        number: pkg.number,
        totalQuestions: pkg.totalQuestions,
        lastQuestion: ongoingAttempt.lastQuestion,
        filledCount: filledCountByAttempt.get(ongoingAttempt.id) ?? 0,
        mode: "practice",
        unreviewedCount: 0,
      };
    }
  } else {
    // Jika tidak ada yang sedang dikerjakan, pilih percobaan selesai yang masih perlu review.
    const needsReviewAttempt = attemptRows.find((a) => {
      if (!a.finishedAt) return false;
      const filled = filledCountByAttempt.get(a.id) ?? 0;
      const reviewed = reviewedCountByAttempt.get(a.id) ?? 0;
      return filled - reviewed > 0;
    });
    if (needsReviewAttempt) {
      const pkg = pkgById.get(needsReviewAttempt.packageId);
      if (pkg) {
        const filled = filledCountByAttempt.get(needsReviewAttempt.id) ?? 0;
        const reviewed = reviewedCountByAttempt.get(needsReviewAttempt.id) ?? 0;
        continueItem = {
          attemptId: needsReviewAttempt.id,
          packageId: pkg.id,
          category: pkg.category,
          topic: pkg.topic,
          number: pkg.number,
          totalQuestions: pkg.totalQuestions,
          lastQuestion: needsReviewAttempt.lastQuestion,
          filledCount: filled,
          mode: "review",
          unreviewedCount: Math.max(0, filled - reviewed),
        };
      }
    }
  }

  const averageScore =
    finishedScores.length > 0
      ? Math.round(
          finishedScores.reduce((sum, score) => sum + score, 0) / finishedScores.length,
        )
      : null;

  return {
    packages: packageItems,
    stats: {
      totalAnsweredQuestions,
      completedPackages: completedPkgIds.size,
      averageScore,
    },
    continueItem,
  };
}

export interface RecentAttemptHistoryItem {
  id: string;
  packageId: string;
  category: Category;
  topic: string;
  number: number;
  totalQuestions: number;
  startedAt: string;
  finishedAt: string | null;
  score: number | null;
  filledCount: number;
  unreviewedCount: number;
}

export async function getAllAttemptsForUser(
  userId: string,
): Promise<RecentAttemptHistoryItem[]> {
  const rows = await db
    .select({
      id: attempts.id,
      packageId: attempts.packageId,
      startedAt: attempts.startedAt,
      finishedAt: attempts.finishedAt,
      score: attempts.score,
      category: packages.category,
      topic: packages.topic,
      number: packages.number,
      totalQuestions: packages.totalQuestions,
    })
    .from(attempts)
    .innerJoin(packages, eq(attempts.packageId, packages.id))
    .where(eq(packages.userId, userId))
    .orderBy(desc(attempts.startedAt))
    .limit(50);

  if (rows.length === 0) return [];

  const attemptIds = rows.map((r) => r.id);
  const statRows = await db
    .select({
      attemptId: answers.attemptId,
      filled: sql<number>`count(*) filter (where ${answers.choice} is not null)::int`,
      reviewedTk: sql<number>`count(*) filter (where ${answers.choice} is not null and ${answers.isCorrect} is not null)::int`,
      reviewedTkp: sql<number>`count(*) filter (where ${answers.choice} is not null and ${answers.points} between 1 and 5)::int`,
    })
    .from(answers)
    .where(inArray(answers.attemptId, attemptIds))
    .groupBy(answers.attemptId);

  const statMap = new Map(statRows.map((s) => [s.attemptId, s]));

  return rows.map((r) => {
    const st = statMap.get(r.id);
    const filled = st?.filled ?? 0;
    const reviewed = r.category === "TKP" ? (st?.reviewedTkp ?? 0) : (st?.reviewedTk ?? 0);
    return {
      id: r.id,
      packageId: r.packageId,
      category: r.category,
      topic: r.topic,
      number: r.number,
      totalQuestions: r.totalQuestions,
      startedAt: r.startedAt.toISOString(),
      finishedAt: r.finishedAt ? r.finishedAt.toISOString() : null,
      score: r.score,
      filledCount: filled,
      unreviewedCount: r.finishedAt ? Math.max(0, filled - reviewed) : 0,
    };
  });
}

export interface PackageDetailData {
  pkg: {
    id: string;
    category: Category;
    topic: string;
    number: number;
    totalQuestions: number;
    createdAt: string;
  };
  attempts: Array<{
    id: string;
    startedAt: string;
    finishedAt: string | null;
    lastQuestion: number;
    lastReviewed: number;
    score: number | null;
    filledCount: number;
    unreviewedCount: number;
    isProvisional: boolean;
  }>;
}

export async function getPackageDetailForUser(
  userId: string,
  packageId: string,
): Promise<PackageDetailData | null> {
  const [pkg] = await db
    .select({
      id: packages.id,
      category: packages.category,
      topic: packages.topic,
      number: packages.number,
      totalQuestions: packages.totalQuestions,
      createdAt: packages.createdAt,
    })
    .from(packages)
    .where(and(eq(packages.id, packageId), eq(packages.userId, userId)))
    .limit(1);

  if (!pkg) return null;

  const attemptRows = await db
    .select({
      id: attempts.id,
      startedAt: attempts.startedAt,
      finishedAt: attempts.finishedAt,
      lastQuestion: attempts.lastQuestion,
      lastReviewed: attempts.lastReviewed,
      score: attempts.score,
    })
    .from(attempts)
    .where(eq(attempts.packageId, pkg.id))
    .orderBy(desc(attempts.startedAt));

  const statsMap = new Map<string, { filled: number; reviewed: number }>();

  if (attemptRows.length > 0) {
    const attemptIds = attemptRows.map((a) => a.id);
    const statRows = await db
      .select({
        attemptId: answers.attemptId,
        filled: sql<number>`count(*) filter (where ${answers.choice} is not null)::int`,
        reviewed:
          pkg.category === "TKP"
            ? sql<number>`count(*) filter (where ${answers.choice} is not null and ${answers.points} between 1 and 5)::int`
            : sql<number>`count(*) filter (where ${answers.choice} is not null and ${answers.isCorrect} is not null)::int`,
      })
      .from(answers)
      .where(inArray(answers.attemptId, attemptIds))
      .groupBy(answers.attemptId);

    for (const row of statRows) {
      statsMap.set(row.attemptId, { filled: row.filled, reviewed: row.reviewed });
    }
  }

  return {
    pkg: {
      ...pkg,
      createdAt: pkg.createdAt.toISOString(),
    },
    attempts: attemptRows.map((a) => {
      const stat = statsMap.get(a.id) ?? { filled: 0, reviewed: 0 };
      const unreviewedCount = Math.max(0, stat.filled - stat.reviewed);
      return {
        id: a.id,
        startedAt: a.startedAt.toISOString(),
        finishedAt: a.finishedAt ? a.finishedAt.toISOString() : null,
        lastQuestion: a.lastQuestion,
        lastReviewed: a.lastReviewed,
        score: a.score,
        filledCount: stat.filled,
        unreviewedCount,
        isProvisional: Boolean(a.finishedAt) && unreviewedCount > 0,
      };
    }),
  };
}

export interface AttemptWorkspaceData {
  attempt: {
    id: string;
    packageId: string;
    startedAt: string;
    finishedAt: string | null;
    lastQuestion: number;
    lastReviewed: number;
    score: number | null;
  };
  pkg: {
    id: string;
    category: Category;
    topic: string;
    number: number;
    totalQuestions: number;
  };
  answers: Array<{
    questionNumber: number;
    choice: Choice | null;
    isDoubtful: boolean;
    isCorrect: boolean | null;
    points: number | null;
    correctChoice: Choice | null;
    updatedAt: string;
  }>;
}

export async function getAttemptWorkspaceForUser(
  userId: string,
  attemptId: string,
): Promise<AttemptWorkspaceData | null> {
  const [row] = await db
    .select({
      attemptId: attempts.id,
      packageId: attempts.packageId,
      startedAt: attempts.startedAt,
      finishedAt: attempts.finishedAt,
      lastQuestion: attempts.lastQuestion,
      lastReviewed: attempts.lastReviewed,
      score: attempts.score,
      category: packages.category,
      topic: packages.topic,
      number: packages.number,
      totalQuestions: packages.totalQuestions,
    })
    .from(attempts)
    .innerJoin(packages, eq(attempts.packageId, packages.id))
    .where(and(eq(attempts.id, attemptId), eq(packages.userId, userId)))
    .limit(1);

  if (!row) return null;

  const answerRows = await db
    .select({
      questionNumber: answers.questionNumber,
      choice: answers.choice,
      isDoubtful: answers.isDoubtful,
      isCorrect: answers.isCorrect,
      points: answers.points,
      correctChoice: answers.correctChoice,
      updatedAt: answers.updatedAt,
    })
    .from(answers)
    .where(eq(answers.attemptId, row.attemptId));

  return {
    attempt: {
      id: row.attemptId,
      packageId: row.packageId,
      startedAt: row.startedAt.toISOString(),
      finishedAt: row.finishedAt ? row.finishedAt.toISOString() : null,
      lastQuestion: row.lastQuestion,
      lastReviewed: row.lastReviewed,
      score: row.score,
    },
    pkg: {
      id: row.packageId,
      category: row.category,
      topic: row.topic,
      number: row.number,
      totalQuestions: row.totalQuestions,
    },
    answers: answerRows.map((a) => ({
      questionNumber: a.questionNumber,
      choice: a.choice,
      isDoubtful: a.isDoubtful,
      isCorrect: a.isCorrect,
      points: a.points,
      correctChoice: a.correctChoice,
      updatedAt: a.updatedAt.toISOString(),
    })),
  };
}

export async function recomputeAndSaveAttemptScore(
  attemptId: string,
  category: Category,
  totalQuestions: number,
): Promise<number> {
  const rows = await db
    .select({
      questionNumber: answers.questionNumber,
      choice: answers.choice,
      isCorrect: answers.isCorrect,
      points: answers.points,
      correctChoice: answers.correctChoice,
    })
    .from(answers)
    .where(eq(answers.attemptId, attemptId));

  const summary = calculateScoreSummary(category, totalQuestions, rows);
  await db
    .update(attempts)
    .set({ score: summary.score })
    .where(eq(attempts.id, attemptId));

  return summary.score;
}
