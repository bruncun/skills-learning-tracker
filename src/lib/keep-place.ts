// A reload starts from a short placeholder, so the browser can't put you back where
// you were and the page jumps. We remember the position and the page's height, hold
// that height open while loading, and scroll there before the first paint.
const KEY = "skilltrack:place";

/** Runs in <head>: saves the place on the way out, holds the height on the way back. */
export const holdPlaceScript = `try{addEventListener("pagehide",function(){if(location.pathname==="/dashboard")sessionStorage.setItem("${KEY}",JSON.stringify({y:scrollY,h:document.documentElement.scrollHeight}))});var n=performance.getEntriesByType("navigation")[0],p=JSON.parse(sessionStorage.getItem("${KEY}"));if(p&&p.y>0&&location.pathname==="/dashboard"&&n&&n.type!=="navigate"){history.scrollRestoration="manual";document.documentElement.style.minHeight=p.h+"px";window.__place=p.y}}catch(e){}`;

/** Runs at the end of <body>, once there is a page to scroll. */
export const restorePlaceScript = `if(window.__place){scrollTo(0,window.__place);history.scrollRestoration="auto"}`;

/** Call once the real content is on screen: it sets its own height from here. */
export function releaseHeight() {
  document.documentElement.style.minHeight = "";
}
