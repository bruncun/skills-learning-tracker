"use client";

import { Dialog } from "@base-ui/react";
import { useEffect, useRef, useState } from "react";

import {
  Button,
  ConfirmationDialog,
  EditorDrawer,
  InlineFeedback,
  ListState,
  OptionalFieldGroup,
  SectionHeader,
  SelectField,
  TextareaField,
  TextField,
} from "@/components/ui";
import { useFocusInvalidControl } from "@/hooks/use-focus-invalid-control";
import { useResourceEditorState } from "@/hooks/use-resource-editor-state";
import type { Skill } from "@/features/skills/domain";
import type { TimerDraft } from "@/features/timer/domain";

import {
  parseDuration,
  type Session,
  type SessionInput,
  type SessionsContract,
  type SessionValidationErrors,
} from "./domain";

export type SessionDefaultContext = { today: string };
export type SessionActivityKey = { skillId: string; practiceDate: string };
export type SessionMutation =
  | {
      status: "failed";
      type: "create" | "update" | "remove";
      skillIds: string[];
      activityKeys: SessionActivityKey[];
    }
  | {
      status: "succeeded";
      type: "create" | "update" | "remove";
      skillIds: string[];
      activityKeys: SessionActivityKey[];
    };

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
  return { today: `${values.year}-${values.month}-${values.day}` };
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
  timerDraft,
}: Readonly<{
  contract: SessionsContract;
  defaultContext?: SessionDefaultContext;
  initialState?: InitialState;
  onMutation?: (mutation: SessionMutation) => void;
  skills: Skill[];
  timerDraft?: TimerDraft | null;
}>) {
  const context = defaultContext ?? browserDefaultContext();
  const [sessions, setSessions] = useState<VisibleSession[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const {
    begin: beginEditor,
    clearFeedback,
    deleting,
    editing,
    error,
    fieldErrors,
    form,
    pendingOperation,
    setDeleting,
    setEditing,
    setError,
    setFieldErrors,
    setForm,
    setPendingOperation,
  } = useResourceEditorState<Session, FormState, SessionValidationErrors>({
    deleting: initialState?.deleting,
    editing: initialState?.editing,
    error: initialState?.error,
    fieldErrors: initialState?.fieldErrors,
    form: { ...formFor(initialState?.editing ?? null, skills, [], context), ...initialState?.form },
    pendingOperation: initialState?.pendingOperation,
  });
  const [notesExpanded, setNotesExpanded] = useState(initialState?.notesExpanded ?? false);
  const [announcement, setAnnouncement] = useState("");
  const focusTarget = useRef<keyof SessionValidationErrors | null>(null);
  const handledTimerDraft = useRef<number | null>(null);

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
    beginEditor(session, formFor(session, skills, knownSessions, context));
    setNotesExpanded(session !== "new" && Boolean(session.notes));
  };

  useEffect(() => {
    if (!timerDraft || handledTimerDraft.current === timerDraft.id) return;
    handledTimerDraft.current = timerDraft.id;
    beginEditor("new", {
      ...formFor("new", skills, sessions ?? [], context),
      skillId: timerDraft.skillId,
      duration: timerDraft.duration,
    });
    setNotesExpanded(false);
  }, [timerDraft, skills, sessions, context.today, beginEditor]);

  const updateField = <Field extends keyof FormState>(field: Field, value: FormState[Field]) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    clearFeedback();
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
    const input: SessionInput = form;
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
          activityKeys: [
            { skillId: form.skillId, practiceDate: form.practiceDate },
            ...(previous
              ? [{ skillId: previous.skillId, practiceDate: previous.practiceDate }]
              : []),
          ],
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
        activityKeys: [
          { skillId: response.value.skillId, practiceDate: response.value.practiceDate },
          ...(previous ? [{ skillId: previous.skillId, practiceDate: previous.practiceDate }] : []),
        ],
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
        activityKeys: [
          { skillId: form.skillId, practiceDate: form.practiceDate },
          ...(previous ? [{ skillId: previous.skillId, practiceDate: previous.practiceDate }] : []),
        ],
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
        onMutation?.({
          status: "failed",
          type: "remove",
          skillIds: [removed.skillId],
          activityKeys: [{ skillId: removed.skillId, practiceDate: removed.practiceDate }],
        });
        setError(response.message);
        return;
      }
      onMutation?.({
        status: "succeeded",
        type: "remove",
        skillIds: [removed.skillId],
        activityKeys: [{ skillId: removed.skillId, practiceDate: removed.practiceDate }],
      });
      setDeleting(null);
      setEditing(null);
    } catch {
      setSessions((current) => recentSessions([removed, ...(current ?? [])]));
      onMutation?.({
        status: "failed",
        type: "remove",
        skillIds: [removed.skillId],
        activityKeys: [{ skillId: removed.skillId, practiceDate: removed.practiceDate }],
      });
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
      <div id="recent-sessions-title">
        <SectionHeader
          action={
            <Button disabled={!hasSkills || sessions === null} onClick={() => begin("new")}>
              Log session
            </Button>
          }
          title="Recent sessions"
        />
      </div>
      <div className="mt-5">
        {loadError || !sessions || sessions.length === 0 ? (
          <ListState
            emptyMessage="Your logged sessions will appear here."
            error={loadError}
            loadingLabel={!sessions ? "Loading sessions…" : undefined}
            onRetry={() => void load()}
          />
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
            <OptionalFieldGroup
              error={fieldErrors.notes}
              expanded={notesExpanded}
              label="notes (optional)"
              onExpandedChange={setNotesExpanded}
            >
              <TextareaField
                disabled={pendingOperation === "save"}
                error={fieldErrors.notes}
                id="session-notes"
                label="Notes"
                maxLength={2000}
                value={form.notes}
                onChange={(event) => updateField("notes", event.target.value)}
              />
            </OptionalFieldGroup>
          </form>
        </>
      </EditorDrawer>
      <ConfirmationDialog
        confirmLabel="Delete session"
        description="This will permanently remove this practice session."
        error={error}
        open={deleting !== null}
        pending={pendingOperation === "delete"}
        title="Delete this session?"
        onConfirm={() => void remove()}
        onOpenChange={(open) => {
          if (!open && pendingOperation !== "delete") setDeleting(null);
        }}
      />
    </section>
  );
}
