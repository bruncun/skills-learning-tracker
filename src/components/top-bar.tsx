import { Plus } from "lucide-react";
import { AccountMenu } from "./account-menu";
import { TimerBar } from "./timer";
import { Logo } from "./ui";
import type { ViewProps } from "./views";

export function TopBar({ name, guest, timer, onLog, onSignOut }: Pick<ViewProps, "name" | "guest" | "timer" | "onSignOut"> & { onLog: () => void }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg-primary/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-content items-center justify-between px-8">
        <Logo />
        <div className="flex items-center gap-3">
          {timer && <TimerBar {...timer} />}
          <button type="button" className="btn btn-primary" onClick={onLog}>
            <Plus className="size-4" strokeWidth={3} aria-hidden /> Log session
          </button>
          <AccountMenu name={name} guest={guest} onSignOut={onSignOut} />
        </div>
      </div>
    </header>
  );
}
