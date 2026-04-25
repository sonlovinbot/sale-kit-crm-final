import { redirect } from "next/navigation";

import { getSessionUser } from "@/lib/auth/get-session-user";

export default async function RootPage() {
  const user = await getSessionUser();

  if (user) {
    redirect("/dashboard");
  }

  redirect("/login");
}
