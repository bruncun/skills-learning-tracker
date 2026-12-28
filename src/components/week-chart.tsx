import type { Session, Skill } from "@/lib/data";
import { addDays, mondayOf } from "@/lib/dates";
import { formatDuration } from "@/lib/duration";
import { friendlyDay, weekdayLetter } from "@/lib/format";
import { total } from "@/lib/stats";

const LEAST = 60; // minutes for a full bar, so one short session doesn't look like a big day

/** Each day of this week in the colors of its skills, in front of the same day last week. The flames of a streak are the days' labels. */
export function WeekChart({ skills, sessions, today }: { skills: Skill[]; sessions: Session[]; today: string }) {
  const on = (day: string) => sessions.filter((s) => s.practiced_on === day);
  const days = Array.from({ length: 7 }, (_, i) => addDays(mondayOf(today), i)).map((day) => {
    const own = on(day);
    return {
      day,
      minutes: total(own),
      before: total(on(addDays(day, -7))),
      parts: skills.map((skill) => ({ skill, minutes: total(own.filter((s) => s.skill_id === skill.id)) })).filter((part) => part.minutes > 0),
    };
  });
  const most = Math.max(LEAST, ...days.flatMap(({ minutes, before }) => [minutes, before]));
  const height = (minutes: number) => ({ height: `${(minutes / most) * 100}%` });

  return (
    <ol aria-label="This week by day" className="grid min-w-0 flex-1 grid-cols-7 gap-2">
      {days.map(({ day, minutes, before, parts }) => (
        <li key={day} className="flex flex-col items-center gap-1.5">
          <span aria-hidden data-mask="bars" className="relative h-16 w-full max-w-9">
            <span className="absolute inset-x-0 bottom-0 rounded-md bg-text-primary/8 in-data-[contrast=more]:border in-data-[contrast=more]:border-border" style={height(before)} />
            <span className="absolute inset-x-0 bottom-0 flex flex-col-reverse gap-px overflow-hidden rounded-md motion-safe:transition-[height] motion-safe:duration-500" style={height(minutes)}>
              {parts.map(({ skill, minutes: own }) => (
                <span key={skill.id} className="min-h-0.5 forced-color-adjust-none" style={{ flex: own, background: skill.color }} />
              ))}
            </span>
          </span>
          <span
            data-mask="shape"
            className={`relative flex size-6 items-center justify-center rounded-full border text-xs font-medium ${minutes ? "border-transparent text-black in-data-[contrast=more]:text-surface" : day === today ? "border-dashed border-streak" : "border-transparent text-text-secondary"}`}
          >
            <span aria-hidden className={`light-up absolute -inset-px rounded-full bg-streak ${minutes ? "" : "scale-0"}`} />
            <span aria-hidden className="relative">{weekdayLetter(day)}</span>
            <span className="sr-only">
              {`${friendlyDay(day, today)}: ${minutes ? parts.map((part) => `${part.skill.name} ${formatDuration(part.minutes)}`).join(", ") : "no practice"}. Last week: ${before ? formatDuration(before) : "none"}`}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}
