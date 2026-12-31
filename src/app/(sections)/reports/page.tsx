import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth/config";
import AppSkeleton from "@/components/savings/AppSkeleton";
import ReportsSection from "@/components/reports/ReportsSection";

export default function Page() {
  if (!isAuthEnabled()) redirect("/");
  return (
    <Suspense fallback={<AppSkeleton width="wide" variant="reports" />}>
      <ReportsSection />
    </Suspense>
  );
}
