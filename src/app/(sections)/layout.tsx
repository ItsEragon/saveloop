import { Suspense, type ReactNode } from "react";
import { isAuthEnabled } from "@/lib/auth/config";
import { getAuthContext } from "@/lib/auth/session";
import { loadSectionsBootstrapData } from "@/lib/savings/sectionsData";
import AppFooter from "@/components/savings/AppFooter";
import AppHeader from "@/components/savings/AppHeader";
import AppSkeleton from "@/components/savings/AppSkeleton";
import SavingsProvider from "@/components/savings/SavingsProvider";
import SectionTabBar from "@/components/savings/SectionTabBar";
import SectionsLoadError from "@/components/savings/SectionsLoadError";
import SectionsRedirect from "@/components/savings/SectionsRedirect";

export const instant = false;

function SectionsFallback() {
  return <AppSkeleton width="wide" variant="dashboard" />;
}

async function SectionsShell({ children }: { children: ReactNode }) {
  const context = await getAuthContext();
  if (context.state === "anonymous") return <SectionsRedirect href="/login" />;
  if (context.state !== "signed-in") {
    return <SectionsRedirect href={`/login?error=${context.state}`} />;
  }

  let data;
  try {
    data = await loadSectionsBootstrapData(context.client, context.userId, context.userMetadata);
  } catch {
    return (
      <>
        <AppHeader autoActive />
        <SectionsLoadError />
      </>
    );
  }
  if (!data.challenge) return <SectionsRedirect href="/setup" />;
  return (
    <>
      <AppHeader autoActive />
      <SavingsProvider initialData={{ ...data, challenge: data.challenge }}>
        {children}
      </SavingsProvider>
      <AppFooter width="wide" />
      <SectionTabBar />
    </>
  );
}

export default function SectionsLayout({ children }: { children: ReactNode }) {
  if (!isAuthEnabled()) return <>{children}</>;
  return (
    <div className="app-ambient min-h-dvh pb-28 text-deep-teal dark:text-white">
      <Suspense fallback={<SectionsFallback />}>
        <SectionsShell>{children}</SectionsShell>
      </Suspense>
    </div>
  );
}
