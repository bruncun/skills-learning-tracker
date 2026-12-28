"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const ROWS = 2;

/**
 * Skills in a tile that keeps its size: two rows, and more columns to the side as there are more.
 * `columns` is how many fit, on a narrow and on a wide page. The next one peeks out when there are more.
 */
export function SkillScroller({ id, title, count, columns, action, className = "", children }: {
  id: string;
  title: string;
  count: number;
  columns: [narrow: number, wide: number];
  action: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState({ start: true, end: false });
  const rows = count > Math.max(...columns) ? ROWS : 1;
  const [narrow, wide] = columns.map((fit) => ({ fit, more: count > fit * rows }));
  const width = ({ fit, more }: typeof wide) => `calc((100% - ${(fit - 1) * 0.5}rem) / ${fit}${more ? " - 1rem" : ""})`;
  const arrows = narrow.more || wide.more;

  const measure = ({ scrollLeft, clientWidth, scrollWidth }: HTMLElement) => setAt({ start: scrollLeft < 8, end: scrollLeft + clientWidth > scrollWidth - 8 });
  const turn = (by: number) => list.current?.scrollBy({ left: by * list.current.clientWidth * 0.8, behavior: document.documentElement.dataset.motion === "full" ? "smooth" : "instant" });

  // a new skill goes last, so show it
  const before = useRef(count);
  useEffect(() => {
    if (count > before.current) list.current?.scrollTo({ left: list.current.scrollWidth });
    before.current = count;
  }, [count]);

  return (
    <section aria-labelledby={id} className={`card flex min-w-0 flex-col gap-2 ${className}`}>
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h2 id={id} className="text-base font-semibold">{title}</h2>
        <div className="flex items-center gap-1">
          {arrows && (
            <div className={`flex max-md:hidden ${wide.more ? "" : "@min-[72rem]:hidden"}`}>
              <button type="button" aria-label="Earlier skills" disabled={at.start} className="btn btn-bare btn-sm btn-icon disabled:opacity-30" onClick={() => turn(-1)}><ChevronLeft className="size-4" /></button>
              <button type="button" aria-label="More skills" disabled={at.end} className="btn btn-bare btn-sm btn-icon disabled:opacity-30" onClick={() => turn(1)}><ChevronRight className="size-4" /></button>
            </div>
          )}
          {action}
        </div>
      </div>
      {/* the padding is room for focus rings and for cards that rise */}
      <ul
        ref={list}
        onScroll={(event) => measure(event.currentTarget)}
        style={{ "--narrow": width(narrow), "--wide": width(wide), gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` } as React.CSSProperties}
        className={`-m-2 grid snap-x scroll-px-2 auto-cols-(--narrow) grid-flow-col gap-2 overflow-x-auto overscroll-x-contain p-2 [scrollbar-width:none] @min-[72rem]:auto-cols-(--wide) ${arrows && !at.end ? "mask-r-from-[calc(100%-2.5rem)]" : ""} ${arrows && !at.start ? "mask-l-from-[calc(100%-2.5rem)]" : ""} ${arrows && !wide.more ? "@min-[72rem]:mask-none" : ""}`}
      >
        {children}
      </ul>
    </section>
  );
}
