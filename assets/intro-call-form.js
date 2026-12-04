/* ---------- Book a call form ---------- */
(() => {
  const $ = id => document.getElementById(id);
  $("callForm").addEventListener("submit", async e => {
    e.preventDefault();
    const x = {name:$("cName").value.trim(), email:$("cEmail").value.trim(), phone:$("cPhone").value.trim(), grade:$("cGrade").value.trim(), need:$("cNeed").value, times:$("cTimes").value.trim(), notes:$("cNotes").value.trim()};
    const err = !x.name ? "Please add your name." : !/^\S+@\S+\.\S+$/.test(x.email) ? "Please add a valid email." : "";
    $("callErr").hidden = !err; $("callErr").textContent = err; if (err) return;
    const btn = $("callBtn"); btn.disabled = true; btn.textContent = "Sending…";
    let ok = false; const h = location.hostname;
    if (onLiveSite()){
      try { const r = await fetch(FORMS_API, {method:"POST", headers:{"Content-Type":"application/x-www-form-urlencoded"}, body:new URLSearchParams({"form-name":"intro-call", ...x}).toString()}); ok = r.ok; } catch(_){}
    }
    btn.disabled = false; btn.textContent = "Request my free intro call";
    $("callForm").hidden = true; $("callDone").hidden = false; $("callCopy").hidden = ok;
    if (!ok){ $("callDoneH").textContent = "Almost there, one more step."; $("callDoneP").textContent = "This couldn't send automatically from this preview. Please copy your answers below and email them to us.";
      $("callText").value = "Intro call request\n" + Object.entries(x).filter(([, v]) => v).map(([k, v]) => k + ": " + v).join("\n"); }
  });
})();
