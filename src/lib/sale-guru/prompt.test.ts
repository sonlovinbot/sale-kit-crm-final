import { describe, expect, it } from "vitest";

import { buildSaleGuruPrompt, createSaleGuruInputSnapshot, isSaleGuruContextThin } from "@/lib/sale-guru/prompt";
import type { Lead } from "@/lib/leads/types";

const lead: Lead = {
  id: "lead_1",
  name: "Nguyen Van Nam",
  company: "ACME",
  phone: "0900000000",
  email: "nam@acme.vn",
  problem: "Lead bị bỏ quên sau báo giá",
  currentState: "Team sale follow-up bằng spreadsheet",
  source: "Referral",
  status: "Đã báo giá",
  notes: "Khách đang lo về tốc độ phản hồi và quy trình nhắc lịch.",
  ownerId: "user_1",
  ownerName: "Pham Lan",
  lastContactAt: "2026-04-20T10:00:00.000Z",
  expectedCloseDate: "2026-04-28",
  createdAt: "2026-04-01T00:00:00.000Z",
  updatedAt: "2026-04-01T00:00:00.000Z",
};

describe("buildSaleGuruPrompt", () => {
  it("includes lead facts and selected stage", () => {
    const snapshot = createSaleGuruInputSnapshot(lead, "Tư vấn");
    const prompt = buildSaleGuruPrompt(snapshot);

    expect(prompt.system).toContain("JSON hợp lệ");
    expect(prompt.user).toContain("Nguyen Van Nam");
    expect(prompt.user).toContain("ACME");
    expect(prompt.user).toContain("Tư vấn");
    expect(prompt.user).toContain("Lead bị bỏ quên sau báo giá");
  });
});

describe("isSaleGuruContextThin", () => {
  it("flags thin context when problem and current state are empty and notes are too short", () => {
    expect(
      isSaleGuruContextThin({
        problem: "   ",
        currentState: "",
        notes: "Khách mới",
      }),
    ).toBe(true);
  });

  it("does not flag context when one strong field exists", () => {
    expect(
      isSaleGuruContextThin({
        problem: "Quy trình follow-up đang vỡ",
        currentState: "",
        notes: "",
      }),
    ).toBe(false);
  });
});
