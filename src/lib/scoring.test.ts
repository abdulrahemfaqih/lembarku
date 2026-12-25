import { describe, expect, it } from "vitest";
import {
  calculateScoreSummary,
  formatScore,
  getAnswerReviewScore,
  isQuestionReviewed,
} from "./scoring";

describe("calculateScoreSummary", () => {
  it("menghitung skor TWK dengan benar, salah, kosong, dan belum diperiksa", () => {
    const result = calculateScoreSummary("TWK", 5, [
      { questionNumber: 1, choice: "A", isCorrect: true, points: null, correctChoice: null },
      { questionNumber: 2, choice: "B", isCorrect: false, points: null, correctChoice: "D" },
      { questionNumber: 3, choice: "C", isCorrect: null, points: null, correctChoice: null },
      { questionNumber: 4, choice: null, isCorrect: null, points: null, correctChoice: null },
      // nomor 5 tidak ada di array (kosong)
    ]);

    expect(result.score).toBe(5);
    expect(result.maxScore).toBe(25);
    expect(result.correctCount).toBe(1);
    expect(result.wrongCount).toBe(1);
    expect(result.emptyCount).toBe(2);
    expect(result.unreviewedCount).toBe(1);
    expect(result.isProvisional).toBe(true);
    expect(result.wrongNumbers).toEqual([
      { questionNumber: 2, choice: "B", correctChoice: "D" },
    ]);
    expect(result.belowFiveItems).toEqual([]);
  });

  it("menghitung skor TIU final ketika semua nomor terisi sudah diperiksa", () => {
    const result = calculateScoreSummary("TIU", 4, [
      { questionNumber: 1, choice: "E", isCorrect: true, points: null },
      { questionNumber: 2, choice: "A", isCorrect: true, points: null },
      { questionNumber: 3, choice: "D", isCorrect: false, points: null },
      { questionNumber: 4, choice: null, isCorrect: false, points: null },
    ]);

    expect(result.score).toBe(10);
    expect(result.correctCount).toBe(2);
    expect(result.wrongCount).toBe(1);
    expect(result.emptyCount).toBe(1);
    expect(result.unreviewedCount).toBe(0);
    expect(result.isProvisional).toBe(false);
    expect(result.wrongNumbers).toEqual([
      { questionNumber: 3, choice: "D", correctChoice: null },
    ]);
  });

  it("menghitung skor TKP dan mendaftar nomor dengan poin di bawah 5 termasuk kosong", () => {
    const result = calculateScoreSummary("TKP", 5, [
      { questionNumber: 1, choice: "A", isCorrect: null, points: 5 },
      { questionNumber: 2, choice: "B", isCorrect: null, points: 4 },
      { questionNumber: 3, choice: "C", isCorrect: null, points: 2 },
      { questionNumber: 4, choice: "D", isCorrect: null, points: null },
      // nomor 5 kosong -> otomatis 0 dan masuk daftar di bawah 5
    ]);

    expect(result.score).toBe(11);
    expect(result.maxScore).toBe(25);
    expect(result.correctCount).toBe(1);
    expect(result.wrongCount).toBe(2);
    expect(result.emptyCount).toBe(1);
    expect(result.unreviewedCount).toBe(1);
    expect(result.isProvisional).toBe(true);
    expect(result.belowFiveItems).toEqual([
      { questionNumber: 2, choice: "B", points: 4 },
      { questionNumber: 3, choice: "C", points: 2 },
      { questionNumber: 5, choice: null, points: 0 },
    ]);
  });

  it("mengabaikan poin TKP di luar rentang 1-5", () => {
    const result = calculateScoreSummary("TKP", 2, [
      { questionNumber: 1, choice: "A", isCorrect: null, points: 6 },
      { questionNumber: 2, choice: "B", isCorrect: null, points: 0 },
    ]);

    expect(result.score).toBe(0);
    expect(result.unreviewedCount).toBe(2);
    expect(result.isProvisional).toBe(true);
  });

  it("mengabaikan nomor soal di luar rentang paket", () => {
    const result = calculateScoreSummary("TWK", 2, [
      { questionNumber: 0, choice: "A", isCorrect: true, points: null },
      { questionNumber: 1, choice: "A", isCorrect: true, points: null },
      { questionNumber: 3, choice: "B", isCorrect: true, points: null },
    ]);

    expect(result.score).toBe(5);
    expect(result.correctCount).toBe(1);
    expect(result.emptyCount).toBe(1);
    expect(result.unreviewedCount).toBe(0);
  });

  it("menangani paket kosong tanpa jawaban sama sekali", () => {
    const result = calculateScoreSummary("TWK", 3, []);

    expect(result.score).toBe(0);
    expect(result.emptyCount).toBe(3);
    expect(result.unreviewedCount).toBe(0);
    expect(result.isProvisional).toBe(false);
  });

  it("memformat skor dan membantu status review per nomor", () => {
    expect(formatScore(15, 25)).toBe("15 / 25");
    expect(isQuestionReviewed("TWK", undefined)).toBe(true);
    expect(
      isQuestionReviewed("TWK", { questionNumber: 1, choice: "A", isCorrect: null, points: null }),
    ).toBe(false);
    expect(
      isQuestionReviewed("TKP", { questionNumber: 1, choice: "A", isCorrect: null, points: 3 }),
    ).toBe(true);
    expect(
      getAnswerReviewScore("TWK", { questionNumber: 1, choice: "A", isCorrect: true, points: null }),
    ).toBe(5);
    expect(
      getAnswerReviewScore("TKP", { questionNumber: 1, choice: "A", isCorrect: null, points: 4 }),
    ).toBe(4);
    expect(getAnswerReviewScore("TIU", undefined)).toBe(0);
  });
});
