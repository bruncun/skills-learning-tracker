"use client";

import { Accessibility, Download, LogOut, Monitor, Moon, Sun, UserPlus } from "lucide-react";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import { firstLetter } from "@/lib/format";
import { setTheme, type Theme, useTheme } from "@/lib/theme";
import { MenuContent } from "./ui";
import type { ViewProps } from "./views";

const THEMES = [
  ["system", "System", Monitor],
  ["light", "Light", Sun],
  ["dark", "Dark", Moon],
] as const;

export function AccountMenu({ name, guest, onDisplay, onExport, onSignOut }: Pick<ViewProps, "name" | "guest" | "onDisplay" | "onExport" | "onSignOut">) {
  const theme = useTheme();
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger aria-label="Account menu" className="shrink-0 rounded-full">
        <span className="btn btn-quiet btn-icon btn-pill font-heading uppercase">{firstLetter(name)}</span>
      </DropdownMenu.Trigger>
      <MenuContent>
        <DropdownMenu.Label className="px-3 py-2 text-sm text-text-secondary">{name}</DropdownMenu.Label>
        <DropdownMenu.RadioGroup aria-label="Theme" value={theme} onValueChange={(value) => setTheme(value as Theme, guest)} className="mb-1.5 grid grid-cols-3 gap-1 rounded-xl bg-rest p-1">
          {THEMES.map(([value, label, Icon]) => (
            <DropdownMenu.RadioItem
              key={value}
              value={value}
              onSelect={(event) => event.preventDefault()}
              className="flex min-h-14 min-w-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium text-text-secondary outline-none data-highlighted:text-text-primary data-highlighted:ring-2 data-highlighted:ring-border data-[state=checked]:bg-raised data-[state=checked]:picked data-[state=checked]:text-text-primary data-[state=checked]:shadow-sm"
            >
              <Icon className="size-4" aria-hidden /> {label}
            </DropdownMenu.RadioItem>
          ))}
        </DropdownMenu.RadioGroup>
        <DropdownMenu.Item onSelect={onDisplay} className="menu-item gap-2">
          <Accessibility className="size-4" aria-hidden /> Accessibility
        </DropdownMenu.Item>
        <DropdownMenu.Item onSelect={onExport} className="menu-item gap-2">
          <Download className="size-4" aria-hidden /> Export your data
        </DropdownMenu.Item>
        {guest && (
          <DropdownMenu.Item asChild className="menu-item gap-2">
            <Link href="/sign-up"><UserPlus className="size-4" aria-hidden /> Create an account</Link>
          </DropdownMenu.Item>
        )}
        <DropdownMenu.Item onSelect={onSignOut} className="menu-item gap-2">
          <LogOut className="size-4" aria-hidden /> {guest ? "Leave the demo" : "Sign out"}
        </DropdownMenu.Item>
      </MenuContent>
    </DropdownMenu.Root>
  );
}
