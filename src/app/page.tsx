import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function RootPage() {
  const headersList = await headers();
  const host = headersList.get("host") || "";

  if (host.startsWith("app.")) {
    redirect("/candidates");
  }

  // On the public domain, this shouldn't be reached because (public)/page.tsx handles /
  // But as a fallback, redirect to careers
  redirect("/careers");
}
