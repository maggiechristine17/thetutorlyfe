(() => {
  function show() {
    let name = location.hash.slice(1);
    if (name === "call") {
      location.replace(document.querySelector("nav [data-api-path]").href);
      return;
    }
    if (name === "tutors") name = "about";
    if (!["about", "join"].includes(name)) name = "book";
    for (const link of document.querySelectorAll("nav [data-tab]")) {
      if (link.dataset.tab === name) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    for (const page of document.querySelectorAll("[data-panel]")) {
      page.hidden = page.dataset.panel !== name;
    }
    const heading = document.querySelector("[data-panel]:not([hidden]) h1");
    heading.tabIndex = -1;
    if (location.hash) heading.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", show);
  document.addEventListener("DOMContentLoaded", show);
})();
