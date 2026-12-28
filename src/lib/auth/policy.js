export const localOrigin = "http://localhost:3000";

export function devEmails() {
  return (process.env.SAVELOOP_DEV_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

// Only call with an Auth-server-verified user. User-editable metadata is untrusted.
export function admitted(user, emails) {
  return Boolean(
    user?.email_confirmed_at &&
    user.app_metadata?.provider === "google" &&
    user.email &&
    emails.includes(user.email.toLowerCase())
  );
}

export async function finishSignIn(params, auth, emails) {
  if (params.has("error")) return "/login?error=cancelled";
  const codes = params.getAll("code");
  if (codes.length !== 1 || !codes[0].trim()) return "/login?error=callback";

  const { data, error } = await auth.exchangeCodeForSession(codes[0]);
  if (error || !data.session) return "/login?error=callback";
  if (admitted(data.user, emails)) return "/app";

  const result = await auth.signOut({ scope: "local" });
  return result.error ? "/login?error=logout" : "/login?error=denied";
}
