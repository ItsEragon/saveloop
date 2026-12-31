import AppFooter from "@/components/savings/AppFooter";
import BrandLogo from "@/components/ui/BrandLogo";
import GlassSurface from "@/components/ui/GlassSurface";

export default function WelcomeScreen() {
  return (
    <div className="app-ambient flex min-h-dvh flex-col text-deep-teal dark:text-white">
      <main className="grid flex-1 place-items-center px-6 py-12 text-center">
        <GlassSurface className="w-full max-w-sm" contentClassName="p-8">
          <h1>
            <BrandLogo variant="stacked" className="mx-auto h-auto w-32 sm:w-36" />
          </h1>
          <p className="mt-7 text-lg leading-relaxed text-balance">
            Pick any amount from your challenge. Set it aside, then mark it saved.
          </p>
          <p className="mt-8 text-sm font-medium text-muted dark:text-muted-dark">
            Sign-in is not enabled on this deployment.
          </p>
        </GlassSurface>
      </main>
      <AppFooter width="wide" />
    </div>
  );
}
