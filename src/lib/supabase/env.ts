export type SupabaseEnv = {
  supabaseUrl: string;
  supabaseAnonKey: string;
};

export type OpenRouterEnv = {
  openRouterApiKey: string;
  openRouterModel: string;
};

function requireEnv(
  name:
    | "NEXT_PUBLIC_SUPABASE_URL"
    | "NEXT_PUBLIC_SUPABASE_ANON_KEY"
    | "OPENROUTER_API_KEY"
    | "OPENROUTER_MODEL",
  value: string | undefined,
) {
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }

  return value;
}

export function getSupabaseEnv(): SupabaseEnv {
  return {
    supabaseUrl: requireEnv(
      "NEXT_PUBLIC_SUPABASE_URL",
      process.env.NEXT_PUBLIC_SUPABASE_URL,
    ),
    supabaseAnonKey: requireEnv(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ),
  };
}

export function getOpenRouterEnv(): OpenRouterEnv {
  return {
    openRouterApiKey: requireEnv(
      "OPENROUTER_API_KEY",
      process.env.OPENROUTER_API_KEY,
    ),
    openRouterModel: requireEnv(
      "OPENROUTER_MODEL",
      process.env.OPENROUTER_MODEL,
    ),
  };
}
