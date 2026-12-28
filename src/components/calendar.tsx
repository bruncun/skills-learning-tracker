import { DayPicker } from "react-day-picker";
import { toDay } from "@/lib/dates";
import { longDay } from "@/lib/format";

const toDate = (day: string) => new Date(`${day}T12:00:00`);

/** Any day up to today. Loaded apart from the dashboard (date-field.tsx), because it is a lot of code. */
export default function Calendar({ value, today, onChange }: { value: string; today: string; onChange: (day: string) => void }) {
  return (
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
      onSelect={(date) => onChange(toDay(date))}
    />
  );
}
