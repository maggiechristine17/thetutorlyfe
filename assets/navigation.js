(() => {
  /* ---------- tabs ---------- */
  const PANELS = ["book","about","try","call","join"];
  const tabs = [...document.querySelectorAll('nav [data-tab]')];
  function show(name){
    // Older links: one-on-one booking and the office hours page became the home page; Meet the tutors became About us.
    if(name === "session" || name === "hours") name = "book";
    if(name === "tutors") name = "about";
    if(!PANELS.includes(name)) name = "book";
    if(name !== "try" && window.simStop) window.simStop();
    window.scrollTo(0, 0);
    tabs.forEach(t => t.setAttribute("aria-selected", t.dataset.tab === name));
    document.querySelectorAll('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== name);
  }
  tabs.forEach(t => t.addEventListener("click", () => { location.hash = t.dataset.tab; show(t.dataset.tab); }));
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener("click", e => { e.preventDefault(); location.hash = b.dataset.go; show(b.dataset.go); }));
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));
  show(location.hash.slice(1));
})();
