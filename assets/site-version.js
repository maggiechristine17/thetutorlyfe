/* The website's address picks the version visitors get.
   thetutorlyfe.com and www.thetutorlyfe.com are the live site, worded as on
   main. Every other address (the internal preview, Cloudflare preview links,
   a local copy) is a preview: preview labels, sample times from the preview
   booking server, hidden from search, and the forms can't send anything.

   index.html holds the live wording. For the preview:
     data-preview-text="..."  replaces an element's text
     data-live-only           hides an element and switches it off
   Booking links name only a path: <a href="#hours" data-api-path="/office-hours">. */
(() => {
  const LIVE_SITES = ["thetutorlyfe.com", "www.thetutorlyfe.com"];
  const live = LIVE_SITES.includes(location.hostname);
  const API = live ? "https://api.thetutorlyfe.com" : "https://api.thetutorlyfe.jacobdanderson.net";
  const root = document.documentElement;

  root.dataset.site = live ? "live" : "preview";
  window.onLiveSite = () => live;
  window.FORMS_API = API + "/forms";
  if (!live) {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.append(robots);
  }

  document.addEventListener("DOMContentLoaded", () => {
    for (const link of document.querySelectorAll("a[data-api-path]")) {
      const path = link.dataset.apiPath;
      if (/^\/[A-Za-z0-9/_-]*$/.test(path)) link.href = API + path;
    }
    if (!live) {
      for (const el of document.querySelectorAll("[data-preview-text]")) {
        el.textContent = el.dataset.previewText;
        el.hidden = false;
      }
      for (const el of document.querySelectorAll("[data-live-only]")) {
        el.hidden = true;
        el.inert = true;
      }
    }
    root.dataset.ready = "";
  });
})();
