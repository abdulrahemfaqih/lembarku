import type { Category, Choice } from "./constants";

export interface ScoreableAnswer {
  questionNumber: number;
  choice: Choice | null;
  isDoubtful?: boolean;
  isCorrect: boolean | null;
  points: number | null;
  correctChoice?: Choice | null;
}

export interface WrongItem {
  questionNumber: number;
  choice: Choice | null;
  correctChoice: Choice | null;
}

export interface BelowFiveItem {
  questionNumber: number;
  choice: Choice | null;
  points: number | null;
}

export interface ScoreSummary {
  category: Category;
  totalQuestions: number;
  maxScore: number;
  score: number;
  correctCount: number;
  wrongCount: number;
  emptyCount: number;
  unreviewedCount: number;
  isProvisional: boolean;
  wrongNumbers: WrongItem[];
  belowFiveItems: BelowFiveItem[];
}

export function isQuestionReviewed(
  category: Category,
  answer: ScoreableAnswer | undefined,
): boolean {
  if (!answer || answer.choice === null) {
    // Nomor kosong otomatis bernilai 0, tidak perlu diperiksa manual.
    return true;
  }
  if (category === "TKP") {
    return (
      typeof answer.points === "number" &&
      Number.isInteger(answer.points) &&
      answer.points >= 1 &&
      answer.points <= 5
    );
  }
  return typeof answer.isCorrect === "boolean";
}

export function calculateScoreSummary(
  category: Category,
  totalQuestions: number,
  answers: readonly ScoreableAnswer[],
): ScoreSummary {
  const safeTotal = Math.max(0, Math.floor(totalQuestions));
  const byNumber = new Map<number, ScoreableAnswer>();

  for (const ans of answers) {
    if (ans.questionNumber >= 1 && ans.questionNumber <= safeTotal) {
      byNumber.set(ans.questionNumber, ans);
    }
  }

  let score = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let emptyCount = 0;
  let unreviewedCount = 0;
  const wrongNumbers: WrongItem[] = [];
  const belowFiveItems: BelowFiveItem[] = [];

  for (let n = 1; n <= safeTotal; n++) {
    const ans = byNumber.get(n);

    if (!ans || ans.choice === null) {
      emptyCount += 1;
      if (category === "TKP") {
        belowFiveItems.push({
          questionNumber: n,
          choice: null,
          points: 0,
        });
      }
      continue;
    }

    if (category === "TKP") {
      const pts =
        typeof ans.points === "number" &&
        Number.isInteger(ans.points) &&
        ans.points >= 1 &&
        ans.points <= 5
          ? ans.points
          : null;

      if (pts === null) {
        unreviewedCount += 1;
      } else {
        score += pts;
        if (pts === 5) {
          correctCount += 1;
        } else {
          wrongCount += 1;
          belowFiveItems.push({
            questionNumber: n,
            choice: ans.choice,
            points: pts,
          });
        }
      }
    } else {
      if (ans.isCorrect === true) {
        score += 5;
        correctCount += 1;
      } else if (ans.isCorrect === false) {
        wrongCount += 1;
        wrongNumbers.push({
          questionNumber: n,
          choice: ans.choice,
          correctChoice: ans.correctChoice ?? null,
        });
      } else {
        unreviewedCount += 1;
      }
    }
  }

  return {
    category,
    totalQuestions: safeTotal,
    maxScore: safeTotal * 5,
    score,
    correctCount,
    wrongCount,
    emptyCount,
    unreviewedCount,
    isProvisional: unreviewedCount > 0,
    wrongNumbers,
    belowFiveItems,
  };
}

export function formatScore(score: number, maxScore: number): string {
  return `${score} / ${maxScore}`;
}

export function getAnswerReviewScore(
  category: Category,
  answer: ScoreableAnswer | undefined,
): number | null {
  if (!answer || answer.choice === null) return 0;
  if (category === "TKP") {
    if (
      typeof answer.points === "number" &&
      Number.isInteger(answer.points) &&
      answer.points >= 1 &&
      answer.points <= 5
    ) {
      return answer.points;
    }
    return null;
  }
  if (answer.isCorrect === true) return 5;
  if (answer.isCorrect === false) return 0;
  return null;
}
