// What has to happen before the first paint, as text for <script> tags in the root layout.
// React isn't running yet, so these work on <html> and the CSS reads what they set there.
export const THEME_KEY = "skilltrack:theme";
export const TAB_KEY = "skilltrack:tab";
export const SHAPE_KEY = "skilltrack:shape";
export const VISITOR_COOKIE = "skilltrack-visitor";
const PLACE_KEY = "skilltrack:place";

export type Tab = "today" | "skills" | "history";
export const parseTab = (tab?: string | null): Tab => (tab === "skills" || tab === "history" ? tab : "today");

/** The right colors. Follows the system and other tabs. */
const theme = `(function(){var m=matchMedia("(prefers-color-scheme: dark)");function a(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}document.documentElement.dataset.theme=t==="light"||t==="dark"?t:m.matches?"dark":"light"}a();m.addEventListener("change",a);addEventListener("storage",a)})()`;

/** Which page the placeholder stands in for. */
const view = `if(/[?&]skill=/.test(location.search))document.documentElement.dataset.view="skill"`;

/** Which tab the phone placeholder shows. */
const tab = `try{document.documentElement.dataset.tab=sessionStorage.getItem("${TAB_KEY}")||"today"}catch(e){}`;

/** Tells the server, from the next request on, what it needs to draw the page for this browser. */
const visitor = `(function(){var m=matchMedia("(max-width: 767px)");function v(){document.cookie="${VISITOR_COOKIE}="+encodeURIComponent([Intl.DateTimeFormat().resolvedOptions().timeZone,m.matches?"phone":"",document.documentElement.dataset.tab].join("|"))+";path=/;max-age=31536000;samesite=lax"}v();m.addEventListener("change",v);addEventListener("storage",v)})()`;

/** Gives the placeholder as many rows as were on screen last time, or a new person's few. */
const shape = `try{var s=JSON.parse(localStorage.getItem("${SHAPE_KEY}"))||{},c=new CSSStyleSheet();c.replaceSync([["skills",s.skills||2],["sessions",s.sessions||4],["todays",s.todays||1],["own",s.own||4]].map(function(r){return ".skeleton[data-trim] [data-rows="+r[0]+"]>:nth-child(n+"+(r[1]+1)+")"}).join()+(s.sessions>6?"":",.skeleton[data-trim] [data-rows=sessions]+button")+(s.own>10?"":",.skeleton[data-trim] [data-rows=own]+button")+"{display:none}");document.adoptedStyleSheets=[c]}catch(e){}`;

// A reload starts from a short placeholder, so the browser can't put you back where
// you were and the page jumps. We remember the position and the page's height, hold
// that height open while loading, and scroll there before the first paint.
const holdPlace = `try{addEventListener("pagehide",function(){if(location.pathname==="/dashboard")sessionStorage.setItem("${PLACE_KEY}",JSON.stringify({y:scrollY,h:document.documentElement.scrollHeight}))});var n=performance.getEntriesByType("navigation")[0],p=JSON.parse(sessionStorage.getItem("${PLACE_KEY}"));if(p&&p.y>0&&location.pathname==="/dashboard"&&n&&n.type!=="navigate"){history.scrollRestoration="manual";document.documentElement.style.minHeight=p.h+"px";window.__place=p.y}}catch(e){}`;

/** Runs in <head>. */
export const headScript = [theme, view, tab, visitor, shape, holdPlace].join(";");

/** Runs at the end of <body>, once there is a page to scroll. */
export const restorePlaceScript = `if(window.__place){scrollTo(0,window.__place);history.scrollRestoration="auto"}`;

/** Call once the real content is on screen: it sets its own height from here. */
export function releaseHeight() {
  document.documentElement.style.minHeight = "";
}
