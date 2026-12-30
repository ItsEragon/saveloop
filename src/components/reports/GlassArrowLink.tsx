import Link from "next/link";
import GlassPill from "@/components/ui/GlassPill";

function NavChevron({ direction }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path
        d={direction === "previous" ? "m9.5 3.5-4.5 4.5 4.5 4.5" : "m6.5 3.5 4.5 4.5-4.5 4.5"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function GlassArrowLink({ href, label, direction }) {
  if (!href) {
    return (
      <span
        role="link"
        aria-disabled="true"
        aria-label={label}
        className="flex size-11 shrink-0 items-center justify-center rounded-pill border border-deep-teal/10 text-deep-teal opacity-35 dark:border-white/10 dark:text-white"
      >
        <NavChevron direction={direction} />
      </span>
    );
  }

  return (
    <GlassPill className="shrink-0">
      <Link
        href={href}
        scroll={false}
        aria-label={label}
        className="flex size-11 cursor-pointer items-center justify-center text-deep-teal outline-none transition-colors hover:text-jade dark:text-white dark:hover:text-mint"
      >
        <NavChevron direction={direction} />
      </Link>
    </GlassPill>
  );
}
