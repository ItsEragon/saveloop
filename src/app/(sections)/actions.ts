"use server";

import { redirect } from "next/navigation";
import { requirePageAccess } from "@/lib/auth/session";
import { loadDashboardExtras, loadSectionsBootstrapData } from "@/lib/savings/sectionsData";
import type { DashboardExtras, SectionsBootstrapData } from "@/lib/types";

export async function loadSectionsDataAction(): Promise<SectionsBootstrapData> {
  const { client, userId, userMetadata } = await requirePageAccess();
  const data = await loadSectionsBootstrapData(client, userId, userMetadata);
  if (!data.challenge) redirect("/setup");
  return { ...data, challenge: data.challenge };
}

export async function loadDashboardExtrasAction(): Promise<DashboardExtras> {
  const { client, userId } = await requirePageAccess();
  return loadDashboardExtras(client, userId);
}
