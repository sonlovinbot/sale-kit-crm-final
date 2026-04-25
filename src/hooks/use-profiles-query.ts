"use client";

import { useQuery } from "@tanstack/react-query";

import { listProfiles } from "@/lib/profiles/api";

export const profilesKeys = {
  all: ["profiles"] as const,
};

export function useProfilesQuery({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: profilesKeys.all,
    queryFn: listProfiles,
    enabled,
  });
}
