import type { FormEventHandler } from "react";

import type { SignInState } from "./auth-contract";
import { Button, InlineFeedback, TextField } from "@/components/ui";

type FormAction = (formData: FormData) => void | Promise<void>;

type SignInFormViewProperties = Readonly<{
  action?: FormAction;
  email: string;
  fieldError: string | null;
  message: string | null;
  next: string;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  pending: boolean;
  status: SignInState["status"];
}>;

export function SignInFormView({
  action,
  email,
  fieldError,
  message,
  next,
  onSubmit,
  pending,
  status,
}: SignInFormViewProperties) {
  return (
    <form action={action} className="grid gap-4" noValidate onSubmit={onSubmit}>
      <input name="next" type="hidden" value={next} />
      {message ? (
        <InlineFeedback severity={status === "sent" ? "success" : "error"}>
          {message}
        </InlineFeedback>
      ) : null}
      <TextField
        autoComplete="email"
        defaultValue={email}
        error={fieldError ?? undefined}
        id="email"
        label="Email address"
        name="email"
        required
        type="email"
      />
      <Button className="w-full" disabled={pending} type="submit">
        {pending ? "Sending your link…" : "Continue with email"}
      </Button>
    </form>
  );
}
