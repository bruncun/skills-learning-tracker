import { useState } from "react";

type ResourceEditorState<RecordType, Form, FieldErrors> = {
  deleting?: RecordType | null;
  editing?: RecordType | "new" | null;
  error?: string | null;
  fieldErrors?: FieldErrors;
  form: Form;
  pendingOperation?: "save" | "delete" | null;
};

/** Holds editor-local state only. Features keep validation and mutations. */
export function useResourceEditorState<RecordType, Form, FieldErrors>(
  initial: ResourceEditorState<RecordType, Form, FieldErrors>,
) {
  const [editing, setEditing] = useState<RecordType | "new" | null>(initial.editing ?? null);
  const [deleting, setDeleting] = useState<RecordType | null>(initial.deleting ?? null);
  const [form, setForm] = useState<Form>(initial.form);
  const [error, setError] = useState<string | null>(initial.error ?? null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>(
    initial.fieldErrors ?? ({} as FieldErrors),
  );
  const [pendingOperation, setPendingOperation] = useState<"save" | "delete" | null>(
    initial.pendingOperation ?? null,
  );

  const clearFeedback = () => {
    setError(null);
    setFieldErrors({} as FieldErrors);
  };

  const begin = (record: RecordType | "new", nextForm: Form) => {
    setEditing(record);
    setDeleting(null);
    setForm(nextForm);
    clearFeedback();
  };

  return {
    begin,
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
  };
}
