import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth/config";
import { sessionState } from "@/lib/auth/session";
import AuthScreen from "../auth/screen";

async function Pending() {
  const { state, userId } = await sessionState();
  if (state === "signed-in") redirect("/app");
  if (state === "anonymous") redirect("/login");
  if (state !== "pending") redirect(`/login?error=${state}`);
  return <AuthScreen pendingUserId={userId} />;
}

export default function Page() {
  if (!isAuthEnabled()) redirect("/");
  return (
    <div className="min-h-dvh bg-jade/5 text-deep-teal dark:bg-deep-teal dark:text-white">
      <Suspense fallback={<p role="status" className="p-8 text-center text-sm">Checking your access...</p>}>
        <Pending />
      </Suspense>
    </div>
  );
}
