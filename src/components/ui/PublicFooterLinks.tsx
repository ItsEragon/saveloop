import Link from "next/link";

const links = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/support", label: "Support" },
];

const linkClass =
  "inline-flex min-h-11 items-center rounded-compact px-1 text-xs font-semibold underline underline-offset-4 text-muted hover:text-jade dark:text-muted-dark dark:hover:text-mint focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade dark:hover:text-mint dark:focus-visible:outline-mint";

export default function PublicFooterLinks({ className = "" }) {
  return (
    <nav
      aria-label="Privacy, terms and support"
      className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-0 ${className}`}
    >
      {links.map((link) => (
        <Link key={link.href} href={link.href} className={linkClass}>
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
