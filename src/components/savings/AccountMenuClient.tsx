"use client";

import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { radii } from "@/config/radius";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLinkItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/liqui/menu";

const triggerClass =
  "inline-flex size-11 aspect-square shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-pill border border-deep-teal/15 bg-white/80 text-sm font-bold text-deep-teal shadow-sm backdrop-blur-md transition duration-150 ease-[var(--ease-ios)] hover:border-jade hover:text-jade focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade motion-safe:active:scale-[0.97] data-[popup-open]:border-jade dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:border-mint dark:hover:text-mint dark:focus-visible:outline-mint dark:data-[popup-open]:border-mint";

const itemClass = "min-h-11 rounded-compact px-3 text-sm leading-normal font-semibold";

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
  const triggerLabel = displayName ? `Account menu for ${displayName}` : "Account menu";

  return (
    <>
      <form id="account-signout-form" action={signOut} className="hidden" />
      <Menu modal={false}>
        <MenuTrigger type="button" aria-label={triggerLabel} className={triggerClass}>
          {initial ? (
            <span aria-hidden="true" className="leading-none">
              {initial}
            </span>
          ) : (
            <UserIcon />
          )}
        </MenuTrigger>
        <MenuContent
          align="end"
          sideOffset={8}
          glass={{ radius: radii.surface }}
          contentClassName="p-2"
          className="w-64 max-w-[calc(100vw-2rem)]"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-bold text-[var(--lq-text)]">
              {displayName || "Your account"}
            </p>
            {email ? (
              <p className="mt-0.5 truncate text-xs text-[var(--lq-text-dim)]">{email}</p>
            ) : null}
          </div>
          <MenuSeparator className="mx-0 my-1" />
          <MenuLinkItem
            closeOnClick
            render={<Link href="/challenges" scroll={false} />}
            className={itemClass}
          >
            Challenges
          </MenuLinkItem>
          <MenuLinkItem
            closeOnClick
            render={<Link href="/settings" scroll={false} />}
            className={itemClass}
          >
            Account settings
          </MenuLinkItem>
          <MenuItem
            nativeButton
            closeOnClick={false}
            className={itemClass}
            render={<button type="submit" form="account-signout-form" />}
          >
            Sign out
          </MenuItem>
        </MenuContent>
      </Menu>
    </>
  );
}
