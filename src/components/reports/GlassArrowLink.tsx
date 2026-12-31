import Button from "@/components/ui/Button";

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
        d={direction === "previous" ? "m10.25 3.5-4.5 4.5 4.5 4.5" : "m5.75 3.5 4.5 4.5-4.5 4.5"}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function GlassArrowLink({ href, label, direction }) {
  if (!href) {
    return (
      <Button
        type="button"
        disabled
        iconOnly
        glass={{ radius: 22 }}
        aria-label={label}
        className="size-11 shrink-0 opacity-35"
      >
        <NavChevron direction={direction} />
      </Button>
    );
  }

  return (
    <Button
      href={href}
      scroll={false}
      iconOnly
      glass={{ radius: 22 }}
      aria-label={label}
      className="size-11 shrink-0"
    >
      <NavChevron direction={direction} />
    </Button>
  );
}
