import Link from "next/link";

const widths = {
  wide: "max-w-5xl",
  medium: "max-w-2xl",
  narrow: "max-w-xl",
};

export default function AppFooter({ width = "wide" }) {
  return (
    <footer className={`mx-auto w-full ${widths[width] ?? widths.wide} px-4 pb-10 sm:px-6`}>
      <p className="border-t border-deep-teal/10 pt-5 text-xs leading-relaxed opacity-65 dark:border-white/10">
        SaveLoop is a private manual tracker. It never connects to your bank or moves money.{" "}
        <Link
          href="/privacy"
          className="rounded font-semibold underline underline-offset-4 hover:text-jade focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade dark:hover:text-mint dark:focus-visible:outline-mint"
        >
          Privacy note
        </Link>
      </p>
    </footer>
  );
}
