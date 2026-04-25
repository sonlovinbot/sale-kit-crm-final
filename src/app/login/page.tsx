import { redirect } from "next/navigation";

import Login from "@/screens/Login";
import { getSessionUser } from "@/lib/auth/get-session-user";

export default async function LoginPage() {
  const user = await getSessionUser();

  if (user) {
    redirect("/dashboard");
  }

  return <Login />;
}
