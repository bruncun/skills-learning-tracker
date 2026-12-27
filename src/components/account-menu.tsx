"use client";

import { LogOut, Monitor, Moon, Sun, UserPlus } from "lucide-react";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import { setTheme, type Theme, useTheme } from "@/lib/theme";

const THEMES = [
  ["system", "System", Monitor],
  ["light", "Light", Sun],
  ["dark", "Dark", Moon],
] as const;

const ITEM = "flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm outline-none data-highlighted:bg-bg-tertiary";

export function AccountMenu({ name, guest, onSignOut }: { name: string; guest?: boolean; onSignOut: () => void }) {
  const theme = useTheme();
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger aria-label="Account menu" className="font-heading flex size-11 items-center justify-center rounded-full bg-bg-tertiary font-bold uppercase">
        {name.trim().charAt(0)}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="card pop z-50 min-w-48 p-1.5">
          <DropdownMenu.Label className="px-3 py-2 text-sm text-text-secondary">{name}</DropdownMenu.Label>
          <DropdownMenu.RadioGroup aria-label="Theme" value={theme} onValueChange={(value) => setTheme(value as Theme)} className="mb-1.5 grid grid-cols-3 gap-1 rounded-xl bg-bg-tertiary p-1">
            {THEMES.map(([value, label, Icon]) => (
              <DropdownMenu.RadioItem
                key={value}
                value={value}
                onSelect={(event) => event.preventDefault()}
                className="flex min-h-14 min-w-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium text-text-secondary outline-none data-highlighted:text-text-primary data-highlighted:ring-2 data-highlighted:ring-border data-[state=checked]:bg-raised data-[state=checked]:text-text-primary data-[state=checked]:shadow-sm"
              >
                <Icon className="size-4" aria-hidden /> {label}
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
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
