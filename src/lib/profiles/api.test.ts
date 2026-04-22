import { toOwnerOptions } from "@/lib/profiles/api";

describe("profile API helpers", () => {
  it("sorts owner options by full name", () => {
    expect(
      toOwnerOptions([
        {
          id: "profile_3",
          email: "lan@example.com",
          full_name: "Phạm Lan Anh",
          role: "sales",
          created_at: "2026-04-20T00:00:00.000Z",
          updated_at: "2026-04-20T00:00:00.000Z",
        },
        {
          id: "profile_1",
          email: "minh@example.com",
          full_name: "Nguyễn Minh",
          role: "sales",
          created_at: "2026-04-20T00:00:00.000Z",
          updated_at: "2026-04-20T00:00:00.000Z",
        },
        {
          id: "profile_2",
          email: "thao@example.com",
          full_name: "Lê Thu Thảo",
          role: "leader",
          created_at: "2026-04-20T00:00:00.000Z",
          updated_at: "2026-04-20T00:00:00.000Z",
        },
      ]),
    ).toEqual([
      { label: "Lê Thu Thảo", value: "profile_2" },
      { label: "Nguyễn Minh", value: "profile_1" },
      { label: "Phạm Lan Anh", value: "profile_3" },
    ]);
  });
});
