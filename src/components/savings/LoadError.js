import GlassPill from "@/components/ui/GlassPill";
import { glassPillItemClass } from "@/components/ui/glassStyles";
import GlassSurface from "@/components/ui/GlassSurface";

export default function LoadError({ retryHref = "/" }) {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-5 text-center">
      <GlassSurface contentClassName="p-5">
        <p role="alert" className="text-sm leading-relaxed">
          We couldn&apos;t load your challenge. Check your connection and try again.
        </p>
      </GlassSurface>
      <GlassPill className="mt-5">
        <a href={retryHref} className={`${glassPillItemClass} min-h-11 px-5`}>
          Try again
        </a>
      </GlassPill>
    </main>
  );
}
