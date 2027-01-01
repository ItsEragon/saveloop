"use client";

import dynamic from "next/dynamic";

const AccountMenuClient = dynamic(() => import("./AccountMenuClient"), {
  ssr: false,
  loading: () => (
    <span
      aria-hidden="true"
      className="block size-12 rounded-full border border-deep-teal/10 bg-white/60 dark:border-white/10 dark:bg-white/10"
    />
  ),
});

export default function LazyAccountMenuClient({
  displayName,
  email,
  initial,
}: {
  displayName: string;
  email: string | null;
  initial: string;
}) {
  return <AccountMenuClient displayName={displayName} email={email} initial={initial} />;
}
