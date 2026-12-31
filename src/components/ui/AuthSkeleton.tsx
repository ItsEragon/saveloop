import BrandLogo from "@/components/ui/BrandLogo";

export default function AuthSkeleton({ label = "Checking your session..." }) {
  return (
    <main
      aria-busy="true"
      className="app-ambient grid min-h-dvh place-items-center px-5 py-10 text-deep-teal dark:text-white"
    >
      <p role="status" className="sr-only">{label}</p>
      <div
        aria-hidden="true"
        className="w-full max-w-sm rounded-surface border border-white/50 bg-white/55 p-6 text-center shadow-sm backdrop-blur-md sm:p-8 dark:border-white/10 dark:bg-white/5"
      >
        <BrandLogo variant="stacked" alt="" className="mx-auto h-auto w-32" />
        <div className="mx-auto mt-8 h-9 w-3/4 animate-pulse rounded-compact bg-deep-teal/10 motion-reduce:animate-none dark:bg-white/10" />
        <div className="mx-auto mt-4 h-4 w-full animate-pulse rounded-compact bg-deep-teal/10 motion-reduce:animate-none dark:bg-white/10" />
        <div className="mx-auto mt-2 h-4 w-4/5 animate-pulse rounded-compact bg-deep-teal/10 motion-reduce:animate-none dark:bg-white/10" />
        <div className="mt-8 h-13 w-full animate-pulse rounded-pill border border-deep-teal/10 bg-white/70 motion-reduce:animate-none dark:border-white/10 dark:bg-white/5" />
      </div>
    </main>
  );
}
