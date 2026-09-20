export const signInCopy = {
  callbackFailure: "That sign-in link has expired. Request a fresh one to continue.",
  providerFailure: "We couldn’t send your link just now. Try again.",
  sentConfirmation: "Your sign-in link is on its way. Check your inbox to keep going.",
  validationFailure: "Enter a valid email address.",
} as const;

export type SignInState = {
  email: string;
  fieldError: string | null;
  message: string | null;
  status: "error" | "idle" | "sent";
};

export type RequestMagicLink = (
  previousState: SignInState,
  formData: FormData,
) => Promise<SignInState>;

export const initialSignInState: SignInState = {
  email: "",
  fieldError: null,
  message: null,
  status: "idle",
};
