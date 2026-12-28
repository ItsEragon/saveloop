import { Suspense } from "react";
import { redirect } from "next/navigation";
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
  if (process.env.NODE_ENV !== "development") redirect("/");
  return (
    <Suspense fallback={<p role="status">Checking your access...</p>}>
      <Pending />
    </Suspense>
  );
}
