import { getAuthContext } from "@/lib/auth/session";
import { getAccountName, getNameInitial } from "@/lib/savings/account";
import { loadProfile } from "@/lib/savings/data";
import type { Profile } from "@/lib/types";
import LazyAccountMenuClient from "./LazyAccountMenuClient";

export default async function AccountMenu() {
  const context = await getAuthContext();
  if (context.state !== "signed-in") return null;

  let profile: Profile | null = null;
  try {
    profile = await loadProfile(context.client, context.userId);
  } catch {
    // The account menu still works with the Google identity if the profile read fails.
  }
  const displayName = getAccountName({
    displayName: profile?.display_name,
    userMetadata: context.userMetadata,
  });

  return (
    <LazyAccountMenuClient
      displayName={displayName}
      email={context.email}
      initial={getNameInitial(displayName)}
    />
  );
}
