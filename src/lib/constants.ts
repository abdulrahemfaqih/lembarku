export const CATEGORIES = ["TWK", "TIU", "TKP"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CHOICES = ["A", "B", "C", "D", "E"] as const;
export type Choice = (typeof CHOICES)[number];

export const TKP_POINTS = [1, 2, 3, 4, 5] as const;
export type TkpPoint = (typeof TKP_POINTS)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  TWK: "TWK (Tes Wawasan Kebangsaan)",
  TIU: "TIU (Tes Intelegensia Umum)",
  TKP: "TKP (Tes Karakteristik Pribadi)",
};

export const CATEGORY_SHORT_LABELS: Record<Category, string> = {
  TWK: "TWK",
  TIU: "TIU",
  TKP: "TKP",
};

export const MAX_QUESTIONS = 500;
export const MIN_QUESTIONS = 1;
export const SYNC_DEBOUNCE_MS = 2000;
export const GRID_CHUNK_THRESHOLD = 25;
export const GRID_CHUNK_SIZE = 25;
