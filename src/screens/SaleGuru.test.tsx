import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import SaleGuru from "@/screens/SaleGuru";

const leads = [
  {
    id: "lead_1",
    name: "Nguyen Van Nam",
    company: "ACME",
    phone: "0900000000",
    email: "nam@acme.vn",
    problem: "Lead bị bỏ quên",
    currentState: "Spreadsheet",
    source: "Referral",
    status: "Đã báo giá" as const,
    notes: "Khách phản hồi chậm sau báo giá",
    ownerId: "user_1",
    ownerName: "Pham Lan",
    lastContactAt: "2026-04-20T10:00:00.000Z",
    expectedCloseDate: "2026-04-28",
    createdAt: "2026-04-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
  },
];

const historyItem = {
  id: "gen_history",
  leadId: "lead_1",
  stage: "Chăm sóc" as const,
  promptVersion: "v1",
  inputSnapshot: {
    id: "lead_1",
    name: "Nguyen Van Nam",
    company: "ACME",
    phone: "0900000000",
    email: "nam@acme.vn",
    problem: "Lead bị bỏ quên",
    currentState: "Spreadsheet",
    notes: "Khách phản hồi chậm sau báo giá",
    status: "Đã báo giá" as const,
    lastContactAt: "2026-04-20T10:00:00.000Z",
    expectedCloseDate: "2026-04-28",
    ownerId: "user_1",
    ownerName: "Pham Lan",
    selectedStage: "Chăm sóc" as const,
  },
  outputScript: {
    openingMessage: "Kịch bản từ lịch sử",
    spinQuestions: {
      situation: ["History question"],
      problem: ["History problem"],
      implication: ["History implication"],
      needPayoff: ["History need payoff"],
    },
    objectionHandling: [
      {
        objection: "History objection 1",
        response: "History response 1",
        followUpQuestion: "History follow up 1",
      },
      {
        objection: "History objection 2",
        response: "History response 2",
        followUpQuestion: "History follow up 2",
      },
    ],
    nextSteps: ["History next step"],
    personalizationNotes: ["History note"],
    tone: "warm",
  },
  model: "openai/gpt-5-mini",
  provider: "openrouter",
  createdBy: "user_1",
  createdAt: "2026-04-23T10:00:00.000Z",
};

const generatedItem = {
  ...historyItem,
  id: "gen_live",
  stage: "Chốt" as const,
  inputSnapshot: {
    ...historyItem.inputSnapshot,
    selectedStage: "Chốt" as const,
  },
  outputScript: {
    ...historyItem.outputScript,
    openingMessage: "Kịch bản mới được sinh",
  },
};

const useLeadsQueryMock = vi.fn();
const useSaleGuruGenerationsQueryMock = vi.fn();
const mutateAsyncMock = vi.fn();
const useGenerateSaleGuruMutationMock = vi.fn();

vi.mock("@/hooks/use-leads-query", () => ({
  useLeadsQuery: () => useLeadsQueryMock(),
}));

vi.mock("@/hooks/use-sale-guru-query", () => ({
  useSaleGuruGenerationsQuery: (leadId: string) =>
    useSaleGuruGenerationsQueryMock(leadId),
  useGenerateSaleGuruMutation: () => useGenerateSaleGuruMutationMock(),
}));

describe("SaleGuru", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useLeadsQueryMock.mockReturnValue({
      data: leads,
      isPending: false,
      isError: false,
      error: null,
    });
    useSaleGuruGenerationsQueryMock.mockReturnValue({
      data: [historyItem],
      isPending: false,
      isError: false,
      error: null,
    });
    useGenerateSaleGuruMutationMock.mockReturnValue({
      mutateAsync: mutateAsyncMock,
      isPending: false,
      error: null,
    });
    mutateAsyncMock.mockResolvedValue(generatedItem);
  });

  it("shows generated blocks after clicking generate", async () => {
    render(<SaleGuru />);

    fireEvent.click(screen.getByRole("button", { name: "Sinh kịch bản" }));

    await waitFor(() =>
      expect(mutateAsyncMock).toHaveBeenCalledWith({
        leadId: "lead_1",
        stage: "Chăm sóc",
      }),
    );

    expect(
      await screen.findByText("Kịch bản mới được sinh"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Xử lý từ chối").length).toBeGreaterThan(0);
  });

  it("loads a previous immutable snapshot when clicking history", async () => {
    render(<SaleGuru />);

    expect(
      await screen.findByText("Kịch bản từ lịch sử", {
        selector: ".line-clamp-2",
      }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Sinh kịch bản/i }));
    await screen.findByText("Kịch bản mới được sinh");

    const historyPreview = screen.getByText("Kịch bản từ lịch sử", {
      selector: ".line-clamp-2",
    });
    const historyButton = historyPreview.closest("button");

    expect(historyButton).not.toBeNull();
    fireEvent.click(historyButton!);

    expect(
      await screen.findByText("Kịch bản từ lịch sử", {
        selector: "p.text-on-surface",
      }),
    ).toBeInTheDocument();
  });
});
