import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import AppLayout from "@/components/AppLayout";
import { getSessionProfile } from "@/lib/auth/get-session-profile";

export default async function AppGroupLayout({ children }: { children: ReactNode }) {
  const profile = await getSessionProfile();

  if (!profile) {
    redirect("/login");
  }

  return <AppLayout profile={profile}>{children}</AppLayout>;
}
