"use client";

import { usePathname } from "next/navigation";
import LoadError from "@/components/savings/LoadError";

export default function SectionsLoadError() {
  const pathname = usePathname();
  if (pathname === "/reports" || pathname.startsWith("/reports/")) {
    return (
      <LoadError
        retryHref="/reports"
        message="We couldn't load your reports. Check your connection and try again."
      />
    );
  }
  if (pathname === "/history" || pathname.startsWith("/history/")) {
    return (
      <LoadError
        retryHref="/history"
        message="We couldn't load your history. Check your connection and try again."
      />
    );
  }
  return <LoadError retryHref="/" />;
}
