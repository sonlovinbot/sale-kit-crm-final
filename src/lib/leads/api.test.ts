import { mapLeadRowToLead, toLeadInsertPayload } from "@/lib/leads/api";

describe("lead API helpers", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-22T00:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("maps a database row into the frontend lead shape", () => {
    const lead = mapLeadRowToLead({
      id: "lead_1",
      name: "Acme Corp",
      company: "Acme",
      phone: "0901234567",
      status: "Đang liên hệ",
      notes: "Warm intro",
      owner_name: "Lê Thu Thảo",
      last_contact_at: "2026-04-21T10:00:00.000Z",
      created_at: "2026-04-20T09:00:00.000Z",
      updated_at: "2026-04-21T12:00:00.000Z",
    });

    expect(lead).toEqual({
      id: "lead_1",
      name: "Acme Corp",
      company: "Acme",
      phone: "0901234567",
      status: "Đang liên hệ",
      notes: "Warm intro",
      ownerName: "Lê Thu Thảo",
      lastContactAt: "2026-04-21T10:00:00.000Z",
      createdAt: "2026-04-20T09:00:00.000Z",
      updatedAt: "2026-04-21T12:00:00.000Z",
    });
  });

  it("creates a canonical insert payload with last_contact_at", () => {
    expect(
      toLeadInsertPayload({
        name: "Acme Corp",
        company: "Acme",
        phone: "0901234567",
        status: "Mới",
        notes: "New lead",
        ownerName: "Nguyễn Minh",
      }),
    ).toEqual({
      name: "Acme Corp",
      company: "Acme",
      phone: "0901234567",
      status: "Mới",
      notes: "New lead",
      owner_name: "Nguyễn Minh",
      last_contact_at: "2026-04-22T00:00:00.000Z",
    });
  });
});
