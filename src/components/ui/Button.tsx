"use client";

import type { ComponentProps, CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { LiquiGlass } from "@liqui-design/glass";
import { Button as LiquiButton, buttonVariants, type ButtonProps as LiquiButtonProps } from "@/components/ui/liqui/button";
import { cn } from "@/lib/utils";

type ButtonVariant = "glass" | "accent" | "danger";
type ButtonSize = "sm" | "md";

type SharedProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children?: ReactNode;
  glass?: LiquiButtonProps["glass"];
  iconOnly?: boolean;
  fullWidth?: boolean;
};

type NativeButtonProps = Omit<
  ComponentProps<typeof LiquiButton>,
  "variant" | "size" | "className" | "children" | "glass"
> &
  SharedProps & { href?: undefined };

type NativeLinkProps = Omit<ComponentProps<"a">, "href" | "className" | "children"> & {
  href: string;
  scroll?: boolean;
  prefetch?: boolean;
  replace?: boolean;
} & SharedProps;

type ButtonProps = NativeButtonProps | NativeLinkProps;

const BUTTON_GLASS = { radius: 14, blur: 1, refraction: 45, bezel: 11 };
const SOLID_HEIGHT = { sm: 28, md: 36 } as const;
const GLASS_CONTENT = {
  sm: "gap-1.5 px-3.5 py-1.5 text-[13px] leading-tight",
  md: "gap-[7px] px-[18px] py-[10px] text-[13px] leading-tight",
} as const;

function isLinkProps(props: ButtonProps): props is NativeLinkProps {
  return typeof props.href === "string";
}

function isExternalHref(href: string, download: unknown, target: unknown) {
  return (
    download !== undefined ||
    target !== undefined ||
    href.startsWith("//") ||
    /^[a-z][a-z0-9+.-]*:/i.test(href)
  );
}

function LinkLike({
  href,
  download,
  target,
  rel,
  scroll,
  prefetch,
  replace,
  ...props
}: NativeLinkProps) {
  if (isExternalHref(href, download, target)) {
    return <a href={href} download={download} target={target} rel={rel} {...props} />;
  }
  return <Link href={href} scroll={scroll} prefetch={prefetch} replace={replace} {...props} />;
}

function NativeButton({
  variant = "glass",
  size = "md",
  className,
  children,
  glass,
  iconOnly,
  fullWidth,
  ...props
}: NativeButtonProps) {
  const { onClick, disabled, type } = props;
  // Glass buttons render a div (role="button"), so they cannot submit natively.
  const isGlassSubmit = variant === "glass" && type === "submit";
  return (
    <LiquiButton
      variant={variant}
      size={size}
      glass={glass}
      contentClassName={iconOnly ? "size-full p-0" : undefined}
      className={cn(
        "cursor-pointer",
        "touch-target",
        size === "sm" && "touch-target-sm",
        fullWidth && "w-full",
        variant === "accent" && "dark:text-deep-teal",
        iconOnly && (variant === "glass" ? "size-11" : "size-11 px-0"),
        className,
      )}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (isGlassSubmit && !disabled && !event.defaultPrevented) {
          event.currentTarget.closest("form")?.requestSubmit();
        }
      }}
    >
      {children}
    </LiquiButton>
  );
}

function LinkButton({
  variant = "glass",
  size = "md",
  className,
  children,
  glass,
  iconOnly,
  fullWidth,
  ...props
}: NativeLinkProps) {
  if (variant === "glass") {
    return (
      <LiquiGlass
        {...BUTTON_GLASS}
        {...glass}
        className={cn(
          "group inline-flex max-w-full cursor-pointer select-none align-middle outline-none transition-[transform,box-shadow] duration-150 has-[:active]:scale-[0.97] has-[:focus-visible]:shadow-[0_0_0_3.5px_color-mix(in_srgb,var(--lq-accent)_50%,transparent)]",
          "touch-target",
          size === "sm" && "touch-target-sm",
          fullWidth && "w-full",
          className,
        )}
        contentClassName={cn(
          "inline-flex grow items-center justify-center",
          iconOnly && "size-full",
          "group-hover:bg-[color-mix(in_srgb,var(--lq-highlight)_40%,transparent)]",
        )}
      >
        <LinkLike
          {...props}
          className={cn(
            "inline-flex grow cursor-pointer items-center justify-center font-medium leading-tight whitespace-nowrap text-[var(--lq-text)] outline-none",
            iconOnly ? "size-full p-0" : GLASS_CONTENT[size],
          )}
        >
          {children}
        </LinkLike>
      </LiquiGlass>
    );
  }

  const style: CSSProperties = {
    ["--lq-r" as string]: `${glass?.radius ?? BUTTON_GLASS.radius}px`,
    ["--lq-h" as string]: `${SOLID_HEIGHT[size]}px`,
    ...props.style,
  };

  return (
    <LinkLike
      {...props}
      style={style}
      className={cn(
        buttonVariants({ variant, size }),
        "cursor-pointer",
        "focus-visible:outline-solid",
        "touch-target",
        size === "sm" && "touch-target-sm",
        variant === "accent" && "dark:text-deep-teal",
        fullWidth && "w-full",
        className,
      )}
    >
      {children}
    </LinkLike>
  );
}

export default function Button(props: ButtonProps) {
  if (isLinkProps(props)) return <LinkButton {...props} />;
  return <NativeButton {...props} />;
}
