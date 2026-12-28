"use client";

import { CircleCheck, Flame, Target } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import type { Cheer } from "@/lib/cheer";
import { formatDuration } from "@/lib/duration";

// Movement that answers something the person did. Nothing here plays when a page loads, and
// with reduced motion every piece simply shows its end state.

const FORMATS = {
  number: String,
  duration: formatDuration,
  percent: (value: number) => `${value}%`,
};
const COUNT_DELAY = 120; // lets a closing form get out of the way
const COUNT_TIME = 700;

/**
 * A number that counts to its new value when it changes. It writes to the page directly,
 * so counting doesn't render anything again.
 */
export function CountUp({ value, as = "number" }: { value: number; as?: keyof typeof FORMATS }) {
  const element = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);

  useLayoutEffect(() => {
    const from = shown.current;
    if (from === value) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.current = value;
      return;
    }
    const start = performance.now() + COUNT_DELAY;
    let frame = 0;
    const draw = (now: number) => {
      const time = Math.min(1, Math.max(0, (now - start) / COUNT_TIME));
      shown.current = from + (value - from) * (1 - (1 - time) ** 3);
      if (element.current) element.current.textContent = FORMATS[as](Math.round(shown.current));
      if (time < 1) frame = requestAnimationFrame(draw);
    };
    draw(performance.now()); // before the browser paints the new value
    return () => cancelAnimationFrame(frame);
  }, [value, as]);

  return <span ref={element}>{FORMATS[as](value)}</span>;
}

/** A ring and sparks, flying out from the middle of the nearest positioned parent. They take up no room. */
function Sparks({ big }: { big?: boolean }) {
  const count = big ? 20 : 10;
  return (
    <span aria-hidden className="sparks">
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * 2 * Math.PI;
        const reach = (big ? 3.5 : 2.5) * (i % 2 ? 1 : 0.7);
        return (
          <i
            key={i}
            style={{
              "--x": `${(Math.cos(angle) * reach).toFixed(2)}rem`,
              "--y": `${(Math.sin(angle) * reach - 0.75).toFixed(2)}rem`,
              animationDelay: `${150 + (i % 3) * 50}ms`,
            } as React.CSSProperties}
          />
        );
      })}
    </span>
  );
}

/** Sparks each time `level` goes up. */
export function Burst({ level, big }: { level: number; big?: boolean }) {
  const [seen, setSeen] = useState(level);
  const [run, setRun] = useState(0);
  if (level !== seen) {
    setSeen(level);
    setRun(level > seen ? run + 1 : 0);
  }
  return run > 0 && <Sparks key={run} big={big} />;
}

const ICONS = { plain: CircleCheck, streak: Flame, goal: Target };

/** How long a message stays, in milliseconds. Its exit is part of this time. */
export const stayFor = (cheer: Cheer) => (cheer.question ? 12000 : cheer.notes.length > 0 ? 6000 : 4000);

/** The message after a change is made. */
export function CheerToast({ cheer, onReflect }: { cheer: Cheer; onReflect: () => void }) {
  const Icon = ICONS[cheer.kind];
  const plain = cheer.kind === "plain";
  return (
    <div className="card toast flex max-w-md items-center gap-3 px-4 py-3 text-sm" style={{ "--stay": `${stayFor(cheer)}ms` } as React.CSSProperties}>
      {plain ? (
        <Icon className="size-5 shrink-0 text-success" aria-hidden />
      ) : (
        <span className={`relative flex size-10 shrink-0 items-center justify-center rounded-full ${cheer.kind === "goal" ? "bg-accent/15 text-accent" : "bg-streak/20 text-streak"}`}>
          <Icon className={`flare size-6 ${cheer.kind === "streak" ? "fill-streak/30" : ""}`} aria-hidden />
          <Sparks big={cheer.big} />
        </span>
      )}
      <div>
        <p className="font-semibold">{cheer.title}</p>
        {cheer.notes.map((note) => <p key={note} className="text-text-secondary">{note}</p>)}
        {cheer.question && (
          <>
            <p className="mt-1">{cheer.question}</p>
            <button type="button" className="pointer-events-auto -mb-2 -ml-3 min-h-11 px-3 font-semibold text-accent hover:bg-bg-tertiary" onClick={onReflect}>
              Write it down
            </button>
          </>
        )}
      </div>
    </div>
  );
}
