"use client";

import { LogOut, UserPlus } from "lucide-react";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";

const ITEM = "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm outline-none data-highlighted:bg-bg-tertiary";

export function AccountMenu({ name, guest, onSignOut }: { name: string; guest?: boolean; onSignOut: () => void }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger aria-label="Account menu" className="font-heading flex size-11 items-center justify-center rounded-full bg-bg-tertiary font-bold uppercase">
        {name.trim().charAt(0)}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="card pop z-50 min-w-48 p-1.5">
          <DropdownMenu.Label className="px-3 py-2 text-sm text-text-secondary">{name}</DropdownMenu.Label>
          {guest && (
            <DropdownMenu.Item asChild className={ITEM}>
              <Link href="/sign-up"><UserPlus className="size-4" aria-hidden /> Create an account</Link>
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Item onSelect={onSignOut} className={ITEM}>
            <LogOut className="size-4" aria-hidden /> {guest ? "Leave the demo" : "Sign out"}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
