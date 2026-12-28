import { Suspense } from "react";
import { redirect } from "next/navigation";
import { sessionState } from "@/lib/auth/session";
import AuthScreen from "../auth/screen";

async function Account() {
  const { state } = await sessionState();
  if (state === "anonymous") redirect("/login");
  if (state === "pending") redirect("/pending");
  if (state === "signed-in") return <AuthScreen signedIn />;
  redirect(`/login?error=${state}`);
}

export default function Page() {
  if (process.env.NODE_ENV !== "development") redirect("/");
  return (
    <Suspense fallback={<p role="status">Checking your access...</p>}>
      <Account />
    </Suspense>
  );
}
