// A hint that this browser was signed in last time, so we can skip pages meant
// for visitors before the session check returns. It grants nothing: the database
// only answers to a real session.
export const SIGNED_IN_KEY = "skilltrack:signed-in";

export function setSignedInHint(signedIn: boolean) {
  try {
    if (signedIn) localStorage.setItem(SIGNED_IN_KEY, "1");
    else localStorage.removeItem(SIGNED_IN_KEY);
  } catch {
    // without storage we simply wait for the session check
  }
}

export function signedInHint() {
  try {
    return localStorage.getItem(SIGNED_IN_KEY) === "1";
  } catch {
    return false;
  }
}

/** Runs in <head>, before anything is painted. */
export const redirectScript = `try{if(localStorage.getItem("${SIGNED_IN_KEY}")==="1"&&["/","/sign-in","/sign-up"].indexOf(location.pathname)>-1)location.replace("/dashboard")}catch(e){}`;
