"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "@/app/auth/actions";
import {
  GlassMenu,
  GlassMenuContent,
  GlassMenuGroup,
  GlassMenuItem,
  GlassMenuLabel,
  GlassMenuSeparator,
  GlassMenuTrigger,
} from "@/components/liquid-glass/glass-menu";
import { getGlassEngine, QUICK } from "@/components/liquid-glass/engine";

// The kit only offers default (slow, 0.94/0.56 s) or quick (0.40/0.27 s) menu
// tempo; a middle pace feels responsive without snapping.
QUICK.menu.open = 0.68;
QUICK.menu.close = 0.4;

function UserIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c.8-3.4 3.5-5.5 7-5.5s6.2 2.1 7 5.5" strokeLinecap="round" />
    </svg>
  );
}

export default function AccountMenuClient({
  displayName,
  email,
  initial,
}: {
  displayName: string;
  email: string | null;
  initial: string;
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [avatarVisible, setAvatarVisible] = useState(false);
  const triggerLabel = displayName ? `Account menu for ${displayName}` : "Account menu";
  const avatar = initial ? initial : <UserIcon />;

  // The vendored grow popup turns on choice glow and pointer light for its
  // surface; the account menu should feel flat, so strip both from its panel.
  useEffect(() => {
    const engine = getGlassEngine();
    if (!engine) return undefined;
    const add = engine.add;
    engine.add = (view) => {
      if (view.canvas.closest(".account-menu-surface")) {
        view.choices = false;
        const lens = view.lens;
        view.lens = (refresh) => {
          const result = lens(refresh);
          if (result) result.pointerLight = false;
          return result;
        };
      }
      add(view);
    };
    return () => {
      engine.add = add;
    };
  }, []);

  // Modal menus would block scrolling; this popover lets the page scroll, so
  // close it on the first scroll gesture instead of keeping the glass layer
  // repainting under a moving page (especially costly on phones).
  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = () => setMenuOpen(false);
    const options = { passive: true } as const;
    window.addEventListener("scroll", close, { passive: true, capture: true });
    window.addEventListener("wheel", close, options);
    window.addEventListener("touchmove", close, options);
    return () => {
      window.removeEventListener("scroll", close, { capture: true });
      window.removeEventListener("wheel", close);
      window.removeEventListener("touchmove", close);
    };
  }, [menuOpen]);

  return (
    <>
      <form id="account-signout-form" action={signOut} className="hidden" />
      <div className="relative inline-flex size-12 shrink-0 items-center justify-center">
        <GlassMenu
          modal={false}
          tempo="quick"
          open={menuOpen}
          onOpenChange={(nextOpen) => {
            setMenuOpen(nextOpen);
            if (nextOpen) {
              setAvatarVisible(true);
              router.prefetch("/challenges");
              router.prefetch("/settings");
            }
          }}
          onOpenChangeComplete={(nextOpen) => {
            if (!nextOpen) setAvatarVisible(false);
          }}
        >
          <GlassMenuTrigger aria-label={triggerLabel} className="w-12 !px-0 text-base">
            {avatar}
          </GlassMenuTrigger>
          <GlassMenuContent align="end" sideOffset={8} className="account-menu-surface w-64 max-w-[calc(100vw-2rem)]">
          <GlassMenuGroup>
            <GlassMenuLabel className="py-2 text-sm font-medium tracking-normal opacity-100">
              <span className="block truncate">{displayName || "Your account"}</span>
              {email ? (
                <span className="mt-0.5 block truncate text-xs font-medium text-[var(--lq-text-dim)]">
                  {email}
                </span>
              ) : null}
            </GlassMenuLabel>
          </GlassMenuGroup>
          <GlassMenuSeparator />
          <GlassMenuItem onSelect={() => router.push("/challenges", { scroll: false })}>
            Challenges
          </GlassMenuItem>
          <GlassMenuItem onSelect={() => router.push("/settings", { scroll: false })}>
            Account settings
          </GlassMenuItem>
          <GlassMenuItem
            onSelect={() => {
              const form = document.getElementById("account-signout-form");
              if (form instanceof HTMLFormElement) form.requestSubmit();
            }}
          >
            Sign out
          </GlassMenuItem>
          </GlassMenuContent>
        </GlassMenu>
        {avatarVisible ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-full border border-black/10 bg-white/60 text-base font-medium text-neutral-900 backdrop-blur-md dark:border-white/15 dark:bg-white/10 dark:text-white"
          >
            {avatar}
          </span>
        ) : null}
      </div>
    </>
  );
}
