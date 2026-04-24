import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { saleGuruScriptSchema, saleGuruStageSchema } from "@/lib/sale-guru/schema";
import type {
  SaleGuruGeneration,
  SaleGuruInputSnapshot,
  SaleGuruScript,
  SaleGuruStage,
} from "@/lib/sale-guru/types";

type GenerationRow = Database["public"]["Tables"]["ai_script_generations"]["Row"];

function throwIfError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message);
  }
}

function parseInputSnapshot(snapshot: GenerationRow["input_snapshot"]) {
  return snapshot as SaleGuruInputSnapshot;
}

function parseOutputScript(script: GenerationRow["output_script"]): SaleGuruScript {
  return saleGuruScriptSchema.parse(script) as SaleGuruScript;
}

export function mapGenerationRowToGeneration(
  row: GenerationRow,
): SaleGuruGeneration {
  return {
    id: row.id,
    leadId: row.lead_id,
    stage: saleGuruStageSchema.parse(row.stage) as SaleGuruStage,
    promptVersion: row.prompt_version,
    inputSnapshot: parseInputSnapshot(row.input_snapshot),
    outputScript: parseOutputScript(row.output_script),
    model: row.model,
    provider: row.provider,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

export async function listSaleGuruGenerationsByLead(leadId: string) {
  const { data, error } = await getSupabaseBrowserClient()
    .from("ai_script_generations")
    .select("*")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false });

  throwIfError(error);

  return (data ?? []).map(mapGenerationRowToGeneration);
}

export async function requestSaleGuruGeneration(input: {
  leadId: string;
  stage: SaleGuruStage;
}) {
  const response = await fetch("/api/sale-guru/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const payload = (await response.json()) as {
    generation?: SaleGuruGeneration;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message ?? "Không sinh được kịch bản");
  }

  if (!payload.generation) {
    throw new Error("Route không trả về generation hợp lệ");
  }

  return payload.generation;
}
