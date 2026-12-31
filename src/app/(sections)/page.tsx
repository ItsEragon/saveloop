import { isAuthEnabled } from "@/lib/auth/config";
import WelcomeScreen from "@/components/WelcomeScreen";
import DashboardView from "@/components/savings/DashboardView";

export default function Page() {
  if (!isAuthEnabled()) return <WelcomeScreen />;
  return <DashboardView />;
}
