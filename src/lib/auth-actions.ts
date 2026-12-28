"use server";

import { headers } from "next/headers";
import { askAuth, dropCookies, keepCookies } from "./neon-server";

export type Values = Record<string, string>;
/** `next` is where to go once it worked. */
export type Result = { error?: string; message?: string; next?: string };

async function ask(path: string, body: object, done: Result): Promise<Result> {
  try {
    const answer = await askAuth(path, body);
    if (answer.ok) {
      await keepCookies(answer);
      return done;
    }
    // a refusal says why (a wrong password, say); anything else is not for the person to fix
    const { message } = await answer.json().catch(() => ({}));
    if (answer.status < 500 && message) return { error: message };
    throw new Error(`auth answered ${answer.status}`);
  } catch (error) {
    console.error(`Couldn't ${path}:`, error instanceof Error ? error.message : error);
    return { error: "The sign-in service didn't answer. Try again." };
  }
}

export const signIn = async ({ email, password }: Values) => ask("/sign-in/email", { email, password }, { next: "/dashboard" });

export const signUp = async ({ name, email, password }: Values) => ask("/sign-up/email", { name, email, password }, { next: "/dashboard" });

export const requestReset = async ({ email }: Values) =>
  ask(
    "/request-password-reset",
    { email, redirectTo: `${(await headers()).get("origin")}/reset-password` },
    { message: "If that address has an account, a reset link is on its way." },
  );

export async function resetPassword({ password, token }: Values): Promise<Result> {
  if (!token) return { error: "This reset link is missing or expired. Request a new one." };
  return ask("/reset-password", { newPassword: password, token }, { next: "/sign-in" });
}

export async function signOut() {
  await askAuth("/sign-out", {}).catch((error) => console.error("Couldn't sign out at Neon:", error));
  await dropCookies();
}
