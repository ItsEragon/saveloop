export interface SupabaseConfig {
  url: string;
  key: string;
}

export function getSupabaseConfig(): SupabaseConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  const project = URL.parse(url ?? "");
  const local = project?.protocol === "http:" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(project.hostname);

  if (
    !project || !key ||
    (!local && project.protocol !== "https:") ||
    project.username || project.password ||
    !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)
  ) {
    throw new Error("Set a valid Supabase project URL and publishable key in .env.local.");
  }

  return { url: project.href.replace(/\/$/, ""), key };
}
