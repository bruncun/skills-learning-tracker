import type { Data } from "./data";

/** Quoted only when it has to be. */
const cell = (value: string | number) => (/[",\r\n]/.test(String(value)) ? `"${String(value).replaceAll('"', '""')}"` : String(value));

/** One row per session, for spreadsheets. */
export function toCsv({ skills, sessions }: Data): string {
  const names = new Map(skills.map((skill) => [skill.id, skill.name]));
  const rows = sessions.map((s) => [s.practiced_on, names.get(s.skill_id) ?? "", s.duration_minutes, s.notes ?? ""]);
  // Excel only reads accents correctly when the file starts with this mark
  return `\uFEFF${[["Date", "Skill", "Minutes", "Notes"], ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
}

/** Everything, in the same shape as data/sample-skills.json. */
export function toJson({ skills, sessions }: Data): string {
  return JSON.stringify(
    {
      skills: skills.map(({ id, name, color, goal_type, goal_hours, created_at }) => ({
        id,
        name,
        color,
        goal: goal_type && goal_hours ? { type: goal_type, targetHours: goal_hours } : null,
        createdAt: created_at,
      })),
      sessions: sessions.map(({ id, skill_id, practiced_on, duration_minutes, notes, created_at }) => ({
        id,
        skillId: skill_id,
        date: practiced_on,
        durationMinutes: duration_minutes,
        notes,
        createdAt: created_at,
      })),
    },
    null,
    2,
  );
}

/** Saves a file made in the browser. Nothing is uploaded. */
export function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000); // Safari reads it after the click
}
