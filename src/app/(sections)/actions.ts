"use server";

import { redirect } from "next/navigation";
import { requirePageAccess } from "@/lib/auth/session";
import { loadSectionsBootstrapData } from "@/lib/savings/sectionsData";
import type { SectionsBootstrapData } from "@/lib/types";

export async function loadSectionsDataAction(): Promise<SectionsBootstrapData> {
  const { client, userId, userMetadata } = await requirePageAccess();
  const data = await loadSectionsBootstrapData(client, userId, userMetadata);
  if (!data.challenge) redirect("/setup");
  return { ...data, challenge: data.challenge };
}
