import { beforeEach, describe, expect, it, vi } from "vitest";

const getSessionProfileMock = vi.fn();
const maybeSingleMock = vi.fn();
const eqMock = vi.fn(() => ({ maybeSingle: maybeSingleMock }));
const selectLeadMock = vi.fn(() => ({ eq: eqMock }));

const singleInsertMock = vi.fn();
const selectGenerationMock = vi.fn(() => ({ single: singleInsertMock }));
const insertGenerationMock = vi.fn(() => ({ select: selectGenerationMock }));

const fromMock = vi.fn((table: string) => {
  if (table === "leads") {
    return { select: selectLeadMock };
  }

  if (table === "ai_script_generations") {
    return { insert: insertGenerationMock };
  }

  throw new Error(`Unexpected table: ${table}`);
});

const createSupabaseServerClientMock = vi.fn(async () => ({
  from: fromMock,
}));

const generateSaleGuruScriptMock = vi.fn();

vi.mock("@/lib/auth/get-session-profile", () => ({
  getSessionProfile: getSessionProfileMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock,
}));

vi.mock("@/lib/sale-guru/openrouter", async () => {
  const actual = await vi.importActual<typeof import("@/lib/sale-guru/openrouter")>(
    "@/lib/sale-guru/openrouter",
  );

  return {
    ...actual,
    generateSaleGuruScript: generateSaleGuruScriptMock,
  };
});

describe("POST /api/sale-guru/generate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when the user is not authenticated", async () => {
    getSessionProfileMock.mockResolvedValue(null);

    const { POST } = await import("@/app/api/sale-guru/generate/route");
    const response = await POST(
      new Request("http://localhost/api/sale-guru/generate", {
        method: "POST",
        body: JSON.stringify({
          leadId: "11111111-1111-4111-8111-111111111111",
          stage: "Tư vấn",
        }),
      }),
    );

    expect(response.status).toBe(401);
  });

  it("returns 404 when the lead is not visible to the current user", async () => {
    getSessionProfileMock.mockResolvedValue({ id: "user_1", role: "sales" });
    maybeSingleMock.mockResolvedValue({ data: null, error: null });

    const { POST } = await import("@/app/api/sale-guru/generate/route");
    const response = await POST(
      new Request("http://localhost/api/sale-guru/generate", {
        method: "POST",
        body: JSON.stringify({
          leadId: "11111111-1111-4111-8111-111111111111",
          stage: "Tư vấn",
        }),
      }),
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      message: "Lead not found or inaccessible",
    });
  });

  it("persists and returns the saved generation on success", async () => {
    getSessionProfileMock.mockResolvedValue({
      id: "user_1",
      role: "sales",
      full_name: "Pham Lan",
    });
    maybeSingleMock.mockResolvedValue({
      data: {
        id: "lead_1",
        name: "Nguyen Van Nam",
        company: "ACME",
        phone: "0900000000",
        email: "nam@acme.vn",
        problem: "Lead bị bỏ quên sau báo giá",
        current_state: "Spreadsheet",
        source: "Referral",
        status: "Đã báo giá",
        notes: "Khách phản hồi chậm sau báo giá",
        owner_id: "user_1",
        owner_name: "Pham Lan",
        last_contact_at: "2026-04-20T10:00:00.000Z",
        expected_close_date: "2026-04-28",
        created_by: "user_1",
        created_at: "2026-04-01T00:00:00.000Z",
        updated_at: "2026-04-20T10:00:00.000Z",
      },
      error: null,
    });
    generateSaleGuruScriptMock.mockResolvedValue({
      model: "openai/gpt-5-mini",
      script: {
        openingMessage: "Chào anh Nam",
        spinQuestions: {
          situation: ["Hiện team đang quản lý lead ra sao?"],
          problem: ["Điểm nghẽn nào làm lead trôi?"],
          implication: ["Nếu tiếp tục như hiện tại thì điều gì bị ảnh hưởng?"],
          needPayoff: ["Nếu quy trình gọn hơn thì anh ưu tiên KPI nào?"],
        },
        objectionHandling: [
          {
            objection: "Chưa ưu tiên lúc này",
            response: "Mình có thể bắt đầu từ một use case nhỏ.",
            followUpQuestion: "Nếu thử nhỏ thì anh ngại phần nào nhất?",
          },
          {
            objection: "Ngân sách chưa sẵn",
            response: "Mình có thể đi theo hướng pilot để giảm rủi ro.",
            followUpQuestion: "Nếu pilot thì anh muốn đo kết quả nào đầu tiên?",
          },
        ],
        nextSteps: ["Hẹn lịch 20 phút trong tuần này"],
        personalizationNotes: ["Bám theo problem và currentState hiện có"],
        tone: "consultative",
      },
    });
    singleInsertMock.mockResolvedValue({
      data: {
        id: "gen_1",
        lead_id: "lead_1",
        stage: "Tư vấn",
        prompt_version: "v1",
        input_snapshot: {
          id: "lead_1",
          name: "Nguyen Van Nam",
          company: "ACME",
          phone: "0900000000",
          email: "nam@acme.vn",
          problem: "Lead bị bỏ quên sau báo giá",
          currentState: "Spreadsheet",
          notes: "Khách phản hồi chậm sau báo giá",
          status: "Đã báo giá",
          lastContactAt: "2026-04-20T10:00:00.000Z",
          expectedCloseDate: "2026-04-28",
          ownerId: "user_1",
          ownerName: "Pham Lan",
          selectedStage: "Tư vấn",
        },
        output_script: {
          openingMessage: "Chào anh Nam",
          spinQuestions: {
            situation: ["Hiện team đang quản lý lead ra sao?"],
            problem: ["Điểm nghẽn nào làm lead trôi?"],
            implication: [
              "Nếu tiếp tục như hiện tại thì điều gì bị ảnh hưởng?",
            ],
            needPayoff: ["Nếu quy trình gọn hơn thì anh ưu tiên KPI nào?"],
          },
          objectionHandling: [
            {
              objection: "Chưa ưu tiên lúc này",
              response: "Mình có thể bắt đầu từ một use case nhỏ.",
              followUpQuestion: "Nếu thử nhỏ thì anh ngại phần nào nhất?",
            },
            {
              objection: "Ngân sách chưa sẵn",
              response: "Mình có thể đi theo hướng pilot để giảm rủi ro.",
              followUpQuestion:
                "Nếu pilot thì anh muốn đo kết quả nào đầu tiên?",
            },
          ],
          nextSteps: ["Hẹn lịch 20 phút trong tuần này"],
          personalizationNotes: ["Bám theo problem và currentState hiện có"],
          tone: "consultative",
        },
        model: "openai/gpt-5-mini",
        provider: "openrouter",
        created_by: "user_1",
        created_at: "2026-04-23T10:00:00.000Z",
      },
      error: null,
    });

    const { POST } = await import("@/app/api/sale-guru/generate/route");
    const response = await POST(
      new Request("http://localhost/api/sale-guru/generate", {
        method: "POST",
        body: JSON.stringify({
          leadId: "11111111-1111-4111-8111-111111111111",
          stage: "Tư vấn",
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(insertGenerationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        lead_id: "lead_1",
        stage: "Tư vấn",
        created_by: "user_1",
      }),
    );
    await expect(response.json()).resolves.toEqual({
      generation: expect.objectContaining({
        id: "gen_1",
        leadId: "lead_1",
        stage: "Tư vấn",
      }),
    });
  });
});
