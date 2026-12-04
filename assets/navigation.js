(() => {
  /* ---------- tabs ---------- */
  const PANELS = ["book","session","tutors","try","call","join"];
  const tabs = [...document.querySelectorAll('nav [data-tab]')];
  function show(name){
    if(!PANELS.includes(name)) name = "book";
    if(name !== "try" && window.simStop) window.simStop();
    window.scrollTo(0, 0);
    tabs.forEach(t => {
      const active = t.dataset.tab === name;
      t.setAttribute("aria-selected", active);
      t.tabIndex = active || (!tabs.some(tab => tab.dataset.tab === name) && t === tabs[0]) ? 0 : -1;
    });
    document.querySelectorAll('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== name);
  }
  for(const [index,tab] of tabs.entries()){
    tab.addEventListener("keydown", event => {
      const next = { ArrowRight:(index+1)%tabs.length, ArrowLeft:(index+tabs.length-1)%tabs.length, Home:0, End:tabs.length-1 }[event.key];
      if(next === undefined)return;
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
  }
  tabs.forEach(t => t.addEventListener("click", () => { location.hash = t.dataset.tab; show(t.dataset.tab); }));
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener("click", e => { e.preventDefault(); location.hash = b.dataset.go; show(b.dataset.go); }));
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));
  show(location.hash.slice(1));
})();
