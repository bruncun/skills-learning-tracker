"use client";

import { CalendarDays } from "lucide-react";
import { Popover } from "radix-ui";
// eslint-disable-next-line no-restricted-imports -- the calendar has its own Suspense below
import { lazy, Suspense, useEffect, useState } from "react";
import "react-day-picker/style.css"; // here, so globals.css still comes after it
import { addDays } from "@/lib/dates";
import { friendlyDay } from "@/lib/format";
import { report } from "@/lib/report";

type Props = { value: string; today: string; onChange: (day: string) => void };

// A lot of code, so it waits until a form opens instead of slowing down every visit.
const loadCalendar = () => import("./calendar");
const Calendar = lazy<React.ComponentType<Props>>(() =>
  loadCalendar().catch((cause) => {
    report(cause, "load the calendar");
    return { default: PlainDate };
  }),
);

/** The browser's own, for when the calendar can't be loaded. */
const PlainDate = ({ value, today, onChange }: Props) => (
  <input type="date" autoFocus aria-label="Date" className="field" max={today} defaultValue={value} onBlur={({ target }) => target.value && target.value <= today && onChange(target.value)} />
);

const CHIP = "chip flex-auto px-2.5 whitespace-nowrap @min-[22rem]:px-4";

export function DateField({ value, today, onChange }: Props) {
  const [open, setOpen] = useState(false);
  useEffect(() => void loadCalendar().catch(() => {}), []); // ready by the time someone asks for it
  const yesterday = addDays(today, -1);
  const other = value !== today && value !== yesterday;

  return (
    <fieldset>
      <legend className="field-label">Date</legend>
      {/* one row on every phone, unless the text is enlarged: the chips share the width, and the icon gives way on the narrowest */}
      <div className="flex gap-2 @max-[17rem]:flex-wrap">
        {[today, yesterday].map((day) => (
          <button key={day} type="button" aria-pressed={value === day} className={CHIP} onClick={() => onChange(day)}>
            {friendlyDay(day, today)}
          </button>
        ))}
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger type="button" aria-pressed={other} className={CHIP}>
            <CalendarDays className="size-4 shrink-0 @max-[19.3rem]:hidden" aria-hidden />
            {other ? friendlyDay(value, today) : "Another day"}
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content aria-label="Choose a date" sideOffset={8} collisionPadding={12} className="card pop z-[60] p-3">
              <Suspense fallback={<div className="h-72 w-70" />}>
                <Calendar
                  value={value}
                  today={today}
                  onChange={(day) => {
                    onChange(day);
                    setOpen(false);
                  }}
                />
              </Suspense>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </fieldset>
  );
}
