/* ---------- Student dashboard SIMULATION: fully scripted, no AI, nothing saved ---------- */
(() => {
const app = document.getElementById("simApp"), simBox = document.getElementById("sim");
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const fmt = n => n.toLocaleString("en-US");
const COST = 20;
const SKINS = [{id:"green", name:"Classic", color:"#437840", cost:0}, {id:"gold", name:"Gold", color:"#E2BB61", cost:50}, {id:"blue", name:"Sky", color:"#3b6ea8", cost:80}];
let S = {coins:10, best:0, runs:0, skin:"green", owned:["green"], earnedToday:0};
const save = () => { document.getElementById("coinChip").textContent = "🪙 " + S.coins; };
function earn(n){ S.coins += n; S.earnedToday += n; save(); }
let stopGame = null;
window.simStop = () => { if (stopGame){ stopGame(); stopGame = null; home(); } };
let first = true;
function show(html){ if (stopGame){ stopGame(); stopGame = null; } app.innerHTML = html; if (!first && simBox.getBoundingClientRect().top < 0) simBox.scrollIntoView({block:"start"}); first = false; }
const on = (id, fn) => document.getElementById(id).addEventListener("click", fn);

const BLOCKS = [
  {id:"tutor", icon:"💬", name:"AI Tutor", desc:"Get unstuck with guiding questions.", live:true},
  {id:"practice", icon:"✏️", name:"Practice", desc:"Master skills, one at a time.", live:true},
  {id:"game", icon:"🎮", name:"Progress Game", desc:"Earn coins by learning. Spend them on Pip's Dash.", live:true},
  {id:"book", icon:"📅", name:"Book a Session", desc:"Pick a time with your tutor.", soon:["Students and parents pick an open time on their tutor's calendar and pay online.", "A confirmation arrives by email and text, and the session shows up for the tutor."]},
  {id:"library", icon:"📚", name:"My Library", desc:"Videos and worksheets from your tutor.", soon:["Videos, worksheets and notes the tutor chose for this student."]},
  {id:"goals", icon:"🎯", name:"My Goals", desc:"Goals you set with your tutor.", soon:["Goals the student and tutor set together in live sessions, with progress toward each one."]}
];
function home(){
  const need = Math.max(0, COST - S.coins);
  show(`<h1>Hi, <em>Alex!</em></h1><p class="sub">Grade 5 · This is a sample student.</p>
  <div class="next"><div class="t">${need ? `<b>Next step: earn ${need} more coin${need > 1 ? "s" : ""}</b>Then you can play Pip's Dash.` : `<b>You have enough coins to play!</b>${S.best ? "Try to beat your best: " + S.best + " m." : "Take your first run."}`}</div><button class="btn gold" id="goNext">${need ? "Earn coins" : "Play now"}</button></div>
  <div class="grid">${BLOCKS.map(b => `<button class="block" data-b="${b.id}"><span class="tile">${b.icon}</span><span><b>${b.name}</b><span>${b.desc}</span><br><span class="tag ${b.live ? "live" : ""}">${b.live ? "Try it" : "Preview"}</span></span></button>`).join("")}</div>`);
  on("goNext", gameHub);
  app.querySelectorAll(".block").forEach(el => el.addEventListener("click", () => {
    const b = BLOCKS.find(x => x.id === el.dataset.b);
    b.id === "tutor" ? tutor() : b.id === "practice" ? practice() : b.id === "game" ? gameHub() : soon(b);
  }));
}
function soon(b){
  show(`<button class="back" id="back">← Dashboard</button><div class="card center"><div class="big">${b.icon}</div><h1>${b.name}</h1><p class="sub">Included in the real dashboard</p>${b.soon.map(l => `<p>${l}</p>`).join("")}</div>`);
  on("back", home);
}

/* scripted tutor: each step has one best answer; other picks get a guiding hint, never "wrong" */
const PROBLEMS = [
  {icon:"🧁", label:"Elementary math", prompt:"Alex's class baked 24 muffins. Each box holds 6 muffins. How many boxes do they need?", steps:[
    {say:"Let's work it out together. First: what is the problem asking you to find?", opts:["How many muffins there are in all", "How many boxes they need", "How many muffins are left over"], a:1, hint:"Let's read the last sentence again. What does it ask for?"},
    {say:"Good. We're splitting 24 muffins into equal groups of 6. Which one matches that?", opts:["24 + 6", "24 − 6", "24 × 6", "24 ÷ 6"], a:3, hint:"Splitting something into equal groups: which operation does that?"},
    {say:"So what is 24 ÷ 6? Think: 6 × ? = 24.", opts:["3", "4", "6", "18"], a:1, hint:"Try counting by sixes: 6, 12, 18, 24. How many jumps was that?"},
    {say:"Last one. Why does 4 boxes make sense?", opts:["Because 24 is bigger than 6", "Because 4 × 6 = 24, so every muffin has a box", "Because 4 is an even number"], a:1, hint:"How could you check your answer using multiplication?"}],
   wrap:"You did it: 4 boxes, and you can explain why. That explanation is the part that sticks."},
  {icon:"🧮", label:"Algebra", prompt:"Solve for x:  2x + 6 = 14", steps:[
    {say:"Before we touch any numbers: what's our goal here?", opts:["Get x by itself", "Make both sides equal zero", "Multiply everything by 2"], a:0, hint:"When we 'solve for x', what do we want the equation to look like at the end?"},
    {say:"Two things are happening to x: it's multiplied by 2, then 6 is added. Which should we undo first?", opts:["Add 6 to both sides", "Subtract 6 from both sides", "Divide only the 2x by 2"], a:1, hint:"What is the opposite of adding 6? And what keeps the equation balanced?"},
    {say:"Nice. Now we have 2x = 8. What is x?", opts:["16", "6", "4", "10"], a:2, hint:"2 times what number gives 8?"},
    {say:"How could you prove that x = 4 is right?", opts:["4 is smaller than 14", "Put 4 back in: 2(4) + 6 = 14", "We did two steps, so it must be"], a:1, hint:"What happens if you plug your answer into the original equation?"}],
   wrap:"x = 4, and you checked it yourself. Checking your own work is a habit we build in every session."},
  {icon:"📈", label:"SAT Math", prompt:"A line passes through the points (0, 3) and (2, 7). What is the slope of the line?", steps:[
    {say:"Let's start with the idea. What does slope measure?", opts:["Where the line crosses the y-axis", "How much y changes for each 1 step in x", "How long the line is"], a:1, hint:"Think 'rise over run'. What is rising, and what is running?"},
    {say:"From (0, 3) to (2, 7), how much did y change?", opts:["2", "4", "7", "10"], a:1, hint:"Compare the two y-values: 3 and 7. How far apart are they?"},
    {say:"And x changed by 2. So rise ÷ run is…?", opts:["1/2", "2", "4", "8"], a:1, hint:"The rise is 4 and the run is 2. What is 4 ÷ 2?"},
    {say:"One more. The point (0, 3) tells us something else about this line. What?", opts:["The slope is 3", "The line stops at 3", "The y-intercept is 3"], a:2, hint:"What is special about a point where x = 0?"}],
   wrap:"Slope 2, y-intercept 3, so the line is y = 2x + 3. You built the whole equation from two points."}
];
function tutor(){
  show(`<button class="back" id="back">← Dashboard</button><h1>AI <em>Tutor</em></h1>
  <p class="sub">The tutor guides with questions and never just gives the answer. Pick a problem to try.</p>
  <div class="grid">${PROBLEMS.map((p, i) => `<button class="block" data-p="${i}"><span class="tile">${p.icon}</span><span><b>${p.label}</b><span>${p.prompt}</span></span></button>`).join("")}</div>
  <p class="small" style="margin-top:14px">This simulation uses three set problems. In the real dashboard, students type, speak or photograph any problem, and interactive graphs pop up when they help.</p>`);
  on("back", home);
  app.querySelectorAll("[data-p]").forEach(el => el.addEventListener("click", () => runProblem(PROBLEMS[+el.dataset.p])));
}
function runProblem(p){
  let i = 0, got = 0;
  show(`<button class="back" id="back">← Problems</button><div class="card"><div class="small">${p.label}</div><div class="q" style="font-size:19px">${p.prompt}</div><div class="chat" id="chat"></div></div>`);
  on("back", tutor);
  const chat = document.getElementById("chat");
  const add = (cls, text) => { const d = document.createElement("div"); d.className = cls; d.textContent = text; chat.appendChild(d); d.scrollIntoView({block:"nearest"}); return d; };
  const ask = () => {
    const s = p.steps[i]; let missed = false;
    add("tb", s.say);
    const ch = document.createElement("div"); ch.className = "ch";
    s.opts.forEach((o, k) => { const b = document.createElement("button"); b.type = "button"; b.textContent = o;
      b.addEventListener("click", () => {
        add("sb", o);
        if (k !== s.a){ missed = true; b.disabled = true; add("tb", s.hint); chat.appendChild(ch); return; }
        ch.remove();
        const pts = (missed ? 2 : 5) + (i === p.steps.length - 1 ? 20 : 0); got += pts; earn(pts); add("gain", "+" + pts + " coins");
        i++;
        if (i < p.steps.length) setTimeout(ask, 500);
        else { add("tb", p.wrap); const end = document.createElement("div"); end.className = "ch";
          end.innerHTML = `<button type="button" id="another">Try another problem</button><button type="button" id="toDash">Back to dashboard · you earned ${got} coins</button>`; chat.appendChild(end);
          on("another", tutor); on("toDash", home); }
      }); ch.appendChild(b); });
    chat.appendChild(ch);
  };
  ask();
}

/* ---------- EARN: quick practice ---------- */
function makeQ(){
  const t = R(0, 3);
  if (t === 0){ const n = R(1100, 9899), r = Math.round(n / 100) * 100, d = Math.floor(n / 10) % 10;
    return {q:`Round ${fmt(n)} to the nearest hundred.`, a:r, why:`Look at the tens digit: ${d}. ${d >= 5 ? "5 or more, so round up." : "Less than 5, so round down."} The answer is ${fmt(r)}.`}; }
  if (t === 1){ const a = R(120, 680), b = R(120, 300);
    return {q:`${a} + ${b} = ?`, a:a + b, why:`Add the ones, then tens, then hundreds, regrouping when a column reaches 10. ${a} + ${b} = ${a + b}.`}; }
  if (t === 2){ const a = R(3, 9), b = R(6, 12);
    return {q:`${a} × ${b} = ?`, a:a * b, why:`${a} groups of ${b}: ${Array.from({length:a}, (_, i) => b * (i + 1)).join(", ")}. The answer is ${a * b}.`}; }
  const a = R(400, 900), b = R(110, 390);
  return {q:`${a} − ${b} = ?`, a:a - b, why:`Subtract ones, tens, then hundreds, regrouping if the top digit is smaller. Check: ${a - b} + ${b} = ${a}.`};
}
function practice(){
  let i = 0, got = 0; const N = 5;
  const ask = () => {
    const cur = makeQ();
    show(`<button class="back" id="back">← Progress Game</button>
    <div class="card"><div class="small">Quick practice · Question ${i + 1} of ${N}</div>
    <div class="q">${cur.q}</div>
    <input class="ans" id="ans" inputmode="numeric" autocomplete="off" aria-label="Your answer">
    <div style="margin-top:14px"><button class="btn" id="sub">Submit</button></div><div id="fb"></div></div>`);
    on("back", gameHub);
    const inp = document.getElementById("ans"); inp.focus();
    const check = () => {
      const v = inp.value.replace(/[,\s]/g, ""); if (v === "") return;
      i++; inp.disabled = true; document.getElementById("sub").remove();
      const fb = document.getElementById("fb");
      if (Number(v) === cur.a){ got += 5; earn(5); fb.innerHTML = `<div class="fb ok">✓ Correct! <span class="plus">+5 coins</span></div>`; setTimeout(nextQ, 900); }
      else { fb.innerHTML = `<div class="fb hint"><b>Not quite, and that's okay.</b><br>${cur.why}<br><button class="btn" id="got" style="margin-top:10px">Got it</button></div>`; on("got", nextQ); document.getElementById("got").focus(); }
    };
    on("sub", check); inp.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
  };
  const nextQ = () => i < N ? ask() : done("Practice done!", got);
  ask();
}
function done(title, got){
  show(`<div class="card center"><div class="big">🪙</div><h1>${title}</h1>
  <p>You earned <b class="plus">${got} coins</b>. You now have <b>${S.coins}</b>.</p>
  <div class="row" style="justify-content:center"><button class="btn" id="hub">${S.coins >= COST ? "Go play Pip's Dash" : "Back to Progress Game"}</button></div></div>`);
  on("hub", gameHub);
}

/* ---------- PROGRESS GAME HUB ---------- */
function gameHub(){
  const can = S.coins >= COST;
  show(`<button class="back" id="back">← Dashboard</button>
  <h1>Progress <em>Game</em></h1><p class="sub">Learning earns coins. Coins buy runs in Pip's Dash.</p>
  <div class="card"><h2>1. Earn coins</h2>
    <div class="earn">
      <button class="block" id="goPractice"><span class="tile">✏️</span><span><b>Quick practice</b><span>5 questions · up to 25 coins</span></span></button>
      <button class="block" id="goTutor"><span class="tile">💬</span><span><b>Tutor problem</b><span>Think it through · up to 40 coins</span></span></button>
    </div></div>
  <div class="card"><h2>2. Play Pip's Dash</h2>
    <p style="margin:0 0 12px">Help Pip the pencil dash across the notebook. Jump the ink blots, grab the stars, and get a little further each run.</p>
    <div class="row"><button class="btn" id="play" ${can ? "" : "disabled"}>Play · ${COST} coins</button>
    <span class="small">${can ? "" : "Earn " + (COST - S.coins) + " more to play. "}${S.best ? "Personal best: <b>" + S.best + " m</b>" : "No runs yet"}</span></div></div>
  <div class="card"><h2>Pip's colors</h2><div class="skins">${SKINS.map(k => {
      const own = S.owned.includes(k.id);
      return `<button class="skin ${S.skin === k.id ? "on" : ""}" data-k="${k.id}"><span class="dot" style="background:${k.color}"></span>${k.name}${own ? (S.skin === k.id ? " ✓" : "") : " · " + k.cost + " 🪙"}</button>`; }).join("")}</div>
    <p class="small" id="skinMsg" style="margin:8px 0 0"></p></div>
  <div class="card"><h2>How coins work</h2>
    <table><tr><th>What you do</th><th>Coins</th></tr>
    <tr><td>Practice question right, first try</td><td class="n">+5</td></tr>
    <tr><td>Tutor problem: a thinking step right, first try</td><td class="n">+5</td></tr>
    <tr><td>Tutor problem: a step right after a hint</td><td class="n">+2</td></tr>
    <tr><td>Finish a tutor problem and explain why</td><td class="n">+20</td></tr>
    <tr><td>Come back each day (a missed day is forgiven) <span class="small">· later</span></td><td class="n">+10</td></tr>
    <tr><td>Meet a goal you set with your tutor <span class="small">· later</span></td><td class="n">+100</td></tr>
    <tr><td>One run of Pip's Dash</td><td class="n">−${COST}</td></tr>
    <tr><td>New color for Pip</td><td class="n">−50 / −80</td></tr></table></div>`);
  on("back", home); on("goPractice", practice); on("goTutor", tutor);
  on("play", () => { if (S.coins >= COST){ S.coins -= COST; S.runs++; save(); play(); } });
  app.querySelectorAll(".skin").forEach(el => el.addEventListener("click", () => {
    const k = SKINS.find(x => x.id === el.dataset.k);
    if (S.owned.includes(k.id)){ S.skin = k.id; save(); gameHub(); }
    else if (S.coins >= k.cost){ S.coins -= k.cost; S.owned.push(k.id); S.skin = k.id; save(); gameHub(); }
    else document.getElementById("skinMsg").textContent = `${k.name} costs ${k.cost} coins. You need ${k.cost - S.coins} more.`;
  }));
}

/* ---------- PLAY: Pip's Dash (original mini-game) ---------- */
function play(){
  show(`<button class="back" id="back">← Progress Game</button>
  <div class="hud"><span class="chip" id="hT">⏱ 60</span><span class="chip" id="hD">0 m</span><span class="chip" id="hS">⭐ 0</span><span class="chip" id="hH">❤️❤️❤️</span><span class="chip">Best: ${S.best} m</span></div>
  <canvas id="cv" width="800" height="320" aria-label="Pip's Dash game. Press space or tap to jump."></canvas>
  <p class="small center" id="tip">Tap the game or press Space to jump. Tap again in the air for a double jump.</p>
  <div id="over"></div>`);
  on("back", gameHub);
  const cv = document.getElementById("cv"), c = cv.getContext("2d");
  const W = 800, H = 320, G = 262, color = SKINS.find(k => k.id === S.skin).color;
  const p = {x:110, y:G, vy:0, w:30, h:46, jumps:0};
  let obs = [], stars = [], t = 0, dist = 0, got = 0, hearts = 3, safe = 0, nextOb = 1.2, nextStar = 0.8, last = 0, raf = 0, running = false, started = false, scroll = 0;
  const jump = () => {
    if (!started){ started = true; running = true; last = 0; document.getElementById("tip").textContent = "Go, Pip!"; raf = requestAnimationFrame(loop); return; }
    if (running && p.jumps < 2){ p.vy = p.jumps ? -560 : -700; p.jumps++; }
  };
  const key = e => { if (e.code === "Space" || e.code === "ArrowUp"){ e.preventDefault(); jump(); } };
  cv.addEventListener("pointerdown", e => { e.preventDefault(); jump(); });
  document.addEventListener("keydown", key);
  stopGame = () => { running = false; cancelAnimationFrame(raf); document.removeEventListener("keydown", key); };

  function draw(){
    c.clearRect(0, 0, W, H); c.fillStyle = "#FFFDF6"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "#DCE6F2"; c.lineWidth = 1;
    for (let y = 40; y < G; y += 37){ c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.strokeStyle = "#F0C9C4"; const mx = 70 - (scroll % 400); c.beginPath(); c.moveTo(mx, 0); c.lineTo(mx, G); c.stroke();
    c.fillStyle = "#EAE8DA"; c.fillRect(0, G, W, H - G); c.fillStyle = "#437840"; c.fillRect(0, G, W, 4);
    stars.forEach(s => { c.font = "26px serif"; c.textAlign = "center"; c.fillText("⭐", s.x, s.y + 9); });
    obs.forEach(o => { c.fillStyle = "#2B2B2B"; c.beginPath(); c.ellipse(o.x + o.w / 2, G - o.h / 2, o.w / 2, o.h / 2, 0, 0, 7); c.fill();
      c.beginPath(); c.arc(o.x + o.w * .2, G - o.h * .95, 5, 0, 7); c.arc(o.x + o.w * .85, G - o.h * .8, 4, 0, 7); c.fill(); });
    if (!(safe > 0 && Math.floor(safe * 10) % 2)){
      const x = p.x, y = p.y - p.h, bob = p.jumps ? 0 : Math.sin(scroll / 18) * 2;
      c.fillStyle = "#E79AA0"; c.fillRect(x, y + bob, p.w, 8);
      c.fillStyle = "#C9C9C9"; c.fillRect(x, y + 8 + bob, p.w, 4);
      c.fillStyle = color; c.fillRect(x, y + 12 + bob, p.w, p.h - 24);
      c.fillStyle = "#F1D9B0"; c.beginPath(); c.moveTo(x, p.y - 12 + bob); c.lineTo(x + p.w, p.y - 12 + bob); c.lineTo(x + p.w / 2, p.y + bob); c.fill();
      c.fillStyle = "#2B2B2B"; c.beginPath(); c.moveTo(x + p.w / 2 - 4, p.y - 3 + bob); c.lineTo(x + p.w / 2 + 4, p.y - 3 + bob); c.lineTo(x + p.w / 2, p.y + bob); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(x + 11, y + 22 + bob, 5, 0, 7); c.arc(x + 22, y + 22 + bob, 5, 0, 7); c.fill();
      c.fillStyle = "#2B2B2B"; c.beginPath(); c.arc(x + 12.5, y + 22 + bob, 2.2, 0, 7); c.arc(x + 23.5, y + 22 + bob, 2.2, 0, 7); c.fill();
    }
    if (!started){ c.fillStyle = "rgba(43,43,43,.75)"; c.fillRect(0, 0, W, H); c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "700 30px Poppins, sans-serif"; c.fillText("Tap or press Space to start", W / 2, H / 2); }
  }
  function loop(ts){
    if (!running) return;
    const dt = last ? Math.min(.05, (ts - last) / 1000) : 0; last = ts;
    t += dt; const speed = 300 + Math.min(t, 60) * 5; scroll += speed * dt; dist += speed * dt / 30; if (safe > 0) safe -= dt;
    p.vy += 1900 * dt; p.y += p.vy * dt; if (p.y >= G){ p.y = G; p.vy = 0; p.jumps = 0; }
    nextOb -= dt; if (nextOb <= 0){ obs.push({x:W + 20, w:R(28, 44), h:R(30, 56)}); nextOb = R(11, 19) / 10 * (300 / speed) + .45; }
    nextStar -= dt; if (nextStar <= 0){ stars.push({x:W + 20, y:[G - 26, G - 110, G - 160][R(0, 2)]}); nextStar = R(8, 16) / 10; }
    obs.forEach(o => o.x -= speed * dt); stars.forEach(s => s.x -= speed * dt);
    obs = obs.filter(o => o.x > -60);
    stars = stars.filter(s => { if (Math.abs(s.x - (p.x + p.w / 2)) < 26 && s.y > p.y - p.h - 14 && s.y < p.y + 10){ got++; return false; } return s.x > -30; });
    if (safe <= 0) for (const o of obs){ if (p.x + p.w - 6 > o.x && p.x + 6 < o.x + o.w && p.y > G - o.h + 8){ hearts--; safe = 1.2; break; } }
    document.getElementById("hT").textContent = "⏱ " + Math.max(0, Math.ceil(60 - t));
    document.getElementById("hD").textContent = Math.floor(dist) + " m";
    document.getElementById("hS").textContent = "⭐ " + got;
    document.getElementById("hH").textContent = "❤️".repeat(Math.max(0, hearts)) + "🤍".repeat(3 - Math.max(0, hearts));
    draw();
    if (hearts <= 0 || t >= 60) return end();
    raf = requestAnimationFrame(loop);
  }
  function end(){
    running = false; document.removeEventListener("keydown", key);
    const d = Math.floor(dist), pb = d > S.best, prev = S.best;
    if (pb){ S.best = d; save(); }
    const can = S.coins >= COST;
    document.getElementById("tip").hidden = true;
    document.getElementById("over").innerHTML = `<div class="card center" style="margin-top:12px"><div class="big">${pb ? "🏆" : "✏️"}</div>
      <h1>${pb ? "New personal best!" : t >= 60 ? "You made it the whole way!" : "Good run!"}</h1>
      <p><b>${d} m</b> · ⭐ ${got}${pb && prev ? ` · ${d - prev} m further than before` : !pb ? ` · Your best is ${prev} m. Just ${prev - d + 1} m more to beat it.` : ""}</p>
      <div class="row" style="justify-content:center"><button class="btn" id="again" ${can ? "" : "disabled"}>Play again · ${COST} coins</button><button class="btn gold" id="more">Earn more coins</button></div>
      ${can ? "" : `<p class="small">You have ${S.coins} coins. Earn ${COST - S.coins} more for another run.</p>`}</div>`;
    on("more", gameHub);
    on("again", () => { if (S.coins >= COST){ S.coins -= COST; S.runs++; save(); play(); } });
  }
  draw();
}

home();
})();
