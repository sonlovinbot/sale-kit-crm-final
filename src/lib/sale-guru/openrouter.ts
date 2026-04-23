import { getOpenRouterEnv } from "@/lib/supabase/env";
import { saleGuruScriptSchema } from "@/lib/sale-guru/schema";
import type { SaleGuruPrompt, SaleGuruScript } from "@/lib/sale-guru/types";

type OpenRouterResponse = {
  model?: string;
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

export class SaleGuruOutputFormatError extends Error {}

function parseModelOutput(content: string): SaleGuruScript {
  try {
    return saleGuruScriptSchema.parse(JSON.parse(content)) as SaleGuruScript;
  } catch (error) {
    throw new SaleGuruOutputFormatError(
      error instanceof Error
        ? error.message
        : "OpenRouter returned malformed script output",
    );
  }
}

export async function generateSaleGuruScript(prompt: SaleGuruPrompt) {
  const { openRouterApiKey, openRouterModel } = getOpenRouterEnv();

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openRouterApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: openRouterModel,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenRouter request failed with status ${response.status}`);
  }

  const payload = (await response.json()) as OpenRouterResponse;
  const content = payload.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("OpenRouter response did not include message content");
  }

  return {
    model: payload.model ?? openRouterModel,
    script: parseModelOutput(content),
  };
}
