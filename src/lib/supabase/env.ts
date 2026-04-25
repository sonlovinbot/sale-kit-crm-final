export type SupabaseEnv = {
  supabaseUrl: string;
  supabaseAnonKey: string;
};

export type GeminiEnv = {
  geminiApiKey: string;
};

function requireEnv(
  name:
    | "NEXT_PUBLIC_SUPABASE_URL"
    | "NEXT_PUBLIC_SUPABASE_ANON_KEY"
    | "GEMINI_API_KEY",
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

export function getGeminiEnv(): GeminiEnv {
  return {
    geminiApiKey: requireEnv("GEMINI_API_KEY", process.env.GEMINI_API_KEY),
  };
}
