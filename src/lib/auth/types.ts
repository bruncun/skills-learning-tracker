export type SignInState = {
  email: string;
  fieldError: string | null;
  message: string | null;
  status: "error" | "idle" | "sent";
};
