import Image from "next/image";
import { app } from "@/config/app";
import { cn } from "@/lib/utils";

const LOGOS = {
  horizontal: {
    light: "/brand/saveloop/logo-on-light.svg",
    dark: "/brand/saveloop/logo-on-dark.svg",
    width: 579,
    height: 122,
  },
  stacked: {
    light: "/brand/saveloop/stacked-on-light.svg",
    dark: "/brand/saveloop/stacked-on-dark.svg",
    width: 473,
    height: 510,
  },
};

type LogoVariant = keyof typeof LOGOS;

export default function BrandLogo({
  variant = "horizontal",
  alt = app.name,
  className = "",
  loading = "eager",
}: {
  variant?: LogoVariant;
  alt?: string;
  className?: string;
  loading?: "eager" | "lazy";
}) {
  const logo = LOGOS[variant] ?? LOGOS.horizontal;
  return (
    <>
      <Image
        src={logo.light}
        alt={alt}
        width={logo.width}
        height={logo.height}
        unoptimized
        loading={loading}
        className={cn(className, "dark:hidden")}
      />
      <Image
        src={logo.dark}
        alt={alt}
        width={logo.width}
        height={logo.height}
        unoptimized
        loading={loading}
        className={cn("hidden dark:block", className)}
      />
    </>
  );
}
