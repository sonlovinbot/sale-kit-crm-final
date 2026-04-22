import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type OwnerOption = {
  label: string;
  value: string;
};

function throwIfError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message);
  }
}

export function toOwnerOptions(profiles: ProfileRow[]): OwnerOption[] {
  return [...profiles]
    .sort((a, b) => a.full_name.localeCompare(b.full_name, "vi"))
    .map((profile) => ({
      label: profile.full_name,
      value: profile.id,
    }));
}

export async function listProfiles() {
  const { data, error } = await getSupabaseBrowserClient()
    .from("profiles")
    .select("*")
    .order("full_name", { ascending: true });

  throwIfError(error);

  return data ?? [];
}
