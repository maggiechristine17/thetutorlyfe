  /* Allow local interaction while blocking both clicks and keyboard submissions. */
  if (!onLiveSite()) {
    for (const id of ["tj-apply", "callForm"]) {
      const form = document.getElementById(id);
      form.querySelector('button[type="submit"]').disabled = true;
      form.addEventListener("submit", event => {
        event.preventDefault();
        event.stopImmediatePropagation();
      }, { capture: true });
    }
  }

(() => {

(() => {
  const $ = id => document.getElementById(id);
  document.querySelector('#tj [data-scroll]').addEventListener('click', () => $('tj-name').focus());
  function chips(box, list, single){
    list.forEach(t => { const b=document.createElement('button'); b.type='button'; b.className='chip'; b.textContent=t; b.setAttribute('aria-pressed','false');
      b.addEventListener('click',()=>{ const on=b.getAttribute('aria-pressed')!=='true'; if(single) box.querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed','false')); b.setAttribute('aria-pressed',on); });
      box.appendChild(b); });
  }
  const picked = box => [...box.querySelectorAll('[aria-pressed="true"]')].map(b=>b.textContent);
  chips($('tj-subjChips'), ["Elementary Math","Prealgebra","Algebra 1","Geometry","Algebra 2","Trigonometry","Precalculus","Calculus","Statistics","Physics","Chemistry","Biology","SAT/ACT Math","SAT/ACT Reading & Writing","Reading","Writing","Grammar","Spanish","French","Study skills / Executive function"]);
  chips($('tj-gradeChips'), ["Elementary (K–5)","Middle (6–8)","High school (9–12)","College","Adult / test prep"]);
  chips($('tj-ldChips'), ["Yes, a lot","Some","Not yet"], true);

  /* availability grid */
  const DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"], FULL=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"], START=7, HOURS=14;
  const avail=DAYS.map(()=>new Array(HOURS).fill(false)), grid=$('tj-grid'), cells=[];
  const fh=h=>(h%12||12)+(h<12?"am":"pm");
  grid.appendChild(document.createElement('div'));
  DAYS.forEach(d=>{const h=document.createElement('div');h.className='hd';h.textContent=d;grid.appendChild(h);});
  for(let r=0;r<HOURS;r++){const t=document.createElement('div');t.className='tm';t.textContent=fh(START+r);grid.appendChild(t);
    for(let d=0;d<7;d++){const c=document.createElement('button');c.type='button';c.className='c';
      c.setAttribute('aria-label',FULL[d]+' '+fh(START+r)+' to '+fh(START+r+1)+' Eastern');
      c.setAttribute('aria-pressed','false');c.dataset.d=d;c.dataset.r=r;grid.appendChild(c);cells.push(c);}}
  let painting=false,val=true;
  const set=(c,v)=>{const d=+c.dataset.d,r=+c.dataset.r;if(avail[d][r]===v)return;avail[d][r]=v;c.classList.toggle('on',v);c.setAttribute('aria-pressed',String(v));};
  grid.addEventListener('click',e=>{
    if(e.detail===0 && e.target.matches('.c')){
      const c=e.target;
      set(c,!avail[+c.dataset.d][+c.dataset.r]);upd();
    }
  });
  const at=(x,y)=>{const el=document.elementFromPoint(x,y);return el&&el.classList&&el.classList.contains('c')&&grid.contains(el)?el:null;};
  grid.addEventListener('pointerdown',e=>{const c=at(e.clientX,e.clientY);if(!c)return;e.preventDefault();painting=true;val=!avail[+c.dataset.d][+c.dataset.r];set(c,val);try{grid.setPointerCapture(e.pointerId);}catch(_){}});
  grid.addEventListener('pointermove',e=>{if(!painting)return;const c=at(e.clientX,e.clientY);if(c)set(c,val);});
  const stop=()=>{if(painting){painting=false;upd();}};
  grid.addEventListener('pointerup',stop);grid.addEventListener('pointercancel',stop);window.addEventListener('pointerup',stop);
  $('tj-clearGrid').addEventListener('click',()=>{cells.forEach(c=>set(c,false));upd();});
  const ranges=a=>{const o=[];let s=null;for(let r=0;r<=HOURS;r++){if(r<HOURS&&a[r]){if(s===null)s=r;}else if(s!==null){o.push(fh(START+s)+"–"+fh(START+r));s=null;}}return o;};
  const availText=()=>avail.map((d,i)=>{const r=ranges(d);return r.length?FULL[i]+": "+r.join(", "):null;}).filter(Boolean).join("\n");
  function upd(){const n=avail.flat().filter(Boolean).length;$('tj-slotCount').textContent=n+" hour"+(n===1?"":"s")+" selected";$('tj-availSummary').textContent=availText();}

  /* submit */
  const form=$('tj-apply');
  form.addEventListener('submit', async e=>{
    e.preventDefault();
    const x={ name:$('tj-name').value.trim(), email:$('tj-email').value.trim(), phone:$('tj-phone').value.trim(), location:$('tj-location').value.trim(),
      subjects:[...picked($('tj-subjChips')),$('tj-subjOther').value.trim()].filter(Boolean).join(", "), grades:picked($('tj-gradeChips')).join(", "),
      credentials:$('tj-credentials').value.trim(), experience:$('tj-experience').value, learning_differences:picked($('tj-ldChips')).join(", "),
      availability:availText()||"", rate:$('tj-rate').value.trim(), link:$('tj-link').value.trim(), why:$('tj-why').value.trim(), ai:$('tj-ai').value.trim() };
    let err=null;
    if(!x.name) err="Please add your name."; else if(!/^\S+@\S+\.\S+$/.test(x.email)) err="Please add a valid email.";
    else if(!x.subjects) err="Please choose at least one subject."; else if(!x.availability) err="Please mark at least one time you're available.";
    $('tj-formErr').hidden=!err; $('tj-formErr').textContent=err||""; for (const field of form.querySelectorAll('[aria-invalid]')) {
      field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby');
    }
    if(err){
      const target=!x.name?$('tj-name'):!/^\S+@\S+\.\S+$/.test(x.email)?$('tj-email'):!x.subjects?$('tj-subjChips').querySelector('button'):cells[0];
      target.setAttribute('aria-invalid','true');target.setAttribute('aria-describedby','tj-formErr');
      target.focus();return;
    }
    const btn=$('tj-submitBtn'); btn.disabled=true; btn.textContent="Submitting…";
    let ok=false;
    if(onLiveSite()){
      try{ const r=await fetch(FORMS_API,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({"form-name":"tutor-application",...x}).toString()}); ok=r.ok; }catch(_){}
    }
    btn.disabled=false; btn.textContent="Submit application";
    form.hidden=true;document.querySelector('.hiring').hidden=true; $('tj-doneCard').hidden=false;$('tj-doneCard').focus(); $('tj-copyFallback').hidden=ok;
    if(!ok){ $('tj-doneMsg').textContent="Your application could not be sent"; $('tj-copyText').value=Object.entries(x).filter(([k,v])=>v).map(([k,v])=>k+": "+v).join("\n"); }
    $('tj-doneCard').scrollIntoView({behavior:'smooth'});
  });
  $('tj-copyBtn').addEventListener('click', async()=>{try{await navigator.clipboard.writeText($('tj-copyText').value);$('tj-copyBtn').textContent="Copied ✓";}catch(_){$('tj-copyText').select();}});
})();

})();
