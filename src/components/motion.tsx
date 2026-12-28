"use client";

import { CircleCheck, Flame } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Cheer } from "@/lib/cheer";
import { isStill } from "@/lib/display";
import { formatDuration } from "@/lib/duration";

// Movement that answers something the person did. With reduced motion every piece simply
// shows its end state.

/** "arriving" while a page opens: its calendar lights up once, in CSS, from the first paint. */
export function useArriving(ready = true) {
  const [arriving, setArriving] = useState(true);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => setArriving(false), 1500);
    return () => clearTimeout(timer);
  }, [ready]);
  return arriving ? "arriving" : undefined;
}

const FORMATS = {
  number: String,
  duration: formatDuration,
  percent: (value: number) => `${value}%`,
};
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
    if (isStill()) {
      shown.current = value;
      return;
    }
    const start = performance.now();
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
function Sparks() {
  const count = 10;
  return (
    <span aria-hidden className="sparks">
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * 2 * Math.PI;
        const reach = 2.5 * (i % 2 ? 1 : 0.7);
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
export function Burst({ level }: { level: number }) {
  const [seen, setSeen] = useState(level);
  const [run, setRun] = useState(0);
  if (level !== seen) {
    setSeen(level);
    setRun(level > seen ? run + 1 : 0);
  }
  return run > 0 && <Sparks key={run} />;
}

/** How long a message stays, in milliseconds. */
export const stayFor = (cheer: Cheer) => (cheer.question ? 9000 : 4000);

/** The message after a change is made: a checkmark that draws itself, or a flame when a streak grew. */
export function CheerToast({ cheer }: { cheer: Cheer }) {
  return (
    <div className="card toast flex max-w-md items-center gap-3 px-4 py-3 text-sm">
      {cheer.streak ? (
        <span className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-streak/20 text-streak">
          <Flame className="flare size-6 fill-streak/30" aria-hidden />
          <Sparks />
        </span>
      ) : (
        <CircleCheck className="draw size-6 shrink-0 text-success" aria-hidden />
      )}
      <div>
        <p className="font-semibold">{cheer.title}</p>
        {cheer.streak && <p className="text-text-secondary">{cheer.streak}</p>}
        {cheer.milestone && <p className="text-text-secondary">{cheer.milestone}</p>}
        {cheer.question && <p className="mt-1">{cheer.question}</p>}
      </div>
    </div>
  );
}
