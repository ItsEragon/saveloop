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
