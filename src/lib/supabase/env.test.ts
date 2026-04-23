import { afterEach, describe, expect, it, vi } from "vitest";

import { getOpenRouterEnv, getSupabaseEnv } from "@/lib/supabase/env";

describe("getSupabaseEnv", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns the configured public Supabase env", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");

    expect(getSupabaseEnv()).toEqual({
      supabaseUrl: "https://example.supabase.co",
      supabaseAnonKey: "anon-key",
    });
  });

  it("throws when a required env var is missing", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");

    expect(() => getSupabaseEnv()).toThrow(
      "Missing required env var: NEXT_PUBLIC_SUPABASE_URL",
    );
  });

  it("returns the configured OpenRouter env", () => {
    vi.stubEnv("OPENROUTER_API_KEY", "or-key");
    vi.stubEnv("OPENROUTER_MODEL", "openai/gpt-5-mini");

    expect(getOpenRouterEnv()).toEqual({
      openRouterApiKey: "or-key",
      openRouterModel: "openai/gpt-5-mini",
    });
  });
});
