import {
  formatLeadLastContact,
  getLeadStatusClass,
  PHASE_ONE_OWNER_OPTIONS,
} from "@/lib/leads/presentation";

describe("lead presentation helpers", () => {
  it("maps Vietnamese statuses to the current badge classes", () => {
    expect(getLeadStatusClass("Mới")).toBe("bg-tertiary-fixed text-tertiary");
    expect(getLeadStatusClass("Đang liên hệ")).toBe("bg-purple-100 text-purple-700");
    expect(getLeadStatusClass("Đã báo giá")).toBe("bg-primary-fixed text-primary");
    expect(getLeadStatusClass("Đã chốt")).toBe("bg-green-100 text-green-700");
    expect(getLeadStatusClass("Thất bại")).toBe("bg-gray-100 text-gray-600");
  });

  it("formats null timestamps as an empty-state label", () => {
    expect(formatLeadLastContact(null)).toBe("Chưa cập nhật");
  });

  it("falls back for malformed timestamps", () => {
    expect(formatLeadLastContact("not-a-real-date")).toBe("Chưa cập nhật");
  });

  it("keeps the existing demo owners for phase 1 forms", () => {
    expect(PHASE_ONE_OWNER_OPTIONS).toEqual([
      "Lê Thu Thảo",
      "Nguyễn Minh",
      "Phạm Lan Anh",
    ]);
  });
});
