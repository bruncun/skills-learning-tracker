"use client";

import { LogOut } from "lucide-react";
import { DropdownMenu } from "radix-ui";

export function AccountMenu({ name, onSignOut }: { name: string; onSignOut: () => void }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger aria-label="Account menu" className="font-heading flex size-11 items-center justify-center rounded-full bg-bg-tertiary font-bold uppercase">
        {name.trim().charAt(0) || "?"}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="card pop z-50 min-w-48 p-1.5">
          <DropdownMenu.Label className="px-3 py-2 text-sm text-text-secondary">{name}</DropdownMenu.Label>
          <DropdownMenu.Item onSelect={onSignOut} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm outline-none data-highlighted:bg-bg-tertiary">
            <LogOut className="size-4" aria-hidden /> Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
