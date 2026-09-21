import sampleData from "../../../data/sample-skills.json";

import type { OperationResult } from "@/features/skills/domain";

import {
  normalizeSessionInput,
  type Session,
  type SessionInput,
  type SessionsContract,
} from "./domain";

export type FixtureSessionsOptions = {
  failList?: boolean;
  failMutations?: boolean;
  initialSessions?: Session[];
  now?: () => Date;
  pendingList?: boolean;
  pendingMutations?: boolean;
};

function fixtureSession(row: (typeof sampleData.sessions)[number]): Session {
  return {
    id: row.id,
    skillId: row.skillId,
    durationMinutes: row.durationMinutes,
    practiceDate: row.date,
    notes: row.notes,
    createdAt: row.createdAt,
    updatedAt: row.createdAt,
  };
}

function sortSessions(sessions: Session[]) {
  return sessions.toSorted(
    (left, right) =>
      right.practiceDate.localeCompare(left.practiceDate) ||
      right.createdAt.localeCompare(left.createdAt),
  );
}

function unavailable<T>(): OperationResult<T> {
  return { ok: false, message: "Sessions are unavailable. Try again." };
}

export function createFixtureSessionsAdapter(
  options: FixtureSessionsOptions = {},
): SessionsContract {
  let sessions = sortSessions(
    structuredClone(options.initialSessions ?? sampleData.sessions.map(fixtureSession)),
  );
  let nextId = sessions.length + 1;
  const now = options.now ?? (() => new Date());
  const mutate = <T>(action: () => T): OperationResult<T> =>
    options.failMutations ? unavailable<T>() : { ok: true, value: action() };

  return {
    async list() {
      if (options.pendingList) return new Promise<never>(() => {});
      return options.failList
        ? unavailable<Session[]>()
        : { ok: true, value: sortSessions(sessions) };
    },
    async create(input: SessionInput) {
      const normalized = normalizeSessionInput(input);
      if (!normalized.ok) return normalized;
      if (options.pendingMutations) return new Promise<never>(() => {});
      return mutate(() => {
        const timestamp = now().toISOString();
        const { timezone: _timezone, ...values } = normalized.value;
        const session: Session = {
          id: `fixture-session-${nextId++}`,
          ...values,
          createdAt: timestamp,
          updatedAt: timestamp,
        };
        sessions = sortSessions([...sessions, session]);
        return session;
      });
    },
    async update(id, input) {
      const normalized = normalizeSessionInput(input);
      if (!normalized.ok) return normalized;
      if (options.pendingMutations) return new Promise<never>(() => {});
      return mutate(() => {
        const index = sessions.findIndex((session) => session.id === id);
        if (index < 0) throw new Error("Session not found");
        const { timezone: _timezone, ...values } = normalized.value;
        const session = { ...sessions[index], ...values, updatedAt: now().toISOString() };
        sessions[index] = session;
        sessions = sortSessions(sessions);
        return session;
      });
    },
    async remove(id) {
      if (options.pendingMutations) return new Promise<never>(() => {});
      return mutate(() => {
        sessions = sessions.filter((session) => session.id !== id);
      });
    },
  };
}

export const fixtureSessionsAdapter = createFixtureSessionsAdapter();
