import {
  listSaleGuruGenerationsByLead,
  mapGenerationRowToGeneration,
  requestSaleGuruGeneration,
} from "@/lib/sale-guru/api";

const orderMock = vi.fn();
const eqMock = vi.fn(() => ({ order: orderMock }));
const selectMock = vi.fn(() => ({ eq: eqMock }));
const fromMock = vi.fn(() => ({ select: selectMock }));

vi.mock("@/lib/supabase/browser", () => ({
  getSupabaseBrowserClient: () => ({
    from: fromMock,
  }),
}));

describe("sale guru API helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("maps a generation row into the frontend shape", () => {
    const generation = mapGenerationRowToGeneration({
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
      model: "openai/gpt-5-mini",
      provider: "openrouter",
      created_by: "user_1",
      created_at: "2026-04-23T10:00:00.000Z",
    });

    expect(generation).toEqual({
      id: "gen_1",
      leadId: "lead_1",
      stage: "Tư vấn",
      promptVersion: "v1",
      inputSnapshot: expect.objectContaining({
        name: "Nguyen Van Nam",
        selectedStage: "Tư vấn",
      }),
      outputScript: expect.objectContaining({
        openingMessage: "Chào anh Nam",
      }),
      model: "openai/gpt-5-mini",
      provider: "openrouter",
      createdBy: "user_1",
      createdAt: "2026-04-23T10:00:00.000Z",
    });
  });

  it("orders lead generations newest first", async () => {
    orderMock.mockResolvedValue({
      data: [
        {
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
      ],
      error: null,
    });

    const result = await listSaleGuruGenerationsByLead("lead_1");

    expect(fromMock).toHaveBeenCalledWith("ai_script_generations");
    expect(eqMock).toHaveBeenCalledWith("lead_id", "lead_1");
    expect(orderMock).toHaveBeenCalledWith("created_at", { ascending: false });
    expect(result).toHaveLength(1);
  });

  it("submits the generation request to the Next.js route", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        generation: {
          id: "gen_1",
          leadId: "lead_1",
          stage: "Tư vấn",
          promptVersion: "v1",
          inputSnapshot: {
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
          outputScript: {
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
          createdBy: "user_1",
          createdAt: "2026-04-23T10:00:00.000Z",
        },
      }),
    });

    vi.stubGlobal("fetch", fetchMock);

    const result = await requestSaleGuruGeneration({
      leadId: "lead_1",
      stage: "Tư vấn",
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/sale-guru/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        leadId: "lead_1",
        stage: "Tư vấn",
      }),
    });
    expect(result.id).toBe("gen_1");
  });
});
