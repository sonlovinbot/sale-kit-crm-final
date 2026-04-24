import {
  deleteLead,
  mapLeadRowToLead,
  toLeadInsertPayload,
} from "@/lib/leads/api";

const singleMock = vi.fn();
const selectMock = vi.fn(() => ({ single: singleMock }));
const eqMock = vi.fn(() => ({ select: selectMock }));
const deleteMock = vi.fn(() => ({ eq: eqMock }));
const fromMock = vi.fn(() => ({ delete: deleteMock }));

vi.mock("@/lib/supabase/browser", () => ({
  getSupabaseBrowserClient: () => ({
    from: fromMock,
  }),
}));

describe("lead API helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
      owner_id: "profile_1",
      owner_name: "Lê Thu Thảo",
      last_contact_at: "2026-04-21T10:00:00.000Z",
      created_by: "profile_2",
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
      ownerId: "profile_1",
      ownerName: "Lê Thu Thảo",
      lastContactAt: "2026-04-21T10:00:00.000Z",
      createdAt: "2026-04-20T09:00:00.000Z",
      updatedAt: "2026-04-21T12:00:00.000Z",
    });
  });

  it("rejects unsupported lead statuses", () => {
    expect(() =>
      mapLeadRowToLead({
        id: "lead_1",
        name: "Acme Corp",
        company: "Acme",
        phone: "0901234567",
        status: "Archived",
        notes: "Warm intro",
        owner_id: "profile_1",
        owner_name: "Lê Thu Thảo",
        last_contact_at: "2026-04-21T10:00:00.000Z",
        created_by: "profile_2",
        created_at: "2026-04-20T09:00:00.000Z",
        updated_at: "2026-04-21T12:00:00.000Z",
      }),
    ).toThrow("Unsupported lead status: Archived");
  });

  it("creates a canonical insert payload with last_contact_at", () => {
    expect(
      toLeadInsertPayload({
        name: "Acme Corp",
        company: "Acme",
        phone: "0901234567",
        status: "Mới",
        notes: "New lead",
        ownerId: "profile_1",
        ownerName: "Nguyễn Minh",
      }),
    ).toEqual({
      name: "Acme Corp",
      company: "Acme",
      phone: "0901234567",
      status: "Mới",
      notes: "New lead",
      owner_id: "profile_1",
      owner_name: "Nguyễn Minh",
      last_contact_at: "2026-04-22T00:00:00.000Z",
    });
  });

  it("deletes leads by selecting the deleted id", async () => {
    singleMock.mockResolvedValue({
      data: { id: "lead_1" },
      error: null,
    });

    await expect(deleteLead("lead_1")).resolves.toBe("lead_1");

    expect(fromMock).toHaveBeenCalledWith("leads");
    expect(deleteMock).toHaveBeenCalledTimes(1);
    expect(eqMock).toHaveBeenCalledWith("id", "lead_1");
    expect(selectMock).toHaveBeenCalledWith("id");
    expect(singleMock).toHaveBeenCalledTimes(1);
  });
});
