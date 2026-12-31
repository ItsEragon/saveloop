import { redirect } from "next/navigation";
import { isAuthEnabled } from "@/lib/auth/config";
import HistorySection from "@/components/savings/HistorySection";

export default function Page() {
  if (!isAuthEnabled()) redirect("/");
  return <HistorySection />;
}
