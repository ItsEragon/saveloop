import Image from "next/image";
import Link from "next/link";
import { app } from "@/config/app";
import BrandLogo from "@/components/ui/BrandLogo";

const widths = {
  wide: "max-w-5xl",
  medium: "max-w-2xl",
  narrow: "max-w-xl",
};

export default function AppFooter({ width = "wide" }) {
  return (
    <footer className={`mx-auto w-full ${widths[width] ?? widths.wide} px-4 pb-10 sm:px-6`}>
      <div className="border-t border-deep-teal/10 pt-5 dark:border-white/10">
        <Link
          href="/"
          aria-label={`${app.name} home`}
          className="inline-flex rounded-xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-jade dark:focus-visible:outline-mint"
        >
          <BrandLogo className="h-6 w-auto" alt="" />
        </Link>
        <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed opacity-65">
          <Image
            src="/brand/saveloop/glass-loop.svg"
            alt=""
            width={152}
            height={188}
            unoptimized
            aria-hidden="true"
            className="mt-px h-5 w-auto shrink-0"
          />
          <span>
            SaveLoop is a private manual tracker. It never connects to your bank or moves money.{" "}
            <Link
              href="/privacy"
              className="rounded font-semibold underline underline-offset-4 hover:text-jade focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade dark:hover:text-mint dark:focus-visible:outline-mint"
            >
              Privacy note
            </Link>
          </span>
        </p>
      </div>
    </footer>
  );
}
