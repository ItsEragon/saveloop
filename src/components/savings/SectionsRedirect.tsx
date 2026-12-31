"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AppSkeleton from "@/components/savings/AppSkeleton";

export default function SectionsRedirect({ href }: { href: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(href);
  }, [href, router]);
  return <AppSkeleton width="wide" variant="dashboard" />;
}
