import Button from "@/components/ui/Button";
import AppCard from "@/components/ui/AppCard";

export default function LoadError({
  retryHref = "/",
  message = "We couldn't load your challenge. Check your connection and try again.",
}: {
  retryHref?: string;
  message?: string;
}) {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-5 text-center">
      <AppCard contentClassName="p-5">
        <p role="alert" className="text-sm leading-relaxed">
          {message}
        </p>
      </AppCard>
      <Button href={retryHref} className="mt-5">Try again</Button>
    </main>
  );
}
