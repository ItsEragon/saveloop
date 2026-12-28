import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { devEmails, finishSignIn, localOrigin } from "@/lib/auth/policy";

export async function GET(request) {
  if (process.env.NODE_ENV !== "development") {
    return new Response(null, { status: 404 });
  }
  let path;
  try {
    const client = await createClient();
    path = await finishSignIn(request.nextUrl.searchParams, client.auth, devEmails());
  } catch {
    path = "/login?error=unavailable";
  }
  // Never build a destination from the request host or a next parameter.
  return NextResponse.redirect(new URL(path, localOrigin), {
    status: 303,
    headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
}
