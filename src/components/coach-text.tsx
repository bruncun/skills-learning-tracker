import type { Coach } from "@/lib/use-coach";

/**
 * What the coach says under a chart. While AI writes, the app's own words hold the place, masked.
 * `room` is as many lines as the longest that AI may write (ROOM in summary.ts), so its words don't move what's below.
 */
export function CoachText({ coach: { status, late }, room, children }: { coach: Coach; room: string; children: string }) {
  const writing = status === "writing";
  return (
    <p aria-hidden={writing} className={`text-[0.9375rem] leading-normal text-pretty! ${room} ${writing ? "skeleton" : late ? "fade" : ""}`}>
      <span data-mask="text">{children}</span>
    </p>
  );
}
