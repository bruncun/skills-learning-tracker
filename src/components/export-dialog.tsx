"use client";

import { Braces, Download, Table } from "lucide-react";
import type { Data } from "@/lib/data";
import { download, toCsv, toJson } from "@/lib/export";
import { plural } from "@/lib/format";
import { Modal } from "./ui";

const FORMATS = [
  { type: "text/csv", end: "csv", label: "CSV", text: "Every session, for a spreadsheet", icon: Table, make: toCsv },
  { type: "application/json", end: "json", label: "JSON", text: "Sessions, skills and goals, for a backup", icon: Braces, make: toJson },
];

export function ExportDialog({ skills, sessions, today, onClose }: Data & { today: string; onClose: () => void }) {
  return (
    <Modal title="Export your data" onClose={onClose}>
      <p className="mb-4 text-sm text-text-secondary">{plural(sessions.length, "session")} across {plural(skills.length, "skill")}, including your notes.</p>
      <ul className="flex flex-col gap-3">
        {FORMATS.map(({ type, end, label, text, icon: Icon, make }) => (
          <li key={end}>
            <button
              type="button"
              className="flex min-h-18 w-full items-center gap-4 rounded-xl border border-border px-4 py-3 text-left hover:bg-bg-tertiary"
              onClick={() => {
                download(new File([make({ skills, sessions })], `practice-${today}.${end}`, { type }));
                onClose();
              }}
            >
              <Icon className="size-5 shrink-0 text-accent" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">Download {label}</span>
                <span className="block text-sm text-text-secondary">{text}</span>
              </span>
              <Download className="size-4 shrink-0 text-text-secondary" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
