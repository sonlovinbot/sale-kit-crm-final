import type { Database } from "@/lib/supabase/database.types";

export type SessionProfile = Pick<
  Database["public"]["Tables"]["profiles"]["Row"],
  "role"
>;

export type OwnershipProfile = SessionProfile & {
  id?: string;
};

export function isLeader(profile: SessionProfile) {
  return profile.role === "leader";
}

export function canManageLead(profile: OwnershipProfile, ownerId: string | null) {
  return profile.role === "leader" || profile.id === ownerId;
}

export function canAssignOwner(profile: SessionProfile) {
  return profile.role === "leader";
}
