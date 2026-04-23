import { z } from "zod";

import { SALE_GURU_STAGES } from "@/lib/sale-guru/types";

export const saleGuruStageSchema = z.enum(SALE_GURU_STAGES);

export const saleGuruGenerateRequestSchema = z.object({
  leadId: z.string().uuid(),
  stage: saleGuruStageSchema,
});

export const saleGuruScriptSchema = z.object({
  openingMessage: z.string().min(1),
  spinQuestions: z.object({
    situation: z.array(z.string().min(1)).min(1),
    problem: z.array(z.string().min(1)).min(1),
    implication: z.array(z.string().min(1)).min(1),
    needPayoff: z.array(z.string().min(1)).min(1),
  }),
  objectionHandling: z
    .array(
      z.object({
        objection: z.string().min(1),
        response: z.string().min(1),
        followUpQuestion: z.string().min(1),
      }),
    )
    .min(2)
    .max(3),
  nextSteps: z.array(z.string().min(1)).min(1),
  personalizationNotes: z.array(z.string().min(1)).min(1),
  tone: z.string().min(1),
});

export type SaleGuruGenerateRequest = z.infer<typeof saleGuruGenerateRequestSchema>;
export type SaleGuruScriptSchema = z.infer<typeof saleGuruScriptSchema>;
