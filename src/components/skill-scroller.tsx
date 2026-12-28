"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const ROWS = 3;

/**
 * Skills in a tile that keeps its size: three rows, and more columns to the side as there are more.
 * `columns` is how many fit. The next one peeks out when there are more.
 */
export function SkillScroller({ id, title, count, columns, action, className = "", children }: {
  id: string;
  title: string;
  count: number;
  columns: number;
  action: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState({ start: true, end: false });
  const rows = Math.min(ROWS, Math.ceil(count / columns));
  const more = count > columns * rows;
  const width = `calc((100% - ${(columns - 1) * 0.5}rem) / ${columns}${more ? ` - ${columns > 1 ? 1.25 : 1.75}rem` : ""})`;

  const measure = ({ scrollLeft, clientWidth, scrollWidth }: HTMLElement) => setAt({ start: scrollLeft < 8, end: scrollLeft + clientWidth > scrollWidth - 8 });
  const turn = (by: number) => list.current?.scrollBy({ left: by * list.current.clientWidth * 0.8, behavior: document.documentElement.dataset.motion === "full" ? "smooth" : "instant" });

  // a new skill goes last, so show it
  const before = useRef(count);
  useEffect(() => {
    if (count > before.current) list.current?.scrollTo({ left: list.current.scrollWidth });
    before.current = count;
  }, [count]);

  return (
    <section aria-labelledby={id} className={`card flex min-w-0 flex-col gap-1.5 ${className}`}>
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h2 id={id} className="text-base font-semibold">{title}</h2>
        <div className="flex items-center gap-1">
          {more && (
            <div className="flex max-md:hidden">
              <button type="button" aria-label="Earlier skills" disabled={at.start} className="btn btn-bare btn-sm btn-icon disabled:opacity-30" onClick={() => turn(-1)}><ChevronLeft className="size-4" /></button>
              <button type="button" aria-label="More skills" disabled={at.end} className="btn btn-bare btn-sm btn-icon disabled:opacity-30" onClick={() => turn(1)}><ChevronRight className="size-4" /></button>
            </div>
          )}
          {action}
        </div>
      </div>
      {/* it only scrolls sideways, and lines up with the title: rows have room inside for their hover color */}
      <ul
        ref={list}
        onScroll={(event) => measure(event.currentTarget)}
        style={{ gridAutoColumns: width, gridTemplateRows: `repeat(${rows}, auto)` }}
        className={`-mx-2 grid snap-x grid-flow-col gap-x-2 overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] ${more && !at.end ? "mask-r-from-[calc(100%-2.5rem)]" : ""} ${more && !at.start ? "mask-l-from-[calc(100%-2.5rem)]" : ""}`}
      >
        {children}
      </ul>
    </section>
  );
}
