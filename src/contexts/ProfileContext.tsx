"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { Database } from "@/lib/supabase/database.types";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

const ProfileContext = createContext<ProfileRow | null>(null);

export function ProfileProvider({
  children,
  profile,
}: {
  children: ReactNode;
  profile: ProfileRow;
}) {
  return (
    <ProfileContext.Provider value={profile}>{children}</ProfileContext.Provider>
  );
}

export function useSessionProfile() {
  const profile = useContext(ProfileContext);

  if (!profile) {
    throw new Error("useSessionProfile must be used within a ProfileProvider");
  }

  return profile;
}
