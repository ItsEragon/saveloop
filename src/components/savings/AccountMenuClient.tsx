"use client";

import { useState } from "react";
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
  const triggerLabel = displayName ? `Account menu for ${displayName}` : "Account menu";
  const avatar = initial ? initial : <UserIcon />;

  return (
    <>
      <form id="account-signout-form" action={signOut} className="hidden" />
      <div className="relative inline-flex size-12 shrink-0 items-center justify-center">
        <GlassMenu
          modal={false}
          onOpenChange={(open) => {
            if (open) setMenuOpen(true);
          }}
          onOpenChangeComplete={(open) => {
            if (!open) setMenuOpen(false);
          }}
        >
          <GlassMenuTrigger aria-label={triggerLabel} className="w-12 !px-0 text-base">
            {avatar}
          </GlassMenuTrigger>
          <GlassMenuContent align="end" sideOffset={8} className="w-64 max-w-[calc(100vw-2rem)]">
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
        {menuOpen ? (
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
