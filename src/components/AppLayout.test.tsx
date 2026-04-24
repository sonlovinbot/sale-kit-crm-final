import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import AppLayout from "@/components/AppLayout";
import type { Database } from "@/lib/supabase/database.types";

const pushMock = vi.fn();
const replaceMock = vi.fn();
const signOutMock = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
  }),
}));

vi.mock("@/contexts/LeadContext", () => ({
  useLeadModal: () => ({
    openModal: vi.fn(),
  }),
}));

vi.mock("@/contexts/ProfileContext", () => ({
  ProfileProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock("@/components/AddLeadModal", () => ({
  default: () => null,
}));

vi.mock("@/lib/supabase/browser", () => ({
  getSupabaseBrowserClient: () => ({
    auth: {
      signOut: signOutMock,
    },
  }),
}));

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

const profile: ProfileRow = {
  id: "user_1",
  full_name: "Nguyễn Văn A",
  role: "sales",
  email: "sales@example.com",
  created_at: "2026-04-24T00:00:00.000Z",
  updated_at: "2026-04-24T00:00:00.000Z",
};

describe("AppLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("signs out and returns the user to login", async () => {
    signOutMock.mockResolvedValue({ error: null });

    render(
      <AppLayout profile={profile}>
        <div>Dashboard content</div>
      </AppLayout>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Đăng xuất" }));

    await waitFor(() => {
      expect(signOutMock).toHaveBeenCalled();
    });
    expect(replaceMock).toHaveBeenCalledWith("/login");
  });
});
