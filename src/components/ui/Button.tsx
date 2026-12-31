"use client";

import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import GlassButton from "@/components/liquid-glass/glass-button";
import { cn } from "@/lib/utils";

type ButtonVariant = "glass" | "accent" | "danger";
type ButtonSize = "sm" | "md";

type SharedProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children?: ReactNode;
  /** Kept for call-site compatibility; glass tuning now lives in the kit. */
  glass?: unknown;
  iconOnly?: boolean;
  fullWidth?: boolean;
};

type GlassOwnProps = ComponentProps<typeof GlassButton>;

type NativeButtonProps = Omit<
  GlassOwnProps,
  "children" | "className" | "size" | "material" | "asChild"
> &
  SharedProps & { href?: undefined };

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

function buttonTone(variant: ButtonVariant) {
  if (variant === "accent") return "border-0 bg-jade text-white dark:bg-mint dark:text-deep-teal";
  if (variant === "danger") return "border-0 bg-red-600 text-white";
  return "";
}

function ButtonLink({
  href,
  download,
  target,
  rel,
  scroll,
  prefetch,
  replace,
  children,
  ...rest
}: NativeLinkProps) {
  const {
    variant: _variant,
    size: _size,
    glass: _glass,
    iconOnly: _iconOnly,
    fullWidth: _fullWidth,
    className,
    ...anchorProps
  } = rest;
  void _variant;
  void _size;
  void _glass;
  void _iconOnly;
  void _fullWidth;
  if (isExternalHref(href, download, target)) {
    return (
      <a href={href} download={download} target={target} rel={rel} {...anchorProps} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} scroll={scroll} prefetch={prefetch} replace={replace} {...anchorProps} className={className}>
      {children}
    </Link>
  );
}

export default function Button(props: ButtonProps) {
  const { variant = "glass", size = "md", className, children, glass, iconOnly, fullWidth } = props;
  void glass;
  const glassClassName = cn(
    "touch-target",
    buttonTone(variant),
    iconOnly && "w-12 !px-0",
    fullWidth && "w-full",
    className,
  );
  const glassSize = size === "sm" ? "md" : "lg";
  const material = variant === "glass" ? "clear" : "tinted";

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
      iconOnly: _iconOnly,
      fullWidth: _fullWidth,
      className: _className,
      children: _children,
      ...anchor
    } = props;
    void _variant;
    void _size;
    void _glass;
    void _iconOnly;
    void _fullWidth;
    void _className;
    void _children;
    return (
      <GlassButton
        asChild
        material={material}
        size={glassSize}
        pull={!iconOnly}
        className={glassClassName}
        {...(anchor as Omit<GlassOwnProps, "children" | "className" | "size" | "material" | "asChild">)}
      >
        <ButtonLink
          href={href}
          scroll={scroll}
          prefetch={prefetch}
          replace={replace}
          download={download}
          target={target}
          rel={rel}
        >
          {children}
        </ButtonLink>
      </GlassButton>
    );
  }

  const {
    variant: _variant,
    size: _size,
    glass: _glass,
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
  void _iconOnly;
  void _fullWidth;
  void _className;
  void _children;
  void _href;
  return (
    <GlassButton
      material={material}
      size={glassSize}
      pull={!iconOnly}
      className={glassClassName}
      {...(rest as Omit<GlassOwnProps, "children" | "className" | "size" | "material" | "asChild">)}
    >
      {children}
    </GlassButton>
  );
}
