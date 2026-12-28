// What has to happen before the first paint, as text for <script> tags in the root layout.
// React isn't running yet, so these work on <html> and the CSS reads what they set there.
import { VISITOR_COOKIE, YEAR } from "./cookies";

export const THEME_KEY = "skilltrack:theme";
export const CONTRAST_KEY = "skilltrack:contrast";
export const TEXT_KEY = "skilltrack:text";
export const MOTION_KEY = "skilltrack:motion";
export const SHORTCUTS_KEY = "skilltrack:shortcuts";
const PLACE_KEY = "skilltrack:place";

/** The right colors. Follows the system and other tabs. */
const theme = `(function(){var m=matchMedia("(prefers-color-scheme: dark)");function a(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}document.documentElement.dataset.theme=t==="light"||t==="dark"?t:m.matches?"dark":"light"}a();m.addEventListener("change",a);addEventListener("storage",a)})()`;

/** Contrast and motion follow the system until they are chosen (display.ts). */
const display = `(function(){var m=matchMedia("(prefers-contrast: more)"),r=matchMedia("(prefers-reduced-motion: reduce)");function g(k){try{return localStorage.getItem(k)}catch(e){}}function a(){var c=g("${CONTRAST_KEY}"),t=g("${TEXT_KEY}"),v=g("${MOTION_KEY}"),d=document.documentElement.dataset;d.contrast=c==="more"||c==="standard"?c:m.matches?"more":"standard";d.text=t==="large"||t==="largest"?t:"standard";d.motion=v==="full"||v==="reduced"?v:r.matches?"reduced":"full"}a();m.addEventListener("change",a);r.addEventListener("change",a);addEventListener("storage",a)})()`;

/** Tells the server, from the next request on, the time zone and whether this is a phone. */
const visitor = `(function(){var m=matchMedia("(max-width: 767px)");function v(){document.cookie="${VISITOR_COOKIE}="+encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone+(m.matches?"|phone":""))+";path=/;max-age=${YEAR};samesite=lax"}v();m.addEventListener("change",v)})()`;

// The dashboard and the demo arrive after the page has started, so on a reload there is
// nothing to scroll yet: you would see the top first, or stay there. We remember the
// position and the page's height, hold that height open, and scroll there before the first paint.
const holdPlace = `try{var u=location.pathname;if(u==="/dashboard"||u==="/guest"){addEventListener("pagehide",function(){sessionStorage.setItem("${PLACE_KEY}",JSON.stringify({u:u,y:scrollY,h:document.documentElement.scrollHeight}))});var n=performance.getEntriesByType("navigation")[0],p=JSON.parse(sessionStorage.getItem("${PLACE_KEY}"));if(p&&p.u===u&&p.y>0&&n&&n.type!=="navigate"){history.scrollRestoration="manual";document.documentElement.style.minHeight=p.h+"px";window.__place=p.y}}}catch(e){}`;

/** Runs in <head>. */
export const headScript = [theme, display, visitor, holdPlace].join(";");

/** Runs at the end of <body>, once there is a page to scroll. */
export const restorePlaceScript = `if(window.__place){scrollTo(0,window.__place);history.scrollRestoration="auto"}`;

/** Call once the real content is on screen: it sets its own height from here. */
export function releaseHeight() {
  document.documentElement.style.minHeight = "";
}
