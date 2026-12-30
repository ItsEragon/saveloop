export type AdmissionState = "signed-in" | "pending" | "unavailable";

export function admissionState(
  result: { data?: unknown; error?: unknown } | null | undefined,
): AdmissionState {
  if (result?.error || typeof result?.data !== "boolean") return "unavailable";
  return result.data ? "signed-in" : "pending";
}

interface SignInAuth {
  exchangeCodeForSession(code: string): Promise<{
    data?: { session?: unknown; user?: unknown } | null;
    error?: unknown;
  }>;
  signOut?(): Promise<{ error?: unknown }>;
}

export async function finishSignIn(params: URLSearchParams, auth: SignInAuth) {
  if (params.has("error")) return "/login?error=cancelled";
  const codes = params.getAll("code");
  if (codes.length !== 1 || !codes[0].trim()) return "/login?error=callback";

  const { data, error } = await auth.exchangeCodeForSession(codes[0]);
  if (error || !data?.session) return "/login?error=callback";
  return "/";
}
