import Link from "next/link";
import { AccountMenu } from "./account-menu";
import { NewSession } from "./new-session";
import { TimerBar } from "./timer";
import { Logo } from "./parts";
import type { ViewProps } from "./views";

export const SignUp = ({ className = "" }: { className?: string }) => (
  <Link href="/sign-up" className={`btn shrink-0 border border-accent/40 px-4 text-sm text-accent hover:border-accent hover:bg-accent/10 ${className}`}>Sign up</Link>
);

/** Floats over the page. In the demo it also says so, and offers an account. */
export function TopBar({ name, guest, timer, onStart, onLog, onDisplay, onExport, onSignOut }: Pick<ViewProps, "name" | "guest" | "timer" | "onDisplay" | "onExport" | "onSignOut"> & { onStart: () => void; onLog: () => void }) {
  return (
    <header className="@container sticky top-3 z-30 mx-auto w-full max-w-wide px-4 lg:px-6">
      <div className="glass flex min-h-14 items-center justify-between gap-4 rounded-[1.75rem] py-1 pr-1.5 pl-3">
        <div className="flex min-w-0 items-center gap-4">
          <Logo />
          {guest && !timer && <p className="hidden text-sm text-text-secondary @min-[62rem]:block">This data is made up, so change anything you like.</p>}
        </div>
        <div className="flex min-w-0 items-center gap-2">
          {timer && <TimerBar {...timer} />}
          {guest && <SignUp className="rounded-full" />}
          <NewSession timer={timer} onStart={onStart} onLog={onLog} />
          <AccountMenu name={name} guest={guest} onDisplay={onDisplay} onExport={onExport} onSignOut={onSignOut} />
        </div>
      </div>
    </header>
  );
}
