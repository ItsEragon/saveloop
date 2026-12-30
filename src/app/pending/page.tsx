import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth/config";
import { sessionState } from "@/lib/auth/session";
import AuthSkeleton from "@/components/ui/AuthSkeleton";
import AuthScreen from "../auth/screen";

async function Pending() {
  const { state, userId } = await sessionState();
  if (state === "signed-in") redirect("/");
  if (state === "anonymous") redirect("/login");
  if (state !== "pending") redirect(`/login?error=${state}`);
  return <AuthScreen pendingUserId={userId} />;
}

export default function Page() {
  if (!isAuthEnabled()) redirect("/");
  return (
    <Suspense fallback={<AuthSkeleton label="Checking your access..." />}>
      <Pending />
    </Suspense>
  );
}
