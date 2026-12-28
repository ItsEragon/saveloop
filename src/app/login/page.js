import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth/config";
import { sessionState } from "@/lib/auth/session";
import AuthScreen from "../auth/screen";

async function Login({ searchParams }) {
  const { error } = await searchParams;
  const { state } = await sessionState();
  if (error === "logout" && state === "anonymous") {
    return <AuthScreen error="revocation" />;
  }
  if (error === "logout") {
    return <AuthScreen error="logout" />;
  }
  if (state === "signed-in") redirect("/app");
  if (state === "pending") redirect("/pending");
  const reason = ["cancelled", "callback", "unavailable"].includes(error)
    ? error
    : undefined;
  return <AuthScreen error={state === "anonymous" ? reason : state} />;
}

export default function Page({ searchParams }) {
  if (!isAuthEnabled()) redirect("/");
  return (
    <div className="min-h-dvh bg-jade/5 text-deep-teal dark:bg-deep-teal dark:text-white">
      <Suspense fallback={<p role="status" className="p-8 text-center text-sm">Checking your session...</p>}>
        <Login searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
