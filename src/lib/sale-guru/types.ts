import type { Lead } from "@/lib/leads/types";

export const SALE_GURU_STAGES = [
  "Tiếp cận",
  "Chăm sóc",
  "Xử lý từ chối",
  "Tư vấn",
  "Chốt",
] as const;

export type SaleGuruStage = (typeof SALE_GURU_STAGES)[number];

export type SaleGuruInputSnapshot = Pick<
  Lead,
  | "id"
  | "name"
  | "company"
  | "phone"
  | "email"
  | "problem"
  | "currentState"
  | "notes"
  | "status"
  | "lastContactAt"
  | "expectedCloseDate"
  | "ownerId"
  | "ownerName"
> & {
  selectedStage: SaleGuruStage;
};

export type SaleGuruScript = {
  openingMessage: string;
  spinQuestions: {
    situation: string[];
    problem: string[];
    implication: string[];
    needPayoff: string[];
  };
  objectionHandling: {
    objection: string;
    response: string;
    followUpQuestion: string;
  }[];
  nextSteps: string[];
  personalizationNotes: string[];
  tone: string;
};

export type SaleGuruPrompt = {
  system: string;
  user: string;
};

export type SaleGuruGeneration = {
  id: string;
  leadId: string;
  stage: SaleGuruStage;
  promptVersion: string;
  inputSnapshot: SaleGuruInputSnapshot;
  outputScript: SaleGuruScript;
  model: string;
  provider: string;
  createdBy: string;
  createdAt: string;
};
