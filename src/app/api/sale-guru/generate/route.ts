import { NextResponse } from "next/server";

import { getSessionProfile } from "@/lib/auth/get-session-profile";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/leads/types";
import { createSaleGuruInputSnapshot } from "@/lib/sale-guru/context";
import { SaleGuruOutputFormatError, generateSaleGuruScript } from "@/lib/sale-guru/openrouter";
import { buildSaleGuruPrompt } from "@/lib/sale-guru/prompt";
import { saleGuruGenerateRequestSchema, saleGuruScriptSchema, saleGuruStageSchema } from "@/lib/sale-guru/schema";
import type { SaleGuruGeneration, SaleGuruInputSnapshot, SaleGuruScript } from "@/lib/sale-guru/types";
import type { Database } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type LeadRow = Database["public"]["Tables"]["leads"]["Row"];
type GenerationRow = Database["public"]["Tables"]["ai_script_generations"]["Row"];

function assertLeadStatus(value: string): asserts value is LeadStatus {
  if (!LEAD_STATUSES.includes(value as LeadStatus)) {
    throw new Error(`Unsupported lead status: ${value}`);
  }
}

function mapLeadRowToSnapshot(
  row: LeadRow,
  stage: ReturnType<typeof saleGuruStageSchema.parse>,
) {
  assertLeadStatus(row.status);

  return createSaleGuruInputSnapshot(
    {
      id: row.id,
      name: row.name,
      company: row.company,
      phone: row.phone,
      email: row.email,
      problem: row.problem,
      currentState: row.current_state,
      source: row.source,
      status: row.status,
      notes: row.notes,
      ownerId: row.owner_id,
      ownerName: row.owner_name,
      lastContactAt: row.last_contact_at,
      expectedCloseDate: row.expected_close_date,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    },
    stage,
  );
}

function mapGenerationRowToGeneration(row: GenerationRow): SaleGuruGeneration {
  return {
    id: row.id,
    leadId: row.lead_id,
    stage: saleGuruStageSchema.parse(row.stage),
    promptVersion: row.prompt_version,
    inputSnapshot: row.input_snapshot as SaleGuruInputSnapshot,
    outputScript: saleGuruScriptSchema.parse(row.output_script) as SaleGuruScript,
    model: row.model,
    provider: row.provider,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

async function generateWithSingleRetry(prompt: {
  system: string;
  user: string;
}) {
  try {
    return await generateSaleGuruScript(prompt);
  } catch (error) {
    if (!(error instanceof SaleGuruOutputFormatError)) {
      throw error;
    }

    return generateSaleGuruScript({
      ...prompt,
      system: `${prompt.system} Trả về JSON hợp lệ tuyệt đối, không thêm markdown, không thêm bất kỳ văn bản ngoài JSON.`,
    });
  }
}

export async function POST(request: Request) {
  const profile = await getSessionProfile();

  if (!profile) {
    return NextResponse.json({ message: "Bạn cần đăng nhập để sử dụng Sale Guru AI." }, { status: 401 });
  }

  let rawBody: unknown;

  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ message: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  const parsed = saleGuruGenerateRequestSchema.safeParse(rawBody);

  if (!parsed.success) {
    return NextResponse.json({ message: "Yêu cầu không hợp lệ." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("*")
    .eq("id", parsed.data.leadId)
    .maybeSingle();

  if (leadError) {
    return NextResponse.json({ message: leadError.message }, { status: 500 });
  }

  if (!lead) {
    return NextResponse.json(
      { message: "Không tìm thấy Lead hoặc bạn không có quyền truy cập." },
      { status: 404 },
    );
  }

  try {
    const snapshot = mapLeadRowToSnapshot(lead, parsed.data.stage);
    const prompt = buildSaleGuruPrompt(snapshot);
    const result = await generateWithSingleRetry(prompt);

    const { data: saved, error: insertError } = await supabase
      .from("ai_script_generations")
      .insert({
        lead_id: lead.id,
        stage: parsed.data.stage,
        prompt_version: "v1",
        input_snapshot: snapshot,
        output_script: result.script,
        model: result.model,
        provider: "openrouter",
        created_by: profile.id,
      })
      .select("*")
      .single();

    if (insertError) {
      return NextResponse.json({ message: insertError.message }, { status: 500 });
    }

    return NextResponse.json(
      { generation: mapGenerationRowToGeneration(saved) },
      { status: 200 },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Không sinh được kịch bản";

    return NextResponse.json({ message }, { status: 500 });
  }
}
