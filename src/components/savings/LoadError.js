export default function LoadError({ retryHref = "/app" }) {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-5 text-center">
      <p role="alert" className="rounded-2xl bg-white p-5 text-sm leading-relaxed text-deep-teal shadow-sm dark:bg-white/5 dark:text-white">
        We couldn&apos;t load your challenge. Check your connection and try again.
      </p>
      <a
        href={retryHref}
        className="mt-5 inline-flex min-h-11 items-center rounded-full bg-jade px-5 text-sm font-semibold text-white transition hover:bg-deep-teal focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-jade dark:bg-mint dark:text-deep-teal dark:hover:bg-white dark:focus-visible:outline-mint"
      >
        Try again
      </a>
    </main>
  );
}
