const widths = {
  wide: "max-w-5xl",
  medium: "max-w-2xl",
  narrow: "max-w-xl",
};

function Bar({ className }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-compact bg-deep-teal/10 motion-reduce:animate-none dark:bg-white/10 ${className}`} />;
}

export default function AppSkeleton({ width = "wide", variant = "dashboard" }) {
  const widthClass = widths[width] ?? widths.wide;

  if (variant === "setup") {
    return (
      <main aria-busy="true" className={`mx-auto w-full ${widthClass} px-4 pb-16 pt-2 sm:px-6`}>
        <p role="status" className="sr-only">Loading setup...</p>
        <div className="rounded-surface border border-deep-teal/10 bg-white p-5 shadow-sm sm:p-8 dark:border-white/10 dark:bg-white/5">
          <Bar className="h-4 w-28" />
          <Bar className="mt-3 h-9 w-4/5" />
          <Bar className="mt-3 h-4 w-full" />
          <div className="mt-8 space-y-5">
            <div>
              <Bar className="h-4 w-28" />
              <div aria-hidden="true" className="mt-2 h-12 animate-pulse rounded-inset border border-deep-teal/10 bg-white/70 motion-reduce:animate-none dark:border-white/10 dark:bg-white/5" />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Bar className="h-4 w-20" />
                <div aria-hidden="true" className="mt-2 h-12 animate-pulse rounded-inset border border-deep-teal/10 bg-white/70 motion-reduce:animate-none dark:border-white/10 dark:bg-white/5" />
              </div>
              <div>
                <Bar className="h-4 w-24" />
                <div aria-hidden="true" className="mt-2 h-12 animate-pulse rounded-inset border border-deep-teal/10 bg-white/70 motion-reduce:animate-none dark:border-white/10 dark:bg-white/5" />
              </div>
            </div>
            <div>
              <Bar className="h-4 w-24" />
              <div aria-hidden="true" className="mt-2 h-12 animate-pulse rounded-inset border border-deep-teal/10 bg-white/70 motion-reduce:animate-none dark:border-white/10 dark:bg-white/5" />
            </div>
            <div aria-hidden="true" className="h-32 animate-pulse rounded-inset bg-jade/5 motion-reduce:animate-none dark:bg-white/5" />
            <div aria-hidden="true" className="h-13 animate-pulse rounded-pill bg-jade/20 motion-reduce:animate-none dark:bg-mint/20" />
          </div>
        </div>
      </main>
    );
  }

  if (variant === "challenges") {
    return (
      <main aria-busy="true" className={`mx-auto w-full ${widthClass} px-4 pb-16 pt-2 sm:px-6`}>
        <p role="status" className="sr-only">Loading challenges...</p>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Bar className="h-4 w-24" />
            <Bar className="mt-3 h-9 w-56 max-w-full" />
            <Bar className="mt-3 h-4 w-80 max-w-full" />
          </div>
          <Bar className="h-11 w-48 rounded-pill" />
        </div>
        {[0, 1].map((item) => (
          <div
            key={item}
            aria-hidden="true"
            className="mt-5 h-44 animate-pulse rounded-surface border border-deep-teal/10 bg-white/80 motion-reduce:animate-none dark:border-white/10 dark:bg-white/5"
          />
        ))}
      </main>
    );
  }

  if (variant === "settings") {
    return (
      <main aria-busy="true" className={`mx-auto w-full ${widthClass} px-4 pb-16 pt-2 sm:px-6`}>
        <p role="status" className="sr-only">Loading account settings...</p>
        <Bar className="h-4 w-20" />
        <Bar className="mt-3 h-9 w-56 max-w-full" />
        <Bar className="mt-3 h-4 w-72 max-w-full" />
        <div aria-hidden="true" className="mt-6 h-40 animate-pulse rounded-surface border border-deep-teal/10 bg-white/80 motion-reduce:animate-none dark:border-white/10 dark:bg-white/5" />
        <div aria-hidden="true" className="mt-5 h-64 animate-pulse rounded-surface border border-deep-teal/10 bg-white/80 motion-reduce:animate-none dark:border-white/10 dark:bg-white/5" />
      </main>
    );
  }

  if (variant === "history") {
    return (
      <main aria-busy="true" className={`mx-auto w-full ${widthClass} px-4 pb-16 sm:px-6`}>
        <p role="status" className="sr-only">Loading history...</p>
        <div className="mt-2">
          <Bar className="h-4 w-40" />
          <Bar className="mt-3 h-9 w-44" />
          <Bar className="mt-3 h-4 w-32" />
        </div>
        <div className="mt-6 rounded-surface border border-deep-teal/10 bg-white px-4 py-2 sm:px-6 dark:border-white/10 dark:bg-white/5">
          {[0, 1, 2].map((item) => (
            <div key={item} className="flex items-center justify-between gap-4 border-b border-deep-teal/10 py-4 last:border-b-0 dark:border-white/10">
              <div className="flex-1">
                <Bar className="h-5 w-24" />
                <Bar className="mt-2 h-4 w-48 max-w-full" />
              </div>
              <Bar className="h-11 w-20 rounded-pill" />
            </div>
          ))}
        </div>
      </main>
    );
  }

  if (variant === "reports") {
    return (
      <main aria-busy="true" className={`mx-auto w-full ${widthClass} px-4 pb-16 sm:px-6`}>
        <p role="status" className="sr-only">Loading reports...</p>
        <div className="mt-2">
          <Bar className="h-4 w-20" />
          <Bar className="mt-3 h-9 w-40" />
          <Bar className="mt-3 h-4 w-64 max-w-full" />
        </div>
        <div className="mt-6 rounded-surface border border-deep-teal/10 bg-white/80 p-5 sm:p-6 dark:border-white/10 dark:bg-white/5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Bar className="h-4 w-20" />
              <Bar className="mt-3 h-8 w-32" />
              <Bar className="mt-2 h-4 w-48 max-w-full" />
            </div>
            <Bar className="h-11 w-full rounded-pill sm:w-64" />
          </div>
          <div aria-hidden="true" className="mt-5 h-[220px] animate-pulse rounded-inset bg-deep-teal/[0.045] motion-reduce:animate-none sm:h-[260px] dark:bg-white/[0.055]" />
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-deep-teal/10 pt-5 sm:grid-cols-4 dark:border-white/10">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="rounded-inset bg-deep-teal/[0.045] p-4 dark:bg-white/[0.055]">
                <Bar className="h-3 w-20" />
                <Bar className="mt-2 h-6 w-24 max-w-full" />
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="mt-5 h-48 animate-pulse rounded-surface border border-deep-teal/10 bg-white/80 motion-reduce:animate-none dark:border-white/10 dark:bg-white/5" />
      </main>
    );
  }

  return (
    <main aria-busy="true" className={`mx-auto w-full ${widthClass} px-4 pb-16 sm:px-6`}>
      <p role="status" className="sr-only">Loading your challenge...</p>
      <div className="mt-2">
        <Bar className="h-4 w-32" />
        <Bar className="mt-3 h-10 w-2/3" />
        <Bar className="mt-3 h-4 w-1/2" />
      </div>
      <div aria-hidden="true" className="mt-6 h-48 animate-pulse rounded-surface border border-deep-teal/10 bg-white/80 motion-reduce:animate-none dark:border-white/10 dark:bg-white/5" />
      <div aria-hidden="true" className="mt-5 h-13 animate-pulse rounded-inset border border-deep-teal/10 bg-white/80 motion-reduce:animate-none dark:border-white/10 dark:bg-white/5" />
      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Bar className="h-6 w-44" />
          <Bar className="mt-2 h-4 w-64 max-w-full" />
        </div>
        <Bar className="h-10 w-56 rounded-pill" />
      </div>
      <div aria-hidden="true" className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10">
        {Array.from({ length: 20 }, (_, index) => (
          <div key={index} className="h-16 animate-pulse rounded-inset border border-deep-teal/10 bg-white/70 motion-reduce:animate-none dark:border-white/10 dark:bg-white/5" />
        ))}
      </div>
    </main>
  );
}
