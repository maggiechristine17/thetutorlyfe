/* Every host uses the same content. Only the two live hosts use production
   services and allow submissions. Booking and sign-in links name only a path. */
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
  });
})();
