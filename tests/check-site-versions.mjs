// Checks both versions of the website: what a search crawler receives, and
// what a parent sees and can do.
//
//   node tests/check-site-versions.mjs
//
// Serves this folder over local HTTPS and opens it in headless Chrome under
// each address below. Chrome can reach only this local copy and a stand-in
// for the two booking servers that records every form submission, so nothing
// is sent to a real server. Set CHROME_BIN if Chrome is not in a standard place.

import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:https";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const LIVE_API = "https://api.thetutorlyfe.com";
const PREVIEW_API = "https://api.thetutorlyfe.jacobdanderson.net";
const API_HOSTS = [new URL(LIVE_API).host, new URL(PREVIEW_API).host];
const SWITCH = "assets/site-version.js";

// The requirement: only the two live addresses get the live version.
const ADDRESSES = [
  ["thetutorlyfe.com", "live", "live"],
  ["www.thetutorlyfe.com", "live", "live"],
  ["thetutorlyfe.jacobdanderson.net", "preview", "internal preview"],
  ["square-feather-ec59.tutorlyfe.workers.dev", "preview", "Cloudflare preview"],
  ["dev.thetutorlyfe.pages.dev", "preview", "Pages preview"],
  ["staging.thetutorlyfe.com", "preview", "other subdomain"],
  ["thetutorlyfe.com.example.net", "preview", "look-alike"],
  ["localhost", "preview", "local copy"],
];
// Booking links a parent must be able to see on each version. "Book a call" is the one booking button.
const VISIBLE_PATHS = {
  live: ["/call/maggie", "/app"],
  preview: ["/call/maggie"],
};
// Links the website must not show: one-on-one lesson booking is saved for later
// (legacy/one-on-one-booking.html), and Maggie shares the office hours signup
// links herself after the intro call.
const HIDDEN_PATHS = /^\/(book|office-hours)(\/|$)/;
const NAV = ["Home", "Book a call", "About us"];
const SCHEDULE = [
  ["Algebra 1", "Tuesday 5–6 p.m.", "Saturday 9–10 a.m."],
  ["Algebra 2", "Tuesday 6–7 p.m.", "Saturday 10–11 a.m."],
  ["Geometry", "Wednesday 5–6 p.m.", "Sunday 5–6 p.m."],
];
// Preview-site wording that must never reach the live version or a crawler.
const PREVIEW_WORDS = /this preview|Preview\. Availability|Preview (tutoring|office hours|weekly signup|individual weeks|an intro call|a free intro call|a tutoring session)|sample times|sample availability|\b(is|are) disabled\b/i;
const BOOKING_SERVER = /api\.thetutorlyfe\.com|thetutorlyfe\.jacobdanderson\.net|(buy|checkout)\.stripe\.com/;

// Loads the real page in a frame at the same address, reads it the way a
// parent sees it, then fills in and sends both forms.
const HARNESS = `<!doctype html><title>Site check</title><pre id="out"></pre><script>
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const frame = document.createElement("iframe");
frame.style.cssText = "width:1280px;height:900px";
frame.onload = async () => {
  const w = frame.contentWindow, d = w.document, $ = (id) => d.getElementById(id);
  const shown = (el) => !!el && el.getClientRects().length > 0;
  const r = { site: d.documentElement.dataset.site ?? null, formsApi: w.FORMS_API ?? null,
    robots: [...d.querySelectorAll('meta[name="robots"]')].map((m) => m.content) };

  const apply = d.querySelector('[data-scroll="tj-apply"]');
  r.applyShown = shown(apply);
  if (r.applyShown) { apply.click(); await sleep(400); r.applyReachesForm = !d.querySelector('[data-panel="join"]').hidden && shown($("tj-apply")); }

  for (const panel of d.querySelectorAll("[data-panel]")) panel.hidden = false;
  r.text = d.body.innerText;
  r.offer = d.querySelector(".hero").innerText;
  r.schedule = [...d.querySelectorAll(".schedule li")].map(row =>
    [...row.querySelectorAll("h3, span")].filter(shown).map(el => el.textContent.trim()));
  r.zone = d.querySelector(".schedule-head").innerText;
  r.nav = [...d.querySelectorAll("nav a:not(.signin)")].map((t) => t.textContent.trim());
  r.directCall = [...d.querySelectorAll('nav .call-link,.hero .btn[data-api-path]')].map(a=>a.dataset.apiPath);
  r.signin = d.querySelector('nav .signin')?.textContent.trim();
  r.brand = d.querySelector(".brand")?.dataset.go ?? null;
  r.panels = [...d.querySelectorAll("[data-panel]")].map((p) => p.dataset.panel);
  r.goTargets = [...new Set([...d.querySelectorAll("[data-go],nav [data-tab]")].map((b) => b.dataset.go || b.dataset.tab))];
  r.links = [...d.querySelectorAll("a[data-api-path]")].map((a) => ({ path: a.dataset.apiPath, href: a.href, text: a.textContent.trim(), shown: shown(a) }));
  r.urls = [];
  for (const el of d.querySelectorAll("[href],[src],[action]")) for (const a of ["href", "src", "action"]) if (el.hasAttribute(a)) r.urls.push(el[a] || el.getAttribute(a));
  r.previewText = [...d.querySelectorAll("[data-preview-text]")].map((el) => ({ want: el.dataset.previewText, got: el.textContent, hidden: el.hidden }));
  r.liveOnly = [...d.querySelectorAll("[data-live-only]")].map((el) => ({ what: el.id || el.textContent.trim().slice(0, 40), shown: shown(el), hidden: el.hidden, inert: el.inert }));
  r.forms = {};
  for (const id of ["tj-apply", "callForm"]) r.forms[id] = { shown: shown($(id)), inert: $(id).inert };

  // Send both forms. On previews, first undo the hiding, to prove a revealed form still sends nothing.
  for (const id of ["tj-apply", "callForm"]) { const f = $(id); f.removeAttribute("data-live-only"); f.hidden = false; f.inert = false; }
  $("tj-name").value = "Test Tutor"; $("tj-email").value = "tutor@example.invalid";
  d.querySelector("#tj-subjChips .chip").click();
  const cell = d.querySelector("#tj-grid .c"); cell.scrollIntoView({ block: "center" });
  const box = cell.getBoundingClientRect();
  const at = { bubbles: true, pointerId: 1, clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
  $("tj-grid").dispatchEvent(new w.PointerEvent("pointerdown", at)); w.dispatchEvent(new w.PointerEvent("pointerup", at));
  const pressed = cell.getAttribute("aria-pressed") === "true";
  cell.click();
  r.keyboard = pressed && cell.tagName === "BUTTON" && cell.getAttribute("aria-pressed") === "false" && !!cell.getAttribute("aria-label");
  cell.click();
  r.tutorFormReady = $("tj-slotCount").textContent === "1 hour selected";
  $("tj-apply").requestSubmit();
  $("cName").value = "Test Parent"; $("cEmail").value = "parent@example.invalid";
  $("callForm").requestSubmit();
  for (let i = 0; i < 40 && ($("tj-doneCard").hidden || $("callDone").hidden); i++) await sleep(100);
  r.tutorForm = { done: !$("tj-doneCard").hidden, sent: $("tj-copyFallback").hidden && !$("tj-doneCard").hidden };
  r.callForm = { done: !$("callDone").hidden, sent: $("callCopy").hidden && !$("callDone").hidden };
  document.getElementById("out").textContent = encodeURIComponent(JSON.stringify(r));
};
frame.src = "/#join";
document.body.append(frame);
</script>`;

const failures = [];
const fail = (message) => failures.push(message);

// 1. Source: no page or script may name a booking or payment server except the switch.
const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8" }).split("\0").filter(Boolean);
for (const file of tracked) {
  if (file === SWITCH || file.startsWith("tests/") || file.startsWith(".github/") || file.endsWith(".md")) continue;
  if (/\.(jpe?g|png|gif|webp|ico|woff2?)$/i.test(file)) continue;
  readFileSync(join(ROOT, file), "utf8").split(/\r?\n/).forEach((line, i) => {
    if (BOOKING_SERVER.test(line)) fail(`${file}:${i + 1} names a booking or payment server. Use data-api-path="/..." instead.`);
  });
}

// 2. Crawlers that don't run scripts get the same file at every address. It must be the live page.
const page = readFileSync(join(ROOT, "index.html"), "utf8");
const rawText = page.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " ");
if (/<meta[^>]+name=["']?robots/i.test(page)) fail("index.html has a robots meta tag; the live page must stay indexable");
const rawPreview = rawText.match(PREVIEW_WORDS);
if (rawPreview) fail(`index.html shows preview wording ("${rawPreview[0]}") to crawlers; put it in data-preview-text`);
console.log(`Crawler without scripts, every address: live wording, no noindex tag, no booking-server URLs.${failures.length ? " FAILED" : ""}\n`);

// 3. Cloudflare answers an address that isn't a file with 404.html, which leads back home.
const wrangler = readFileSync(join(ROOT, "wrangler.jsonc"), "utf8");
if (!/"not_found_handling"\s*:\s*"404-page"/.test(wrangler)) fail('wrangler.jsonc must set assets.not_found_handling to "404-page"');
if (!existsSync(join(ROOT, "404.html")) || !/href="\/"/.test(readFileSync(join(ROOT, "404.html"), "utf8"))) fail("404.html must exist and link to the home page");

// 4. Each address in Chrome.
const chrome = findChrome();
const work = mkdtempSync(join(tmpdir(), "tutorlyfe-site-"));
const requests = [];
try {
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost",
    "-keyout", join(work, "key.pem"), "-out", join(work, "cert.pem")], { stdio: "ignore" });
  const server = createServer({ key: readFileSync(join(work, "key.pem")), cert: readFileSync(join(work, "cert.pem")) }, serve);
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const port = server.address().port;
  const results = await Promise.all(ADDRESSES.map(([host]) => render(host, port)));
  server.close();

  console.log(`${"Address".padEnd(42)} ${"Version".padEnd(8)} ${"Booking links → server".padEnd(42)} ${"Forms sent".padEnd(28)} Search`);
  ADDRESSES.forEach(([host, version, label], i) => {
    const live = version === "live";
    const api = live ? LIVE_API : PREVIEW_API;
    const where = (problem) => fail(`${host} (${label}): ${problem}`);
    const r = results[i];
    if (r.error) return where(r.error);

    if (r.site !== version) where(`page chose the ${r.site} version`);
    if (live && r.robots.length) where(`live page has robots "${r.robots.join(", ")}"`);
    if (!live && !r.robots.includes("noindex")) where("preview page is not marked noindex");

    for (const link of r.links) if (link.href !== api + link.path) where(`"${link.text}" goes to ${link.href}, expected ${api}${link.path}`);
    for (const path of VISIBLE_PATHS[version]) if (!r.links.some((link) => link.path === path && link.shown)) where(`no visible ${path} link`);
    for (const link of r.links) if (HIDDEN_PATHS.test(link.path)) where(`"${link.text}" links to ${link.path}, which the website doesn't offer`);
    if (r.nav.join(" · ") !== NAV.join(" · ")) where(`top menu is "${r.nav.join(" · ")}", expected "${NAV.join(" · ")}"`);
    if (r.signin !== "Sign in" || r.directCall.join() !== "/call/maggie,/call/maggie") where("shared sign-in or direct calendar link missing");
    if (r.panels.includes("try") || r.panels.includes("call") || /Daily personalized support|Start practice|SAT Prep|Try the student dashboard/i.test(r.text)) where("retired offer is public");
    if (!r.offer.includes("$100 a week") || !r.offer.includes("$50 a week") || !/free 15-minute call/i.test(r.offer))
      where("weekly rates or free call missing");
    if (!r.zone.includes("Eastern") || JSON.stringify(r.schedule) !== JSON.stringify(SCHEDULE))
      where("weekly schedule differs from the three office-hours subjects");
    if (!r.keyboard) where("availability control is not keyboard operable");
    if (r.brand !== "book") where("the logo does not lead to the home page");
    for (const target of r.goTargets) if (!r.panels.includes(target)) where(`a button opens "${target}", which is not a page`);
    if (!live && r.links.some((link) => link.path === "/app" && link.shown)) where("sign-in link is visible");
    const other = live ? new URL(PREVIEW_API).host : new URL(LIVE_API).host;
    for (const url of r.urls) if (url.includes(other)) where(`page links to ${url}`);
    if (r.formsApi !== api + "/forms") where(`forms would post to ${r.formsApi}`);

    const words = r.text.match(PREVIEW_WORDS);
    if (live && words) where(`shows preview wording "${words[0]}"`);
    if (!live && !r.text.includes("Preview. Availability is simulated")) where("preview notice is not shown");
    for (const el of r.previewText) {
      if (!live && (el.got !== el.want || el.hidden)) where(`preview text "${el.want}" not shown (got "${el.got}")`);
      if (live && el.got === el.want && el.want) where(`live page shows preview text "${el.want}"`);
    }
    for (const el of r.liveOnly) {
      if (live && (el.hidden || el.inert)) where(`live-only "${el.what}" is switched off`);
      if (!live && (el.shown || !el.inert)) where(`live-only "${el.what}" is still usable`);
    }

    if (live) {
      if (!r.forms["tj-apply"].shown || r.forms["tj-apply"].inert) where("tutor application is not available");
      if (!r.applyReachesForm) where("Apply now does not bring up the application form");
      if (r.forms.callForm.shown) where("intro-call request form is shown; main keeps it hidden behind the booking page");
    } else {
      if (r.forms["tj-apply"].shown || !r.forms["tj-apply"].inert || r.forms.callForm.shown || !r.forms.callForm.inert) where("a form is usable");
      if (r.applyShown) where("Apply now is shown");
    }
    if (!r.tutorFormReady) where("test could not fill in the tutor application");

    const origin = host === "localhost" ? `https://localhost:${port}` : `https://${host}`;
    const sent = requests.filter((q) => q.origin === origin);
    const posts = sent.filter((q) => q.method === "POST" && q.path === "/forms");
    if (live) {
      const kinds = posts.map((q) => `${q.host}:${new URLSearchParams(q.body).get("form-name")}`).sort().join(" ");
      if (kinds !== `${API_HOSTS[0]}:intro-call ${API_HOSTS[0]}:tutor-application`) where(`form submissions reached ${kinds || "nothing"}`);
      if (!r.tutorForm.sent || !r.callForm.sent) where("a form did not confirm its submission");
    } else {
      if (sent.length) where(`contacted ${sent.map((q) => `${q.method} ${q.host}${q.path}`).join(", ")}`);
      if (r.tutorForm.done || r.callForm.done) where("a form accepted a submission");
    }

    const servers = [...new Set(r.links.map((link) => new URL(link.href).host))].join(", ");
    const forms = live ? `${posts.length}/2 to ${API_HOSTS[0]}` : "0 (blocked)";
    console.log(`${host.padEnd(42)} ${version.padEnd(8)} ${`${r.links.length} → ${servers}`.padEnd(42)} ${forms.padEnd(28)} ${live ? "indexable" : "noindex"}`);
  });
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (failures.length) {
  console.error(`\n${failures.length} problem(s):\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log(`\nPassed: ${ADDRESSES.length} addresses; only the live addresses get the live version, and previews sent nothing.`);

function serve(request, response) {
  const url = new URL(request.url, "https://local");
  const host = (request.headers.host || "").replace(/:\d+$/, "");
  if (API_HOSTS.includes(host)) {
    let body = "";
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", () => {
      requests.push({ host, method: request.method, path: url.pathname, origin: request.headers.origin || "", body });
      const ok = request.method === "POST" && url.pathname === "/forms";
      response.writeHead(ok ? 200 : 404, { "Content-Type": "application/json", "Access-Control-Allow-Origin": request.headers.origin || "*" });
      response.end(JSON.stringify({ ok }));
    });
    return;
  }
  const path = decodeURIComponent(url.pathname);
  if (path === "/__check.html") return send(response, 200, ".html", HARNESS);
  const file = normalize(join(ROOT, path === "/" ? "index.html" : path));
  const inside = file.startsWith(ROOT + sep) && !file.slice(ROOT.length).includes(`${sep}.`);
  if (!inside || !existsSync(file)) return send(response, 404, ".txt", "Not found");
  send(response, 200, extname(file), readFileSync(file));
}

function send(response, status, ext, body) {
  const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".png": "image/png" };
  response.writeHead(status, { "Content-Type": types[ext] || "text/plain", "Cache-Control": "no-store" });
  response.end(body);
}

function render(host, port) {
  const profile = mkdtempSync(join(work, "profile-"));
  const target = host === "localhost" ? `https://localhost:${port}` : `https://${host}`;
  const rules = [host === "localhost" ? "MAP localhost 127.0.0.1" : `MAP ${host} 127.0.0.1:${port}`, ...API_HOSTS.map((api) => `MAP ${api} 127.0.0.1:${port}`), "MAP * ~NOTFOUND"];
  const args = [
    "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--disable-extensions",
    `--user-data-dir=${profile}`, "--ignore-certificate-errors", "--window-size=1400,1000",
    `--host-resolver-rules=${rules.join(", ")}`,
    "--virtual-time-budget=15000", "--dump-dom", `${target}/__check.html`,
  ];
  if (process.env.CI) args.unshift("--no-sandbox");
  return new Promise((done) => {
    execFile(chrome, args, { timeout: 90000, maxBuffer: 32 << 20 }, (error, stdout) => {
      const match = /<pre id="out">([^<]*)<\/pre>/.exec(stdout || "");
      if (match && match[1]) return done(JSON.parse(decodeURIComponent(match[1])));
      done({ error: `page did not finish loading in Chrome${error ? ` (${error.message.split("\n")[0]})` : ""}` });
    });
  });
}

function findChrome() {
  const candidates = [process.env.CHROME_BIN, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium"].filter(Boolean);
  for (const name of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"]) {
    try { candidates.push(execFileSync("which", [name], { encoding: "utf8" }).trim()); } catch {}
  }
  const found = candidates.find((path) => path && existsSync(path));
  if (!found) {
    console.error("Chrome was not found. Install Chrome or set CHROME_BIN; this check cannot pass without a browser.");
    process.exit(1);
  }
  return found;
}
