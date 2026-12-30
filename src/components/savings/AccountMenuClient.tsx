"use client";

import Link from "next/link";
import { Menu } from "@base-ui/react/menu";
import { signOut } from "@/app/auth/actions";
import GlassSurface from "@/components/ui/GlassSurface";

const itemClass =
  "flex min-h-11 w-full cursor-pointer items-center rounded-compact px-3 text-left text-sm font-semibold text-deep-teal outline-none transition-colors duration-150 data-[highlighted]:bg-jade/10 data-[highlighted]:text-jade dark:text-white dark:data-[highlighted]:bg-white/10 dark:data-[highlighted]:text-mint";

const triggerClass =
  "inline-flex size-11 aspect-square shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-pill border border-deep-teal/15 bg-white/80 text-sm font-bold text-deep-teal shadow-sm backdrop-blur-md transition duration-150 ease-[var(--ease-ios)] hover:border-jade hover:text-jade focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-jade motion-safe:active:scale-[0.97] data-[popup-open]:border-jade dark:border-white/15 dark:bg-white/10 dark:text-white dark:hover:border-mint dark:hover:text-mint dark:focus-visible:outline-mint dark:data-[popup-open]:border-mint";

function UserIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c.8-3.4 3.5-5.5 7-5.5s6.2 2.1 7 5.5" strokeLinecap="round" />
    </svg>
  );
}

export default function AccountMenuClient({ displayName, email, initial }) {
  const triggerLabel = displayName ? `Account menu for ${displayName}` : "Account menu";

  return (
    <>
      <form id="account-signout-form" action={signOut} className="hidden" />
      <Menu.Root modal={false}>
        <Menu.Trigger type="button" aria-label={triggerLabel} className={triggerClass}>
          {initial ? (
            <span aria-hidden="true" className="leading-none">
              {initial}
            </span>
          ) : (
            <UserIcon />
          )}
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
            <Menu.Popup className="w-64 max-w-[calc(100vw-2rem)] origin-top-right outline-none transition-[opacity,scale] duration-[180ms] ease-[var(--ease-ios)] data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 motion-reduce:transition-none">
              <GlassSurface contentClassName="p-2">
                <div className="px-3 py-2">
                  <p className="truncate text-sm font-bold">{displayName || "Your account"}</p>
                  {email ? <p className="mt-0.5 truncate text-xs opacity-70">{email}</p> : null}
                </div>
                <Menu.Separator className="my-1 h-px bg-deep-teal/10 dark:bg-white/10" />
                <Menu.LinkItem
                  closeOnClick
                  render={<Link href="/challenges" scroll={false} />}
                  className={itemClass}
                >
                  Challenges
                </Menu.LinkItem>
                <Menu.LinkItem
                  closeOnClick
                  render={<Link href="/settings" scroll={false} />}
                  className={itemClass}
                >
                  Account settings
                </Menu.LinkItem>
                <Menu.Item
                  nativeButton
                  closeOnClick={false}
                  render={<button type="submit" form="account-signout-form" />}
                  className={itemClass}
                >
                  Sign out
                </Menu.Item>
              </GlassSurface>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </>
  );
}
