"use client";

import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type ButtonVariant = "glass" | "accent" | "danger";
type ButtonSize = "sm" | "md";

type SharedProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children?: ReactNode;
  iconOnly?: boolean;
  fullWidth?: boolean;
  /** Kept for call-site compatibility with the previous kit button. */
  glass?: unknown;
  material?: string;
  surface?: string;
  tint?: number;
  pull?: boolean;
  tempo?: string;
  icon?: ReactNode;
  iconPosition?: string;
};

type NativeButtonProps = Omit<ComponentProps<"button">, "className" | "children"> & SharedProps & { href?: undefined };
type NativeLinkProps = Omit<ComponentProps<"a">, "href" | "className" | "children"> & {
  href: string;
  scroll?: boolean;
  prefetch?: boolean;
  replace?: boolean;
} & SharedProps;

type ButtonProps = NativeButtonProps | NativeLinkProps;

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

function buttonClasses({
  variant,
  size,
  iconOnly,
  fullWidth,
  className,
}: {
  variant: ButtonVariant;
  size: ButtonSize;
  iconOnly?: boolean;
  fullWidth?: boolean;
  className?: string;
}) {
  return cn(
    "touch-target inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap outline-none select-none transition-[scale,background-color,border-color,box-shadow,color] duration-150 ease-[var(--ease-ios)] focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:opacity-40 motion-reduce:active:scale-100 [&_svg]:shrink-0 dark:focus-visible:outline-mint",
    size === "sm" ? "h-10 gap-2 px-5 text-sm [&_svg]:size-4" : "h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]",
    iconOnly && "w-12 !px-0",
    fullWidth && "w-full",
    variant === "accent" && "border-0 bg-jade text-white hover:bg-[#006f55] dark:bg-mint dark:text-deep-teal dark:hover:bg-[#63ecc1]",
    variant === "danger" && "border-0 bg-red-600 text-white hover:bg-[#b91c1c]",
    variant === "glass" && "border border-deep-teal/10 bg-[#f2f7f5]/85 text-[var(--lq-text)] shadow-[0_8px_24px_rgba(24,35,34,0.08)] hover:border-jade/40 hover:bg-white/90 dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:border-mint/40 dark:hover:bg-white/15",
    className,
  );
}

export default function Button(props: ButtonProps) {
  const { variant = "glass", size = "md", className, children, iconOnly, fullWidth } = props;
  const classes = buttonClasses({ variant, size, iconOnly, fullWidth, className });

  if (isLinkProps(props)) {
    const {
      href,
      scroll,
      prefetch,
      replace,
      download,
      target,
      rel,
      variant: _variant,
      size: _size,
      glass: _glass,
      material: _material,
      surface: _surface,
      tint: _tint,
      pull: _pull,
      tempo: _tempo,
      icon: _icon,
      iconPosition: _iconPosition,
      iconOnly: _iconOnly,
      fullWidth: _fullWidth,
      className: _className,
      children: _children,
      ...anchor
    } = props;
    void _variant;
    void _size;
    void _glass;
    void _material;
    void _surface;
    void _tint;
    void _pull;
    void _tempo;
    void _icon;
    void _iconPosition;
    void _iconOnly;
    void _fullWidth;
    void _className;
    void _children;
    if (isExternalHref(href, download, target)) {
      return (
        <a href={href} download={download} target={target} rel={rel} {...anchor} className={classes}>
          {children}
        </a>
      );
    }
    return (
      <Link href={href} scroll={scroll} prefetch={prefetch} replace={replace} download={download} target={target} rel={rel} {...anchor} className={classes}>
        {children}
      </Link>
    );
  }

  const {
    variant: _variant,
    size: _size,
    glass: _glass,
    material: _material,
    surface: _surface,
    tint: _tint,
    pull: _pull,
    tempo: _tempo,
    icon: _icon,
    iconPosition: _iconPosition,
    iconOnly: _iconOnly,
    fullWidth: _fullWidth,
    className: _className,
    children: _children,
    href: _href,
    ...rest
  } = props;
  void _variant;
  void _size;
  void _glass;
  void _material;
  void _surface;
  void _tint;
  void _pull;
  void _tempo;
  void _icon;
  void _iconPosition;
  void _iconOnly;
  void _fullWidth;
  void _className;
  void _children;
  void _href;
  return (
    <button type="button" {...rest} className={classes}>
      {children}
    </button>
  );
}
