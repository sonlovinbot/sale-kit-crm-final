import { saleGuruScriptSchema } from "./schema";
import type { SaleGuruPrompt, SaleGuruScript } from "./types";
import { getGeminiEnv } from "../supabase/env";

export const GEMINI_MODEL = "gemini-3.1-flash-lite-preview";

type GeminiResponse = {
  modelVersion?: string;
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
};

const saleGuruScriptJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    openingMessage: { type: "string" },
    spinQuestions: {
      type: "object",
      additionalProperties: false,
      properties: {
        situation: { type: "array", items: { type: "string" }, minItems: 1 },
        problem: { type: "array", items: { type: "string" }, minItems: 1 },
        implication: { type: "array", items: { type: "string" }, minItems: 1 },
        needPayoff: { type: "array", items: { type: "string" }, minItems: 1 },
      },
      required: ["situation", "problem", "implication", "needPayoff"],
    },
    objectionHandling: {
      type: "array",
      minItems: 2,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          objection: { type: "string" },
          response: { type: "string" },
          followUpQuestion: { type: "string" },
        },
        required: ["objection", "response", "followUpQuestion"],
      },
    },
    nextSteps: { type: "array", items: { type: "string" }, minItems: 1 },
    personalizationNotes: { type: "array", items: { type: "string" }, minItems: 1 },
    tone: { type: "string" },
  },
  required: [
    "openingMessage",
    "spinQuestions",
    "objectionHandling",
    "nextSteps",
    "personalizationNotes",
    "tone",
  ],
};

export class SaleGuruOutputFormatError extends Error {
  name = "SaleGuruOutputFormatError";
}

function parseModelOutput(content: string): SaleGuruScript {
  try {
    return saleGuruScriptSchema.parse(JSON.parse(content)) as SaleGuruScript;
  } catch (error) {
    throw new SaleGuruOutputFormatError(
      error instanceof Error
        ? error.message
        : "Gemini returned malformed script output",
    );
  }
}

function extractGeminiText(payload: GeminiResponse) {
  const text = payload.candidates?.[0]?.content?.parts
    ?.map((part) => part.text)
    .filter((part): part is string => Boolean(part))
    .join("\n")
    .trim();

  if (!text) {
    throw new Error("Gemini response did not include text content");
  }

  return text;
}

export async function generateSaleGuruScript(prompt: SaleGuruPrompt) {
  const { geminiApiKey } = getGeminiEnv();

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": geminiApiKey,
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: prompt.system }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: prompt.user }],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: saleGuruScriptJsonSchema,
        },
      }),
    },
  );

  if (!response.ok) {
    throw new Error(`Gemini request failed with status ${response.status}`);
  }

  const payload = (await response.json()) as GeminiResponse;

  return {
    model: payload.modelVersion ?? GEMINI_MODEL,
    script: parseModelOutput(extractGeminiText(payload)),
  };
}
