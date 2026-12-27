import { SIGNED_IN_KEY } from "./before-paint";
import { readStored, store } from "./storage";

// A hint that this browser was signed in last time, so we can skip pages meant
// for visitors before the session check returns. It grants nothing: the database
// only answers to a real session.
export const setSignedInHint = (signedIn: boolean) => store("local", SIGNED_IN_KEY, signedIn ? "1" : null);
export const signedInHint = () => readStored("local", SIGNED_IN_KEY) === "1";
