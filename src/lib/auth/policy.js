export const localOrigin = "http://localhost:3000";

export function admissionState(result) {
  if (result?.error || typeof result?.data !== "boolean") return "unavailable";
  return result.data ? "signed-in" : "pending";
}

export async function finishSignIn(params, auth) {
  if (params.has("error")) return "/login?error=cancelled";
  const codes = params.getAll("code");
  if (codes.length !== 1 || !codes[0].trim()) return "/login?error=callback";

  const { data, error } = await auth.exchangeCodeForSession(codes[0]);
  if (error || !data.session) return "/login?error=callback";
  return "/app";
}
