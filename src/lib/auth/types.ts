export type SignInState = {
  email: string;
  message: string | null;
  status: "error" | "idle" | "sent";
};
