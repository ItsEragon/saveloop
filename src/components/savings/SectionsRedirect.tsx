"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SectionsRedirect({ href }: { href: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(href);
  }, [href, router]);
  return (
    <div className="grid min-h-dvh place-items-center px-6 text-center" role="status" aria-live="polite">
      <p className="text-sm text-muted dark:text-muted-dark">Checking your session…</p>
    </div>
  );
}
