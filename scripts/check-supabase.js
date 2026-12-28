import { getSupabaseConfig } from "../src/lib/supabase/config.js";

export async function checkSupabase(request = fetch) {
  let config;
  try {
    config = getSupabaseConfig();
  } catch {
    return "Invalid configuration. Check the project URL and publishable key in .env.local.";
  }

  const endpoint = new URL("/auth/v1/settings", config.url);
  const signal = AbortSignal.timeout(10_000);
  let response;
  try {
    response = await request(endpoint, {
      headers: { apikey: config.key },
      redirect: "manual",
      signal,
    });
    const { status } = response;
    if (status === 401 || status === 403) return `Access denied (HTTP ${status}).`;
    if (status !== 200) return `Unexpected response (HTTP ${status}).`;

    const settings = await response.json();
    const providers = settings?.external;
    if (!providers || typeof providers !== "object" || Array.isArray(providers)) {
      return "Unexpected Auth settings (HTTP 200).";
    }
    return null;
  } catch (error) {
    // Network and parsing errors can contain the project URL or response content.
    if (signal.aborted || error.name === "TimeoutError") return "Request timed out.";
    if (response && error instanceof SyntaxError) return "Invalid JSON (HTTP 200).";
    return "Network error.";
  }
}

if (import.meta.main) {
  const failure = await checkSupabase();
  if (failure) {
    console.error(failure);
    process.exitCode = 1;
  } else {
    console.log("✓ Environment configuration valid");
    console.log("✓ Supabase Auth API reachable");
    console.log("✓ Auth settings response verified");
  }
}
