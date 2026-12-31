import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { app } from "@/config/app";
import BrandLogo from "@/components/ui/BrandLogo";
import PublicFooterLinks from "@/components/ui/PublicFooterLinks";

const widths = {
  wide: "max-w-5xl",
  medium: "max-w-2xl",
  narrow: "max-w-xl",
};

async function FooterYear() {
  await io();
  return <>{new Date().getFullYear()}</>;
}

export default function AppFooter({ width = "wide" }) {
  return (
    <footer className={`mx-auto w-full ${widths[width] ?? widths.wide} px-4 pb-10 text-center sm:px-6`}>
      <div className="pt-2">
        <Link
          href="/"
          aria-label={`${app.name} home`}
          className="inline-flex rounded-compact focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-jade dark:focus-visible:outline-mint"
        >
          <BrandLogo className="h-6 w-auto" alt="" />
        </Link>
        <p className="mt-3 text-xs leading-relaxed text-muted dark:text-muted-dark">
          SaveLoop is a private manual tracker. It never connects to your bank or moves money.
        </p>
        <PublicFooterLinks className="mt-1" />
        <p className="text-[11px] leading-relaxed text-muted dark:text-muted-dark">
          © <Suspense fallback={null}><FooterYear /></Suspense> {app.name} · Made with{" "}
          <span aria-hidden="true" className="text-jade dark:text-mint">♥</span>
          <span className="sr-only">love</span> for calmer saving.
        </p>
      </div>
    </footer>
  );
}
