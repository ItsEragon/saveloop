import { Suspense } from "react";
import { redirect } from "next/navigation";
import { sessionState } from "@/lib/auth/session";
import AuthScreen from "../auth/screen";

async function Account() {
  const state = await sessionState();
  if (state !== "signed-in") {
    redirect(state === "anonymous" ? "/login" : `/login?error=${state}`);
  }
  return <AuthScreen signedIn />;
}

export default function Page() {
  if (process.env.NODE_ENV !== "development") redirect("/");
  return (
    <Suspense fallback={<p role="status">Checking your session…</p>}>
      <Account />
    </Suspense>
  );
}
