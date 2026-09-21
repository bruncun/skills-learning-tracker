"use client";

import { AlertDialog, Dialog } from "@base-ui/react";
import { useEffect, useRef, useState } from "react";

import {
  Button,
  EditorDrawer,
  InlineFeedback,
  SelectField,
  TextareaField,
  TextField,
} from "@/components/ui";
import { useFocusInvalidControl } from "@/hooks/use-focus-invalid-control";
import type { Skill } from "@/features/skills/domain";

import {
  parseDuration,
  type Session,
  type SessionInput,
  type SessionsContract,
  type SessionValidationErrors,
} from "./domain";

export type SessionDefaultContext = { today: string; timezone: string };
export type SessionMutation =
  | { status: "failed"; type: "create" | "update" | "remove"; skillIds: string[] }
  | { status: "succeeded"; type: "create" | "update" | "remove"; skillIds: string[] };

type FormState = { skillId: string; duration: string; practiceDate: string; notes: string };
type VisibleSession = Session & { pending?: boolean };
type InitialState = {
  deleting?: Session;
  editing?: Session | "new";
  error?: string;
  fieldErrors?: SessionValidationErrors;
  form?: Partial<FormState>;
  notesExpanded?: boolean;
  pendingOperation?: "save" | "delete";
};

const presets = [
  ["15m", "15"],
  ["30m", "30"],
  ["45m", "45"],
  ["1h", "1h"],
] as const;

function browserDefaultContext(): SessionDefaultContext {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: timezone,
    year: "numeric",
  }).formatToParts(new Date());
  const values = Object.fromEntries(
    parts.filter((part) => part.type !== "literal").map((part) => [part.type, part.value]),
  );
  return { timezone, today: `${values.year}-${values.month}-${values.day}` };
}

export function recentSessions<T extends Session>(sessions: T[]): T[] {
  return sessions
    .toSorted(
      (left, right) =>
        right.practiceDate.localeCompare(left.practiceDate) ||
        right.createdAt.localeCompare(left.createdAt),
    )
    .slice(0, 5);
}

function formFor(
  session: Session | "new" | null,
  skills: Skill[],
  sessions: Session[],
  context: SessionDefaultContext,
): FormState {
  if (session && session !== "new") {
    return {
      duration: String(session.durationMinutes),
      notes: session.notes ?? "",
      practiceDate: session.practiceDate,
      skillId: session.skillId,
    };
  }
  return {
    duration: "",
    notes: "",
    practiceDate: context.today,
    skillId: recentSessions(sessions)[0]?.skillId ?? skills[0]?.id ?? "",
  };
}

function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    new Date(`${date}T12:00:00`),
  );
}

/** Client-owned session editor and five-item recent session list. */
export function SessionsView({
  contract,
  defaultContext,
  initialState,
  onMutation,
  skills,
}: Readonly<{
  contract: SessionsContract;
  defaultContext?: SessionDefaultContext;
  initialState?: InitialState;
  onMutation?: (mutation: SessionMutation) => void;
  skills: Skill[];
}>) {
  const context = defaultContext ?? browserDefaultContext();
  const [sessions, setSessions] = useState<VisibleSession[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Session | "new" | null>(initialState?.editing ?? null);
  const [deleting, setDeleting] = useState<Session | null>(initialState?.deleting ?? null);
  const [form, setForm] = useState<FormState>(() => ({
    ...formFor(initialState?.editing ?? null, skills, [], context),
    ...initialState?.form,
  }));
  const [fieldErrors, setFieldErrors] = useState<SessionValidationErrors>(
    initialState?.fieldErrors ?? {},
  );
  const [error, setError] = useState<string | null>(initialState?.error ?? null);
  const [pendingOperation, setPendingOperation] = useState<"save" | "delete" | null>(
    initialState?.pendingOperation ?? null,
  );
  const [notesExpanded, setNotesExpanded] = useState(initialState?.notesExpanded ?? false);
  const [announcement, setAnnouncement] = useState("");
  const focusTarget = useRef<keyof SessionValidationErrors | null>(null);

  const load = async () => {
    setLoadError(null);
    try {
      const response = await contract.list();
      if (response.ok) setSessions(response.value);
      else setLoadError(response.message);
    } catch {
      setLoadError("Sessions are unavailable. Try again.");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useFocusInvalidControl(fieldErrors, () => {
    const target = focusTarget.current;
    focusTarget.current = null;
    return target ? document.getElementById(`session-${target}`) : null;
  });

  const begin = (session: Session | "new") => {
    const knownSessions = sessions ?? [];
    setEditing(session);
    setDeleting(null);
    setError(null);
    setFieldErrors({});
    setNotesExpanded(session !== "new" && Boolean(session.notes));
    setForm(formFor(session, skills, knownSessions, context));
  };

  const updateField = <Field extends keyof FormState>(field: Field, value: FormState[Field]) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setError(null);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const errors: SessionValidationErrors = {};
    const duration = parseDuration(form.duration);
    if (!form.skillId) errors.skillId = "Select a skill.";
    if (!duration.ok) errors.duration = duration.message;
    if (form.practiceDate > context.today) errors.practiceDate = "Choose today or an earlier date.";
    if (Object.keys(errors).length > 0) {
      focusTarget.current = errors.skillId
        ? "skillId"
        : errors.duration
          ? "duration"
          : "practiceDate";
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setError(null);
    setPendingOperation("save");
    const input: SessionInput = { ...form, timezone: context.timezone };
    const previous = editing !== "new" ? editing : null;
    const temporary: VisibleSession | null =
      editing === "new" && duration.ok
        ? {
            createdAt: new Date().toISOString(),
            durationMinutes: duration.durationMinutes,
            id: `pending-${crypto.randomUUID()}`,
            notes: form.notes.trim() || null,
            pending: true,
            practiceDate: form.practiceDate,
            skillId: form.skillId,
            updatedAt: new Date().toISOString(),
          }
        : null;
    if (temporary) setSessions((current) => [temporary, ...(current ?? [])]);
    if (previous && duration.ok) {
      setSessions((current) =>
        (current ?? []).map((session) =>
          session.id === previous.id
            ? {
                ...session,
                durationMinutes: duration.durationMinutes,
                notes: form.notes.trim() || null,
                practiceDate: form.practiceDate,
                skillId: form.skillId,
              }
            : session,
        ),
      );
    }
    try {
      const response =
        editing === "new"
          ? await contract.create(input)
          : await contract.update(editing!.id, input);
      if (!response.ok) {
        if (temporary)
          setSessions(
            (current) => current?.filter((session) => session.id !== temporary.id) ?? null,
          );
        if (previous)
          setSessions((current) =>
            (current ?? []).map((session) => (session.id === previous.id ? previous : session)),
          );
        onMutation?.({
          status: "failed",
          type: editing === "new" ? "create" : "update",
          skillIds: [form.skillId, previous?.skillId].filter((id): id is string => Boolean(id)),
        });
        if (response.fieldErrors) {
          const first = ["skillId", "duration", "practiceDate", "notes"] as const;
          focusTarget.current = first.find((field) => response.fieldErrors?.[field]) ?? null;
          setFieldErrors(response.fieldErrors);
        } else setError(response.message);
        return;
      }
      setSessions((current) => {
        const remaining = (current ?? []).filter(
          (session) => session.id !== response.value.id && session.id !== temporary?.id,
        );
        return [response.value, ...remaining];
      });
      onMutation?.({
        status: "succeeded",
        type: editing === "new" ? "create" : "update",
        skillIds: [response.value.skillId, previous?.skillId].filter((id): id is string =>
          Boolean(id),
        ),
      });
      const skill = skills.find((item) => item.id === response.value.skillId);
      setAnnouncement(
        `Session saved: ${formatDuration(response.value.durationMinutes)} of ${skill?.name ?? "your skill"}.`,
      );
      setEditing(null);
    } catch {
      if (temporary)
        setSessions((current) => current?.filter((session) => session.id !== temporary.id) ?? null);
      if (previous)
        setSessions((current) =>
          (current ?? []).map((session) => (session.id === previous.id ? previous : session)),
        );
      onMutation?.({
        status: "failed",
        type: editing === "new" ? "create" : "update",
        skillIds: [form.skillId, previous?.skillId].filter((id): id is string => Boolean(id)),
      });
      setError("We could not save your session. Try again.");
    } finally {
      setPendingOperation(null);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setError(null);
    setPendingOperation("delete");
    const removed = deleting;
    setSessions((current) => (current ?? []).filter((session) => session.id !== removed.id));
    try {
      const response = await contract.remove(deleting.id);
      if (!response.ok) {
        setSessions((current) => recentSessions([removed, ...(current ?? [])]));
        onMutation?.({ status: "failed", type: "remove", skillIds: [removed.skillId] });
        setError(response.message);
        return;
      }
      onMutation?.({ status: "succeeded", type: "remove", skillIds: [removed.skillId] });
      setDeleting(null);
      setEditing(null);
    } catch {
      setSessions((current) => recentSessions([removed, ...(current ?? [])]));
      onMutation?.({ status: "failed", type: "remove", skillIds: [removed.skillId] });
      setError("We could not delete this session. Try again.");
    } finally {
      setPendingOperation(null);
    }
  };

  const durationWarning = form.duration ? parseDuration(form.duration) : null;
  const hasSkills = skills.length > 0;
  const displayedSessions = sessions ? recentSessions(sessions) : [];

  return (
    <section
      aria-labelledby="recent-sessions-title"
      className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]"
    >
      <p aria-atomic="true" aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            className="font-[family-name:var(--font-heading)] text-xl font-semibold"
            id="recent-sessions-title"
          >
            Recent sessions
          </h2>
        </div>
        <Button disabled={!hasSkills || sessions === null} onClick={() => begin("new")}>
          Log session
        </Button>
      </header>
      <div className="mt-5">
        {loadError ? (
          <div className="grid gap-3">
            <InlineFeedback severity="error">{loadError}</InlineFeedback>
            <Button
              className="w-fit"
              size="compact"
              variant="secondary"
              onClick={() => void load()}
            >
              Try again
            </Button>
          </div>
        ) : !sessions ? (
          <p role="status" className="text-sm text-[var(--color-text-secondary)]">
            Loading sessions…
          </p>
        ) : displayedSessions.length === 0 ? (
          <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] p-5 text-sm text-[var(--color-text-secondary)]">
            Your logged sessions will appear here.
          </p>
        ) : (
          <ul
            aria-label="Recent sessions"
            className="m-0 grid list-none divide-y divide-[var(--color-border-subtle)] p-0"
          >
            {displayedSessions.map((session) => {
              const skill = skills.find((item) => item.id === session.skillId);
              return (
                <li className="flex items-start justify-between gap-3 py-4" key={session.id}>
                  <div className="min-w-0">
                    <p className="font-medium text-[var(--color-text-primary)]">
                      {skill?.name ?? "Unknown skill"}{" "}
                      <span className="font-normal text-[var(--color-text-secondary)]">
                        · {formatDuration(session.durationMinutes)} ·{" "}
                        {formatDate(session.practiceDate)}
                      </span>
                    </p>
                    {session.notes ? (
                      <p className="mt-1 line-clamp-2 text-sm text-[var(--color-text-secondary)]">
                        {session.notes}
                      </p>
                    ) : null}
                    {session.pending ? (
                      <p className="mt-1 text-sm text-[var(--color-text-secondary)]" role="status">
                        Saving session…
                      </p>
                    ) : null}
                  </div>
                  <Button
                    aria-label={`Edit ${skill?.name ?? "session"} session`}
                    size="compact"
                    variant="ghost"
                    onClick={() => begin(session)}
                  >
                    Edit
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <EditorDrawer
        description="Log the time you spent practising a skill."
        onOpenChange={(open) => {
          if (!open && pendingOperation !== "save") setEditing(null);
        }}
        open={editing !== null}
        title={editing === "new" ? "Log session" : "Edit session"}
        footer={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {editing !== "new" && editing ? (
                <Button
                  disabled={pendingOperation === "save"}
                  variant="destructive"
                  onClick={() => setDeleting(editing)}
                >
                  Delete
                </Button>
              ) : null}
            </div>
            <div className="flex justify-end gap-3">
              <Dialog.Close
                render={
                  <Button disabled={pendingOperation === "save"} variant="ghost">
                    Cancel
                  </Button>
                }
              />
              <Button disabled={pendingOperation === "save"} form="session-editor" type="submit">
                {pendingOperation === "save" ? "Saving…" : "Save session"}
              </Button>
            </div>
          </div>
        }
      >
        <>
          {pendingOperation === "save" ? (
            <p className="sr-only" role="status">
              Saving session…
            </p>
          ) : null}
          <form className="grid gap-4" id="session-editor" noValidate onSubmit={save}>
            {error ? <InlineFeedback severity="error">{error}</InlineFeedback> : null}
            <SelectField
              disabled={pendingOperation === "save"}
              error={fieldErrors.skillId}
              id="session-skillId"
              label="Skill"
              required
              value={form.skillId}
              onChange={(event) => updateField("skillId", event.target.value)}
            >
              <option value="">Select a skill</option>
              {skills.map((skill) => (
                <option key={skill.id} value={skill.id}>
                  {skill.name}
                </option>
              ))}
            </SelectField>
            <TextField
              autoFocus
              disabled={pendingOperation === "save"}
              error={fieldErrors.duration}
              hint="Minutes, for example 45, 1h 30m, or 1.5."
              id="session-duration"
              label="Duration"
              required
              value={form.duration}
              onChange={(event) => updateField("duration", event.target.value)}
            />
            <div className="flex flex-wrap gap-2" aria-label="Duration presets">
              {presets.map(([label, value]) => (
                <Button
                  key={label}
                  size="compact"
                  variant="secondary"
                  disabled={pendingOperation === "save"}
                  onClick={() => updateField("duration", value)}
                >
                  {label}
                </Button>
              ))}
            </div>
            {durationWarning?.ok && durationWarning.warning ? (
              <InlineFeedback severity="warning">{durationWarning.warning}</InlineFeedback>
            ) : null}
            <TextField
              disabled={pendingOperation === "save"}
              error={fieldErrors.practiceDate}
              id="session-practiceDate"
              label="Date"
              max={context.today}
              required
              type="date"
              value={form.practiceDate}
              onChange={(event) => updateField("practiceDate", event.target.value)}
            />
            {notesExpanded ? (
              <TextareaField
                disabled={pendingOperation === "save"}
                error={fieldErrors.notes}
                id="session-notes"
                label="Notes"
                maxLength={2000}
                value={form.notes}
                onChange={(event) => updateField("notes", event.target.value)}
              />
            ) : (
              <Button
                className="justify-start"
                size="compact"
                variant="ghost"
                onClick={() => setNotesExpanded(true)}
              >
                Add notes (optional)
              </Button>
            )}
          </form>
        </>
      </EditorDrawer>
      <AlertDialog.Root
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open && pendingOperation !== "delete") setDeleting(null);
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="fixed inset-0 bg-black/42 backdrop-blur-[3px]" />
          <AlertDialog.Viewport className="pointer-events-none fixed inset-0 flex justify-center">
            <AlertDialog.Popup className="pointer-events-auto m-4 h-fit w-[min(100%,30rem)] self-center rounded-[var(--radius-lg)] bg-[var(--color-surface)] p-6 shadow-lg">
              <AlertDialog.Title className="font-[family-name:var(--font-heading)] text-xl font-semibold">
                Delete this session?
              </AlertDialog.Title>
              <AlertDialog.Description className="mt-3 text-[var(--color-text-secondary)]">
                This will permanently remove this practice session.
              </AlertDialog.Description>
              {error ? (
                <InlineFeedback className="mt-4" severity="error">
                  {error}
                </InlineFeedback>
              ) : null}
              {pendingOperation === "delete" ? (
                <p className="sr-only" role="status">
                  Deleting session…
                </p>
              ) : null}
              <div className="mt-5 flex justify-end gap-3">
                <AlertDialog.Close
                  render={
                    <Button disabled={pendingOperation === "delete"} variant="ghost">
                      Cancel
                    </Button>
                  }
                />
                <Button
                  disabled={pendingOperation === "delete"}
                  variant="destructive"
                  type="button"
                  onClick={() => void remove()}
                >
                  {pendingOperation === "delete" ? "Deleting…" : "Delete session"}
                </Button>
              </div>
            </AlertDialog.Popup>
          </AlertDialog.Viewport>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </section>
  );
}
