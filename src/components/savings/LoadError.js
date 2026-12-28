import GlassSurface from "@/components/ui/GlassSurface";

export default function LoadError({ retryHref = "/" }) {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-5 text-center">
      <GlassSurface contentClassName="p-5">
        <p role="alert" className="text-sm leading-relaxed">
          We couldn&apos;t load your challenge. Check your connection and try again.
        </p>
      </GlassSurface>
      <a
        href={retryHref}
        className="mt-5 inline-flex min-h-11 items-center rounded-full bg-jade px-5 text-sm font-semibold text-white transition hover:bg-deep-teal focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-jade dark:bg-mint dark:text-deep-teal dark:hover:bg-white dark:focus-visible:outline-mint"
      >
        Try again
      </a>
    </main>
  );
}
