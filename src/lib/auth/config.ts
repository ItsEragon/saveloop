export function isAuthEnabled() {
  return process.env.SAVELOOP_AUTH_ENABLED === "true";
}

export function getAppOrigin() {
  const raw = process.env.SAVELOOP_APP_ORIGIN?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
      return null;
    }
    const local = url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (url.protocol !== "https:" && !local) return null;
    return url.origin;
  } catch {
    return null;
  }
}
