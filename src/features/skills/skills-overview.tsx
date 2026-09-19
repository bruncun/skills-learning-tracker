"use client";

import { AlertDialog, Dialog } from "@base-ui/react";
import { useEffect, useState } from "react";
import { createFixtureSkillsAdapter } from "./fixture-adapter";
import {
  formatGoal,
  formatHours,
  SKILL_PALETTE,
  type CreateSkillInput,
  type SkillColor,
  type SkillWithSummary,
  validateSkillInput,
} from "./domain";

type FormState = {
  name: string;
  color: SkillColor;
  hasGoal: boolean;
  goalType: "weekly" | "total";
  targetHours: string;
};
const blankForm = (): FormState => ({
  name: "",
  color: SKILL_PALETTE[0],
  hasGoal: false,
  goalType: "weekly",
  targetHours: "",
});
const adapter = createFixtureSkillsAdapter();

export function SkillsOverview() {
  const [skills, setSkills] = useState<SkillWithSummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<SkillWithSummary | "new" | null>(null);
  const [deleting, setDeleting] = useState<SkillWithSummary | null>(null);
  const [form, setForm] = useState<FormState>(blankForm);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    const response = await adapter.list();
    if (response.ok) setSkills(response.value);
    else setLoadError(response.message);
  };
  useEffect(() => {
    void load();
  }, []);
  const begin = (skill: SkillWithSummary | "new") => {
    setEditing(skill);
    setError(null);
    setForm(
      skill === "new"
        ? blankForm()
        : {
            name: skill.name,
            color: skill.color,
            hasGoal: Boolean(skill.goal),
            goalType: skill.goal?.type ?? "weekly",
            targetHours: skill.goal ? String(skill.goal.targetHours) : "",
          },
    );
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const input: CreateSkillInput = {
      name: form.name,
      color: form.color,
      goal: form.hasGoal ? { type: form.goalType, targetHours: Number(form.targetHours) } : null,
    };
    const errors = validateSkillInput(input);
    if (Object.keys(errors).length) {
      setError(Object.values(errors)[0] ?? "Check the form.");
      return;
    }
    const response =
      editing === "new" ? await adapter.create(input) : await adapter.update(editing!.id, input);
    if (!response.ok) {
      setError(response.message);
      return;
    }
    await load();
    setEditing(null);
  };
  const remove = async () => {
    if (!deleting) return;
    const response = await adapter.remove(deleting.id);
    if (!response.ok) {
      setError(response.message);
      return;
    }
    setDeleting(null);
    setEditing(null);
    await load();
  };
  if (loadError)
    return (
      <section className="skills-page" aria-label="Skills">
        <p role="alert">{loadError}</p>
        <button onClick={() => void load()}>Try again</button>
      </section>
    );
  if (!skills)
    return (
      <section className="skills-page" aria-label="Skills" aria-busy="true">
        <p>Loading skills…</p>
      </section>
    );
  return (
    <section className="skills-page" aria-label="Skills">
      <header className="skills-header">
        <div>
          <p className="eyebrow">Practice library</p>
          <h1>Your skills</h1>
        </div>
        <button className="primary" onClick={() => begin("new")}>
          Add skill
        </button>
      </header>
      {skills.length === 0 ? (
        <p className="empty">Add your first skill to start tracking your practice.</p>
      ) : (
        <ul className="skills-grid" aria-label="Skill cards">
          {skills.map((skill) => (
            <li className="skill-card" key={skill.id}>
              <span
                className="skill-color"
                style={{ backgroundColor: skill.color }}
                role="img"
                aria-label={`${skill.name} color ${skill.color}`}
              />
              <h2>{skill.name}</h2>
              <p>{formatGoal(skill.goal)}</p>
              <dl>
                <div>
                  <dt>Total</dt>
                  <dd>{formatHours(skill.summary.totalHours)}</dd>
                </div>
                <div>
                  <dt>Sessions</dt>
                  <dd>{skill.summary.sessionCount}</dd>
                </div>
                <div>
                  <dt>Streak</dt>
                  <dd>{skill.summary.currentStreak} days</dd>
                </div>
              </dl>
              <button onClick={() => begin(skill)}>
                Edit <span className="sr-only">{skill.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Dialog.Root
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="overlay" />
          <Dialog.Viewport className="dialog-viewport">
            <Dialog.Popup className="side-panel">
              <Dialog.Title>{editing === "new" ? "Add a skill" : "Edit skill"}</Dialog.Title>
              <Dialog.Description>
                Set a name, color, and optional practice goal.
              </Dialog.Description>
              <form onSubmit={save}>
                <label>
                  Skill name
                  <input
                    autoFocus
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                  />
                </label>
                <fieldset>
                  <legend>Color</legend>
                  <div className="palette">
                    {SKILL_PALETTE.map((color) => (
                      <label key={color} title={color}>
                        <input
                          type="radio"
                          name="color"
                          value={color}
                          checked={form.color === color}
                          onChange={() => setForm({ ...form, color })}
                        />
                        <span style={{ backgroundColor: color }} />
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label>
                  <input
                    type="checkbox"
                    checked={form.hasGoal}
                    onChange={(event) => setForm({ ...form, hasGoal: event.target.checked })}
                  />{" "}
                  Set a goal
                </label>
                {form.hasGoal && (
                  <fieldset>
                    <legend>Goal</legend>
                    <label>
                      Goal type
                      <select
                        value={form.goalType}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            goalType: event.target.value as FormState["goalType"],
                          })
                        }
                      >
                        <option value="weekly">Weekly</option>
                        <option value="total">Total</option>
                      </select>
                    </label>
                    <label>
                      Target hours
                      <input
                        type="number"
                        min="0.25"
                        max="10000"
                        step="0.25"
                        value={form.targetHours}
                        onChange={(event) => setForm({ ...form, targetHours: event.target.value })}
                      />
                    </label>
                  </fieldset>
                )}
                {error && <p role="alert">{error}</p>}
                <div className="actions">
                  <Dialog.Close type="button">Cancel</Dialog.Close>
                  <button className="primary" type="submit">
                    Save
                  </button>
                </div>
              </form>
              {editing !== "new" && editing && (
                <button className="danger" type="button" onClick={() => setDeleting(editing)}>
                  Delete skill
                </button>
              )}
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>
      <AlertDialog.Root
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="overlay" />
          <AlertDialog.Viewport className="dialog-viewport">
            <AlertDialog.Popup className="confirm">
              <AlertDialog.Title>Delete {deleting?.name}?</AlertDialog.Title>
              <AlertDialog.Description>
                All associated sessions are deleted. This action cannot be undone.
              </AlertDialog.Description>
              <div className="actions">
                <AlertDialog.Close>Cancel</AlertDialog.Close>
                <button className="danger" onClick={() => void remove()}>
                  Delete skill
                </button>
              </div>
            </AlertDialog.Popup>
          </AlertDialog.Viewport>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </section>
  );
}
