"use client";

import { CalendarDays } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import { addDays, toDay } from "@/lib/dates";
import { friendlyDay, longDay } from "@/lib/format";

const toDate = (day: string) => new Date(`${day}T12:00:00`);

const CHIP = "chip flex-auto px-2.5 whitespace-nowrap @min-[19.3rem]:px-4";

export function DateField({ value, today, onChange }: { value: string; today: string; onChange: (day: string) => void }) {
  const [open, setOpen] = useState(false);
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
              <DayPicker
                mode="single"
                required
                autoFocus
                weekStartsOn={1}
                fixedWeeks // six rows every month, so the arrows never move
                selected={toDate(value)}
                defaultMonth={toDate(value)}
                labels={{
                  labelDayButton: (date, { today, selected }) =>
                    `${longDay(toDay(date))}${today ? ", today" : ""}${selected ? ", selected" : ""}`,
                }}
                disabled={{ after: toDate(today) }}
                endMonth={toDate(today)}
                onSelect={(date) => {
                  onChange(toDay(date));
                  setOpen(false);
                }}
              />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </fieldset>
  );
}
