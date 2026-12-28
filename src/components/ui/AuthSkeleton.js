import Image from "next/image";
import { app } from "@/config/app";

export default function AuthSkeleton({ label = "Checking your session..." }) {
  return (
    <main
      aria-busy="true"
      className="app-ambient grid min-h-dvh place-items-center px-5 py-10 text-deep-teal dark:text-white"
    >
      <p role="status" className="sr-only">{label}</p>
      <div
        aria-hidden="true"
        className="w-full max-w-sm rounded-3xl border border-white/50 bg-white/55 p-6 text-center shadow-sm backdrop-blur-md sm:p-8 dark:border-white/10 dark:bg-white/5"
      >
        <picture>
          <source media="(prefers-color-scheme: dark)" srcSet="/brand/saveloop-dark.svg" />
          <Image
            src="/brand/saveloop.svg"
            alt=""
            width={381}
            height={100}
            className="mx-auto h-auto w-48"
            loading="eager"
          />
        </picture>
        <div className="mx-auto mt-8 h-9 w-3/4 animate-pulse rounded-xl bg-deep-teal/10 motion-reduce:animate-none dark:bg-white/10" />
        <div className="mx-auto mt-4 h-4 w-full animate-pulse rounded-lg bg-deep-teal/10 motion-reduce:animate-none dark:bg-white/10" />
        <div className="mx-auto mt-2 h-4 w-4/5 animate-pulse rounded-lg bg-deep-teal/10 motion-reduce:animate-none dark:bg-white/10" />
        <div className="mt-8 h-13 w-full animate-pulse rounded-full border border-deep-teal/10 bg-white/70 motion-reduce:animate-none dark:border-white/10 dark:bg-white/5" />
      </div>
    </main>
  );
}
