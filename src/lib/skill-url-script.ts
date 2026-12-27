// A skill's page is /dashboard?skill=<id>. It is a real address (back, reload and
// bookmarks work), but opening it needs no request: the practice is already loaded.
export const skillUrl = (id: string) => `?skill=${encodeURIComponent(id)}`;

/** Runs in <head>: tells the placeholder which page it stands in for before anything is painted. */
export const viewScript = `if(/[?&]skill=/.test(location.search))document.documentElement.dataset.view="skill"`;
