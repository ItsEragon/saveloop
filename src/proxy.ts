import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { CookieOptions } from "@supabase/ssr";
import { createServerClient } from "@supabase/ssr";
import { isAuthEnabled } from "@/lib/auth/config";
import { getSupabaseConfig } from "@/lib/supabase/config";

interface PendingCookie {
  name: string;
  value: string;
  options: CookieOptions;
}

export async function proxy(request: NextRequest) {
  if (!isAuthEnabled()) {
    if (request.nextUrl.pathname === "/") return NextResponse.next();
    return NextResponse.redirect(new URL("/", request.url));
  }

  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  if (request.nextUrl.pathname === "/auth/callback" || request.method !== "GET") {
    return response;
  }

  const updates: PendingCookie[] = [];
  try {
    const { url, key } = getSupabaseConfig();
    const client = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values, headers) {
          for (const { name, value, options } of values) {
            request.cookies.set(name, value);
            updates.push({ name, value, options });
          }
          for (const [key, value] of Object.entries(headers)) {
            response.headers.set(key, value);
          }
        },
      },
    });
    await client.auth.getClaims();
  } catch {
    // Preserve any cookie deletions. The page still checks getUser independently.
    console.warn("Session refresh unavailable.");
  }
  if (!updates.length) return response;

  const refreshed = NextResponse.next({ request, headers: response.headers });
  for (const { name, value, options } of updates) {
    refreshed.cookies.set(name, value, options);
  }
  return refreshed;
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/pending",
    "/setup",
    "/history",
    "/challenges",
    "/challenges/:path*",
    "/reports",
    "/reports/:path*",
    "/settings",
    "/settings/:path*",
    "/auth/callback",
  ],
};
