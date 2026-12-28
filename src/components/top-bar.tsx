import { AccountMenu } from "./account-menu";
import { NewSession } from "./new-session";
import { TimerBar } from "./timer";
import { Logo } from "./parts";
import type { ViewProps } from "./views";

export function TopBar({ name, guest, timer, onStart, onLog, onDisplay, onExport, onSignOut }: Pick<ViewProps, "name" | "guest" | "timer" | "onDisplay" | "onExport" | "onSignOut"> & { onStart: () => void; onLog: () => void }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg-primary/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-content items-center justify-between gap-6 px-8">
        <Logo />
        <div className="flex min-w-0 items-center gap-3">
          {timer && <TimerBar {...timer} />}
          <NewSession timer={timer} onStart={onStart} onLog={onLog} />
          <AccountMenu name={name} guest={guest} onDisplay={onDisplay} onExport={onExport} onSignOut={onSignOut} />
        </div>
      </div>
    </header>
  );
}
