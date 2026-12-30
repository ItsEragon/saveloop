import { Suspense } from "react";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth/config";
import { sessionState } from "@/lib/auth/session";
import AuthSkeleton from "@/components/ui/AuthSkeleton";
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
  if (state === "signed-in") redirect("/");
  if (state === "pending") redirect("/pending");
  const reason = ["cancelled", "callback", "unavailable", "scheduled"].includes(error)
    ? error
    : undefined;
  return <AuthScreen error={state === "anonymous" ? reason : state} />;
}

export default function Page({ searchParams }) {
  if (!isAuthEnabled()) redirect("/");
  return (
    <Suspense fallback={<AuthSkeleton label="Checking your session..." />}>
      <Login searchParams={searchParams} />
    </Suspense>
  );
}
