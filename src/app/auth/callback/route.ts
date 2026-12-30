import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAppOrigin, isAuthEnabled } from "@/lib/auth/config";
import { finishSignIn } from "@/lib/auth/policy";

export async function GET(request) {
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
  if (!isAuthEnabled()) {
    return new Response(null, { status: 404, headers });
  }
  const origin = getAppOrigin();
  if (!origin) {
    return new Response(null, { status: 500, headers });
  }
  let path;
  try {
    const client = await createClient();
    path = await finishSignIn(request.nextUrl.searchParams, client.auth);
  } catch {
    path = "/login?error=unavailable";
  }
  // Never build a destination from the request host or a next parameter.
  return NextResponse.redirect(new URL(path, origin), { status: 303, headers });
}
