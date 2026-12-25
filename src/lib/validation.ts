import { z } from "zod";
import { CATEGORIES, CHOICES, MAX_QUESTIONS, MIN_QUESTIONS } from "./constants";

export const categorySchema = z.enum(CATEGORIES);
export const choiceSchema = z.enum(CHOICES);
export const nullableChoiceSchema = choiceSchema.nullable();

export const packageInputSchema = z.object({
  category: categorySchema,
  topic: z
    .string()
    .trim()
    .min(1, "Materi wajib diisi.")
    .max(80, "Materi maksimal 80 karakter."),
  number: z.coerce
    .number()
    .int("Nomor paket harus berupa bilangan bulat.")
    .min(1, "Nomor paket minimal 1.")
    .max(9999, "Nomor paket maksimal 9999."),
  totalQuestions: z.coerce
    .number()
    .int("Jumlah soal harus berupa bilangan bulat.")
    .min(MIN_QUESTIONS, `Jumlah soal minimal ${MIN_QUESTIONS}.`)
    .max(MAX_QUESTIONS, `Jumlah soal maksimal ${MAX_QUESTIONS}.`),
});

export type PackageInput = z.infer<typeof packageInputSchema>;

export const uuidSchema = z.string().min(1).max(128);

export const syncAnswerItemSchema = z.object({
  questionNumber: z.number().int().min(1).max(MAX_QUESTIONS),
  choice: nullableChoiceSchema,
  isDoubtful: z.boolean(),
  isCorrect: z.boolean().nullable(),
  points: z.number().int().min(1).max(5).nullable(),
  correctChoice: nullableChoiceSchema,
  updatedAt: z.string().datetime({ offset: true }).or(z.string().min(10).max(40)),
});

export const syncAttemptPayloadSchema = z.object({
  answers: z.array(syncAnswerItemSchema).max(MAX_QUESTIONS).default([]),
  meta: z
    .object({
      lastQuestion: z.number().int().min(1).max(MAX_QUESTIONS).optional(),
      lastReviewed: z.number().int().min(1).max(MAX_QUESTIONS).optional(),
      finishedAt: z.string().datetime({ offset: true }).nullable().optional(),
    })
    .optional(),
});

export type SyncAnswerItem = z.infer<typeof syncAnswerItemSchema>;
export type SyncAttemptPayload = z.infer<typeof syncAttemptPayloadSchema>;

const backupAnswerSchema = z.object({
  questionNumber: z.number().int().min(1).max(MAX_QUESTIONS),
  choice: nullableChoiceSchema,
  isDoubtful: z.boolean().default(false),
  isCorrect: z.boolean().nullable().default(null),
  points: z.number().int().min(1).max(5).nullable().default(null),
  correctChoice: nullableChoiceSchema.default(null),
  updatedAt: z.string().min(10).max(40),
});

const backupAttemptSchema = z.object({
  id: z.string().min(1).max(128),
  packageId: z.string().min(1).max(128),
  startedAt: z.string().min(10).max(40),
  finishedAt: z.string().min(10).max(40).nullable().default(null),
  lastQuestion: z.number().int().min(1).max(MAX_QUESTIONS).default(1),
  lastReviewed: z.number().int().min(1).max(MAX_QUESTIONS).default(1),
  score: z.number().int().min(0).max(MAX_QUESTIONS * 5).nullable().default(null),
  answers: z.array(backupAnswerSchema).max(MAX_QUESTIONS).default([]),
});

const backupPackageSchema = z.object({
  id: z.string().min(1).max(128),
  category: categorySchema,
  topic: z.string().trim().min(1).max(80),
  number: z.number().int().min(1).max(9999),
  totalQuestions: z.number().int().min(MIN_QUESTIONS).max(MAX_QUESTIONS),
  createdAt: z.string().min(10).max(40),
});

export const backupFileSchema = z.object({
  app: z.literal("lembar"),
  version: z.literal(1),
  exportedAt: z.string().min(10).max(40),
  packages: z.array(backupPackageSchema).max(2000),
  attempts: z.array(backupAttemptSchema).max(10000),
});

export type BackupFile = z.infer<typeof backupFileSchema>;
