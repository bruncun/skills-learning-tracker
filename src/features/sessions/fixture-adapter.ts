import sampleData from "../../../data/sample-skills.json";

import {
  normalizeSessionInput,
  type Session,
  type SessionInput,
  type SessionsContract,
  type SessionOperationResult,
} from "./domain";

export type FixtureSessionsOptions = {
  failList?: boolean;
  failMutations?: boolean;
  initialSessions?: Session[];
  now?: () => Date;
  pendingList?: boolean;
  pendingMutations?: boolean;
  state?: FixtureSessionState;
};

export type FixtureSessionState = { sessions: Session[] };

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

function unavailable<T>(): SessionOperationResult<T> {
  return { ok: false, message: "Sessions are unavailable. Try again." };
}

export function createFixtureSessionState(initialSessions?: Session[]): FixtureSessionState {
  return {
    sessions: sortSessions(
      structuredClone(initialSessions ?? sampleData.sessions.map(fixtureSession)),
    ),
  };
}

export function createFixtureSessionsAdapter(
  options: FixtureSessionsOptions = {},
): SessionsContract {
  const state = options.state ?? createFixtureSessionState(options.initialSessions);
  let nextId = state.sessions.length + 1;
  const now = options.now ?? (() => new Date());
  const mutate = <T>(action: () => T): SessionOperationResult<T> =>
    options.failMutations ? unavailable<T>() : { ok: true, value: action() };

  return {
    async list() {
      if (options.pendingList) return new Promise<never>(() => {});
      return options.failList
        ? unavailable<Session[]>()
        : { ok: true, value: sortSessions(state.sessions) };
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
        state.sessions = sortSessions([...state.sessions, session]);
        return session;
      });
    },
    async update(id, input) {
      const normalized = normalizeSessionInput(input);
      if (!normalized.ok) return normalized;
      if (options.pendingMutations) return new Promise<never>(() => {});
      return mutate(() => {
        const index = state.sessions.findIndex((session) => session.id === id);
        if (index < 0) throw new Error("Session not found");
        const { timezone: _timezone, ...values } = normalized.value;
        const session = { ...state.sessions[index], ...values, updatedAt: now().toISOString() };
        state.sessions[index] = session;
        state.sessions = sortSessions(state.sessions);
        return session;
      });
    },
    async remove(id) {
      if (options.pendingMutations) return new Promise<never>(() => {});
      return mutate(() => {
        state.sessions = state.sessions.filter((session) => session.id !== id);
      });
    },
  };
}

export const fixtureSessionsAdapter = createFixtureSessionsAdapter();
