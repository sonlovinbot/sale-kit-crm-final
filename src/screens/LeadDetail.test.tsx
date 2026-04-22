import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";

import LeadDetail from "@/screens/LeadDetail";

const pushMock = vi.fn();
const useParamsMock = vi.fn(() => ({ id: "lead_1" }));
const useRouterMock = vi.fn(() => ({ push: pushMock }));
const useLeadQueryMock = vi.fn((id: string) => ({
  data: null,
  isPending: false,
  isError: false,
  error: null,
}));

vi.mock("next/navigation", () => ({
  useParams: () => useParamsMock(),
  useRouter: () => useRouterMock(),
}));

vi.mock("@/hooks/use-leads-query", () => ({
  useLeadQuery: (id: string) => useLeadQueryMock(id),
}));

describe("LeadDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the missing-lead state for direct URLs", async () => {
    render(<LeadDetail />);

    expect(useLeadQueryMock).toHaveBeenCalledWith("lead_1");
    expect(screen.getByText("Không tìm thấy khách hàng")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Quay lại danh sách" }));

    expect(pushMock).toHaveBeenCalledWith("/leads");
  });
});
