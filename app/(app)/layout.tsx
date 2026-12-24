import { cookies } from "next/headers";
import { LoginScreen } from "@/components/auth/login-screen";
import { AppShell } from "@/components/shell/app-shell";
import { getCurrentUserId } from "@/lib/auth";
import { VISITOR_COOKIE } from "@/lib/visitor";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const userId = await getCurrentUserId();
  if (!userId) {
    const returning = (await cookies()).has(VISITOR_COOKIE);
    return <LoginScreen returning={returning} />;
  }
  return <AppShell>{children}</AppShell>;
}
