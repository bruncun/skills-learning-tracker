import { readStored, store } from "./storage";

// A hint that this browser was signed in last time, so we can skip pages meant
// for visitors before the session check returns. It grants nothing: the database
// only answers to a real session.
export const SIGNED_IN_KEY = "skilltrack:signed-in";

export const setSignedInHint = (signedIn: boolean) => store("local", SIGNED_IN_KEY, signedIn ? "1" : null);
export const signedInHint = () => readStored("local", SIGNED_IN_KEY) === "1";

/** Runs in <head>, before anything is painted. */
export const redirectScript = `try{if(localStorage.getItem("${SIGNED_IN_KEY}")==="1"&&["/","/sign-in","/sign-up"].indexOf(location.pathname)>-1)location.replace("/dashboard")}catch(e){}`;
