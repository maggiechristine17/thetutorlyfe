/* Booking links follow the website's address.
   Only the live website uses the live booking server. Every other address
   (the internal preview, Cloudflare preview links, a local copy) uses the
   preview server, which shows sample times and cannot take bookings or payments.
   Write booking links as <a href="#session" data-api-path="/book/joe">. */
(() => {
  const LIVE_SITES = ["thetutorlyfe.com", "www.thetutorlyfe.com"];
  const API = LIVE_SITES.includes(location.hostname)
    ? "https://api.thetutorlyfe.com"
    : "https://api.thetutorlyfe.jacobdanderson.net";

  window.FORMS_API = API + "/forms";
  for (const link of document.querySelectorAll("a[data-api-path]")) {
    const path = link.dataset.apiPath;
    if (/^\/[A-Za-z0-9/_-]*$/.test(path)) link.href = API + path;
  }
})();
