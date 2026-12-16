import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { SESSION_COOKIE } from "@/lib/session";

export default function HomePage() {
  const hasSession = Boolean(cookies().get(SESSION_COOKIE)?.value);
  redirect(hasSession ? "/dashboard" : "/login");
}
