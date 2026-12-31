import Button from "@/components/ui/Button";
import GlassSurface from "@/components/ui/GlassSurface";

export default function LoadError({ retryHref = "/" }) {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-5 text-center">
      <GlassSurface contentClassName="p-5">
        <p role="alert" className="text-sm leading-relaxed">
          We couldn&apos;t load your challenge. Check your connection and try again.
        </p>
      </GlassSurface>
      <Button href={retryHref} className="mt-5">Try again</Button>
    </main>
  );
}
