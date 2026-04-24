import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import Login from "@/screens/Login";

const replaceMock = vi.fn();
const signInWithPasswordMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
  }),
}));

vi.mock("@/lib/supabase/browser", () => ({
  getSupabaseBrowserClient: () => ({
    auth: {
      signInWithPassword: signInWithPasswordMock,
    },
  }),
}));

describe("Login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("signs in with email and password then redirects to the dashboard", async () => {
    signInWithPasswordMock.mockResolvedValue({
      data: { session: { access_token: "token" } },
      error: null,
    });

    render(<Login />);

    fireEvent.change(screen.getByLabelText("Email Address"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(signInWithPasswordMock).toHaveBeenCalledWith({
        email: "user@example.com",
        password: "password123",
      });
    });
    expect(replaceMock).toHaveBeenCalledWith("/dashboard");
  });

  it("shows an auth error and does not redirect when Supabase returns an error", async () => {
    signInWithPasswordMock.mockResolvedValue({
      data: { session: null },
      error: new Error("invalid credentials"),
    });

    render(<Login />);

    fireEvent.change(screen.getByLabelText("Email Address"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(screen.getByRole("button", { name: "Signing in..." })).toBeDisabled();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Đăng nhập không thành công. Vui lòng kiểm tra email và mật khẩu.",
    );
    expect(screen.getByRole("button", { name: "Sign in" })).not.toBeDisabled();
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("shows an auth error and re-enables submit when Supabase rejects", async () => {
    signInWithPasswordMock.mockRejectedValue(new Error("network failure"));

    render(<Login />);

    fireEvent.change(screen.getByLabelText("Email Address"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(screen.getByRole("button", { name: "Signing in..." })).toBeDisabled();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Đăng nhập không thành công. Vui lòng kiểm tra email và mật khẩu.",
    );
    expect(screen.getByRole("button", { name: "Sign in" })).not.toBeDisabled();
    expect(replaceMock).not.toHaveBeenCalled();
  });
});
