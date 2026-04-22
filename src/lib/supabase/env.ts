const SUPABASE_URL_KEY = "NEXT_PUBLIC_SUPABASE_URL";
const SUPABASE_ANON_KEY = "NEXT_PUBLIC_SUPABASE_ANON_KEY";

export type SupabaseEnv = {
  supabaseUrl: string;
  supabaseAnonKey: string;
};

function requireEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required Supabase env var: ${name}`);
  }

  return value;
}

export function getSupabaseEnv(): SupabaseEnv {
  return {
    supabaseUrl: requireEnv(SUPABASE_URL_KEY),
    supabaseAnonKey: requireEnv(SUPABASE_ANON_KEY),
  };
}
