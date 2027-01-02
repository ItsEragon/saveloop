"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SectionsRedirect({ href }: { href: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(href);
  }, [href, router]);
  // Redirect in the background; avoid flashing a full-screen status message.
  return null;
}
