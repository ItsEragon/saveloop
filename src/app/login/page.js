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
    <Suspense fallback={<p role="status">Checking your session...</p>}>
      <Login searchParams={searchParams} />
    </Suspense>
  );
}
