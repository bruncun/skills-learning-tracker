export const THEME_KEY = "skilltrack:theme";

/** Runs in <head>, so the right colors are there from the first paint. Follows the system and other tabs. */
export const themeScript = `(function(){var m=matchMedia("(prefers-color-scheme: dark)");function a(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}document.documentElement.dataset.theme=t==="light"||t==="dark"?t:m.matches?"dark":"light"}a();m.addEventListener("change",a);addEventListener("storage",a)})()`;
