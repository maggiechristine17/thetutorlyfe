// Checks both versions of the website: what a search crawler receives, and
// what a parent sees and can do.
//
//   node tests/check-site-versions.mjs
//
// Serves this folder over local HTTPS and opens it in headless Chrome under
// each address below. Chrome can reach only this local copy and a stand-in
// for the two booking servers that records every form submission, so nothing
// is sent to a real server. Set CHROME_BIN if Chrome is not in a standard place.

import {execFile, execFileSync} from "node:child_process";
import {existsSync, mkdtempSync, readFileSync, rmSync} from "node:fs";
import {createServer} from "node:https";
import {tmpdir} from "node:os";
import {extname, join, normalize, resolve, sep} from "node:path";
import {fileURLToPath} from "node:url";


const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const LIVE_API = "https://api.thetutorlyfe.com";
const PREVIEW_API = "https://api.thetutorlyfe.jacobdanderson.net";
const API_HOSTS = [new URL(LIVE_API).host, new URL(PREVIEW_API).host];
const PRIVATE_HOST = "thetutorlyfe.jacobdanderson.net";
const SWITCH = "assets/site-version.js";

// The requirement: only the two live addresses get the live version.
const ADDRESSES = [
	["thetutorlyfe.com", "live", "live"],
	["www.thetutorlyfe.com", "live", "live"],
	[PRIVATE_HOST, "preview", "internal preview"],
	["square-feather-ec59.tutorlyfe.workers.dev", "preview", "Cloudflare preview"],
	["dev.thetutorlyfe.pages.dev", "preview", "Pages preview"],
	["staging.thetutorlyfe.com", "preview", "other subdomain"],
	["thetutorlyfe.com.example.net", "preview", "look-alike"],
	["localhost", "preview", "local copy"],
];
// Public entry points are visible on each version.
const VISIBLE_PATHS = ["/call/maggie", "/app"];
// Private lessons are outside the public signup flow.
const HIDDEN_PATHS = /^\/book(\/|$)/;
const NAV = ["Home", "Book a call", "About us"];
const SCHEDULE = [
  ["Algebra 1", "Tuesday 5–6 p.m.", "Saturday 9–10 a.m."],
  ["Algebra 2", "Tuesday 6–7 p.m.", "Saturday 10–11 a.m."],
  ["Geometry", "Wednesday 5–6 p.m.", "Sunday 5–6 p.m."],
  ["SAT Math", "Wednesday 6–7 p.m.", "Sunday 6–7 p.m."],
];
// Reject environment labels without matching actual dashboard preview features.
const PREVIEW_WORDS = /this preview|development preview|disabled in preview|preview\. availability|sample (times|availability)|availability is simulated|\b(is|are) disabled\b/i;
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
  r.desktopForm = !shown(apply) && shown($("tj-apply"));
  frame.style.width = "390px";
  frame.style.height = "844px";
  r.mobileForm = !shown(apply) && shown($("tj-name"));
  frame.style.height = "480px";
  r.applyShown = shown(apply);
  if (r.applyShown) { apply.click(); await sleep(400); r.applyReachesForm = !d.querySelector('[data-panel="join"]').hidden && shown($("tj-apply")); }

  // The schedule layout depends on the actual page height, with only Home visible.
  const panels = [...d.querySelectorAll("[data-panel]")];
  panels.forEach(panel => panel.hidden = panel.dataset.panel !== "book");
  function resizeHome(width, height) {
    frame.style.width = width + "px";
    frame.style.height = height + "px";
    w.dispatchEvent(new w.Event("resize"));
  }
  resizeHome(390, 480);
  const firstClass = d.querySelector(".schedule li");
  const line = selector => firstClass.querySelector(selector).getBoundingClientRect().top;
  r.mobileSchedule = line("h3") < line("span") && line("span") < line("p") &&
    d.querySelector(".schedule-head a").getBoundingClientRect().top >= d.querySelector(".schedule ul").getBoundingClientRect().bottom;
  const mobilePay = $("schedule-payments");
  r.mobileActions = shown(mobilePay) && shown(d.querySelector('.schedule-actions [data-api-path="/call/maggie"]'));
  mobilePay.focus();
  mobilePay.click();
  // Replay Back inside the frame without navigating Chrome's outer test document.
  r.paymentEntry = w.history.state?.paymentSource === mobilePay.id;
  w.history.replaceState(null, "", w.location.href);
  w.dispatchEvent(new w.PopStateEvent("popstate"));
  await sleep(50);
  r.back = r.paymentEntry && !$("payment-choices").open && d.activeElement === mobilePay;
  mobilePay.blur();
  r.shortActions = [[820, 680], [1024, 640]].every(([width, height]) => {
    resizeHome(width, height);
    return [mobilePay, d.querySelector('.schedule-actions [data-api-path="/call/maggie"]')].every(
      button => button?.getBoundingClientRect().height >= 44 && button.getBoundingClientRect().width >= 44
    );
  });
  resizeHome(960, 750);
  r.singlePair = !shown(mobilePay) && shown($("payment-options"));
  resizeHome(1280, 720);
  r.desktopActions = !shown(mobilePay);
  panels.forEach(panel => panel.hidden = false);
  const notice = $("tj-submitBtn-availability");
  r.applicationNotice = notice && shown(notice) && notice === $("tj-apply").querySelector("h2").nextElementSibling
    && notice.textContent === "Applications cannot be submitted on this site.";
  r.hasNotice = !!notice;
  // Compare all common copy separately from the factual limit on submissions.
  r.text = d.body.innerText.replace("Applications cannot be submitted on this site.", "").replace(/\\s+/g, " ");
  r.lastProfileLink = d.querySelector('[data-panel="about"] .card:last-child .profile-call')?.dataset.apiPath;
  r.offer = d.querySelector(".hero").innerText;
  const footer = d.querySelector("footer");
  r.contact = [...footer.querySelectorAll("a")].some(a => shown(a) && a.href === "mailto:thetutorlyfe@gmail.com");
  r.footerPolicy = !!footer.querySelector('a[href*="policies"]') || /privacy/i.test(footer.innerText);
  r.schedule = [...d.querySelectorAll(".schedule li")].map(row =>
    [...row.querySelectorAll("h3, span")].filter(shown).map(el => el.textContent.trim()));
  r.zone = d.querySelector(".schedule-head").innerText;
  r.nav = [...d.querySelectorAll("nav a:not(.signin)")].map((t) => t.textContent.trim());
  r.directCall = [...d.querySelectorAll('nav .call-link,.hero .btn[data-api-path="/call/maggie"]')].map(a=>a.dataset.apiPath);
  r.signin = d.querySelector('nav .signin')?.textContent.trim();
  r.brand = d.querySelector(".brand")?.dataset.go ?? null;
  r.panels = [...d.querySelectorAll("[data-panel]")].map((p) => p.dataset.panel);
  r.goTargets = [...new Set([...d.querySelectorAll("[data-go],nav [data-tab]")].map((b) => b.dataset.go || b.dataset.tab))];
  r.links = [...d.querySelectorAll("a[data-api-path]")].map((a) => ({
    path: a.dataset.apiPath, href: a.href, text: a.textContent.trim(), shown: shown(a),
    comparison: a.closest("#payment-choices") && /^#compare-[a-f0-9-]{36}$/.test(a.hash) ? a.hash : "",
  }));
  const trigger = $("payment-options");
  // Reproduce reverse keyboard navigation from the schedule on a short viewport.
  panels.forEach(panel => panel.hidden = panel.dataset.panel !== "book");
  frame.style.width = "820px";
  frame.style.height = "640px";
  w.scrollTo(0, d.documentElement.scrollHeight);
  d.querySelector(".schedule-head a").focus();
  trigger.focus();
  const target = trigger.getBoundingClientRect();
  const header = d.querySelector("header").getBoundingClientRect();
  r.focusVisible = target.top >= header.bottom && target.bottom <= w.innerHeight &&
    d.elementFromPoint(target.left + target.width / 2, target.top + target.height / 2) === trigger;
  panels.forEach(panel => panel.hidden = false);
  frame.style.width = "1280px";
  frame.style.height = "900px";
  r.paymentLink = shown(trigger) && trigger.href === new URL("/#payments", w.location.origin).href;
  trigger.focus();
  trigger.click();
  const dialog = $("payment-choices");
  resizeHome(667, 375);
  r.landscapeChoices = dialog.scrollHeight <= dialog.clientHeight && [...dialog.querySelectorAll(".btn")].every(button => {
    const rect = button.getBoundingClientRect();
    return rect.top >= 0 && rect.bottom <= w.innerHeight && rect.height >= 44;
  });
  resizeHome(1280, 900);
  const comparison = [...dialog.querySelectorAll("a")].map(a=>a.hash);
  r.comparisonDestinations = [...dialog.querySelectorAll("a")].every(a =>
    a.href === new URL(a.dataset.apiPath + a.hash, w.FORMS_API).href && /^#compare-[a-f0-9-]{36}$/.test(a.hash));
  r.payment = comparison.length === 2 && comparison[0].startsWith("#compare-") && comparison[0] === comparison[1] &&
    dialog.open && dialog.innerText.includes("$100 a week per subject") && dialog.innerText.includes("$110 a week per subject") &&
    !/[$]50|promo(?:tion)? code|discount code/i.test(dialog.innerText) &&
    dialog.innerText.includes("every 7 days until you cancel") && dialog.innerText.includes("1–4 weeks") &&
    dialog.innerText.includes("No automatic renewal") &&
    [...dialog.querySelectorAll("a")].filter(shown).map(a=>a.dataset.apiPath).join() === "/office-hours,/office-hours/one-time";
  // Double text once and keep the header, close button and both choices inside the dialog.
  frame.style.width = "320px";
  const enlarged = [dialog, ...dialog.querySelectorAll("*")].map(el =>
    [el, el.style.fontSize, parseFloat(w.getComputedStyle(el).fontSize)]);
  for (const [el, , size] of enlarged) el.style.fontSize = 2 * size + "px";
  r.reflow = dialog.scrollWidth <= dialog.clientWidth && dialog.getBoundingClientRect().right <= w.innerWidth &&
    [...dialog.querySelectorAll("button,a")].every(el => el.scrollWidth <= el.clientWidth + 1);
  for (const [el, old] of enlarged) el.style.fontSize = old;
  frame.style.width = "1280px";
  // The hosted simulation prevents submit events, even for method="dialog".
  const blockSubmit = event => event.preventDefault();
  d.addEventListener("submit", blockSubmit, true);
  dialog.querySelector('[aria-label="Close payment options"]').click();
  d.removeEventListener("submit", blockSubmit, true);
  r.dismissed = !dialog.open && d.activeElement === $("payment-options");
  w.history.replaceState(null, "", w.location.href);
  r.urls = [];
  for (const el of d.querySelectorAll("[href],[src],[action]")) for (const a of ["href", "src", "action"]) if (el.hasAttribute(a)) r.urls.push(el[a] || el.getAttribute(a));
  r.forms = {};
  for (const id of ["tj-apply", "callForm"]) {
    const form = $(id), submit = form.querySelector('button[type="submit"]');
    r.forms[id] = { shown: shown(form), disabled: submit.disabled, label: submit.textContent };
    // Force both forms open and enable their buttons to exercise the separate submit guard.
    form.hidden = false;
    submit.disabled = false;
  }
  $("tj-name").value = "Test Tutor"; $("tj-email").value = "tutor@example.invalid";
  const warning = $("tj-formErr"), subjects = $("tj-subjChips");
  const corrected = () => warning.hidden && !$("tj-apply").querySelector('[aria-invalid="true"]');
  $("tj-apply").requestSubmit();
  const validation = !warning.hidden;
  r.subjectWarning = validation && warning.nextElementSibling === subjects && subjects.getAttribute("aria-describedby") === warning.id;
  subjects.querySelector(".chip").click();
  r.subjectCorrected = corrected();
  subjects.querySelector(".chip").click();
  $("tj-apply").requestSubmit();
  $("tj-subjOther").value = "Algebra";
  $("tj-subjOther").dispatchEvent(new w.Event("input", {bubbles:true}));
  r.typedCorrected = corrected();
  $("tj-subjOther").value = "";
  subjects.querySelector(".chip").click();
  $("tj-apply").requestSubmit();
  r.timeWarning = !warning.hidden && $("tj-day").getAttribute("aria-invalid") === "true";
  $("tj-day").value = "6";
  $("tj-from").value = "9";
  $("tj-to").value = "10";
  $("tj-addHours").focus();
  $("tj-addHours").click();
  r.timeCorrected = corrected();
  const added = $("tj-times").textContent;
  d.querySelector("#tj-times button").click();
  r.keyboard = added.includes("Sunday: 4pm–5pm") && !$("tj-times").children.length && d.activeElement === $("tj-day");
  $("tj-addHours").click();
  r.tutorFormReady = $("tj-slotCount").textContent === "1 hour selected";
  $("tj-apply").requestSubmit();
  $("cName").value = "Test Parent"; $("cEmail").value = "parent@example.invalid";
  $("callForm").requestSubmit();
  for (let i = 0; i < 40 && ($("tj-doneCard").hidden || $("callDone").hidden); i++) await sleep(100);
  const confirmed = () => !$("tj-doneCard").hidden && $("tj-doneMsg").textContent === "Application received" && $("tj-retry").hidden;
  if (!$("tj-retry").hidden && !$("tj-doneCard").hidden) {
    r.failedSafely = $("tj-doneMsg").textContent === "Your application could not be sent" && $("tj-copyFallback").hidden;
    $("tj-retry").click();
    r.keptAnswers = $("tj-name").value === "Test Tutor" && $("tj-email").value === "tutor@example.invalid";
    $("tj-apply").requestSubmit();
    for (let i = 0; i < 40 && $("tj-doneCard").hidden; i++) await sleep(100);
  }
  r.tutorForm = { done: !$("tj-doneCard").hidden, sent: confirmed() && $("tj-copyFallback").hidden };
  r.callForm = { done: !$("callDone").hidden, sent: $("callCopy").hidden && !$("callDone").hidden };
  document.getElementById("out").textContent = encodeURIComponent(JSON.stringify(r));
};
frame.src = "/#join";
document.body.append(frame);
</script>`;

const failures = [];
const fail = (message) => failures.push(message);

// 1. Source: no page or script may name a booking or payment server except the switch.
const tracked = execFileSync("git", ["ls-files", "-z"], {cwd: ROOT, encoding: "utf8"}).split("\0").filter(Boolean);
for (const file of tracked) {
	if (file === SWITCH || file.startsWith("tests/") || file.startsWith(".github/") || file.endsWith(".md")) continue;
	if (/\.(jpe?g|png|gif|webp|ico|woff2?)$/i.test(file)) continue;
	readFileSync(join(ROOT, file), "utf8").split(/\r?\n/).forEach((line, i) => {
		if (BOOKING_SERVER.test(line)) fail(`${file}:${i + 1} names a booking or payment server. Use data-api-path="/..." instead.`);
	});
}

// 2. Crawlers that don't run scripts get the same file at every address. It must be the live page.
const page = readFileSync(join(ROOT, "index.html"), "utf8");
const policy = readFileSync(join(ROOT, "policies.html"), "utf8");
if (!policy.includes("Renewals and cancellations") || !policy.includes("<h2>Privacy</h2>") || !policy.includes("mailto:thetutorlyfe@gmail.com"))
	fail("Enrollment must retain the policy page with cancellation, privacy and contact information");
if (page.includes("hello@thetutorlyfe.com") || !page.includes('href="mailto:thetutorlyfe@gmail.com">email your application'))
	fail("The tutor application must use the public contact address");
const rawText = page.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " ");
if (/<meta[^>]+name=["']?robots/i.test(page)) fail("index.html has a robots meta tag; the live page must stay indexable");
const rawPreview = rawText.match(PREVIEW_WORDS);
if (rawPreview) fail(`index.html shows preview wording ("${rawPreview[0]}") to crawlers`);
console.log(`Crawler without scripts, every address: live wording, no noindex tag, no booking-server URLs.${failures.length ? " FAILED" : ""}\n`);

// 3. Cloudflare answers an address that isn't a file with 404.html, which leads back home.
const wrangler = readFileSync(join(ROOT, "wrangler.jsonc"), "utf8");
if (!/"not_found_handling"\s*:\s*"404-page"/.test(wrangler)) fail("wrangler.jsonc must set assets.not_found_handling to \"404-page\"");
if (!existsSync(join(ROOT, "404.html")) || !/href="\/"/.test(readFileSync(join(ROOT, "404.html"), "utf8"))) fail("404.html must exist and link to the home page");

// 4. Each address in Chrome.
const chrome = findChrome();
const work = mkdtempSync(join(tmpdir(), "tutorlyfe-site-"));
const requests = [];
let captureFixture = false;
let server;
try {
	execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost",
		"-keyout", join(work, "key.pem"), "-out", join(work, "cert.pem")], {stdio: "ignore"});
	server = createServer({key: readFileSync(join(work, "key.pem")), cert: readFileSync(join(work, "cert.pem"))}, serve);
	await new Promise((done) => server.listen(0, "127.0.0.1", done));
	const port = server.address().port;
	const results = await Promise.all(ADDRESSES.map(([host]) => render(host, port)));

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

		for (const link of r.links) if (link.href !== api + link.path + link.comparison) where(`"${link.text}" goes to ${link.href}, expected ${api}${link.path}`);
		for (const path of VISIBLE_PATHS) if (!r.links.some((link) => link.path === path && link.shown)) where(`no visible ${path} link`);
		for (const link of r.links) if (HIDDEN_PATHS.test(link.path)) where(`"${link.text}" links to ${link.path}, which the website doesn't offer`);
		if (r.nav.join(" · ") !== NAV.join(" · ")) where(`top menu is "${r.nav.join(" · ")}", expected "${NAV.join(" · ")}"`);
		if (r.signin !== "Sign in" || r.directCall.join() !== "/call/maggie,/call/maggie") where("shared sign-in or direct calendar link missing");
		if (r.panels.includes("try") || r.panels.includes("call") || /Daily personalized support|Start practice|SAT Prep|Try the student dashboard/i.test(r.text)) where("retired offer is public");
		if (!["Algebra 1", "Algebra 2", "Geometry", "SAT Math", "questions", "two one-hour online sessions each week"].every(text => r.offer.includes(text)) || !r.offer.includes("$100 a week per subject") || !/free 15-minute (?:video )?call/i.test(r.offer))
			where("weekly rate or free call missing");
		if (!/personalized answers to homework questions throughout the week at no extra cost/i.test(r.offer) || /unlimited/i.test(r.offer))
			where("weekly homework support must be clear without promising unlimited replies");
		if (!r.contact || r.footerPolicy) where("the footer should offer a direct email contact in place of the policy link");
		if (/\$50\b|promo(?:tion)? code|discount code/i.test(r.offer)) where("retired pricing or private offer in the homepage");
		if (!r.zone.includes("Eastern") || JSON.stringify(r.schedule) !== JSON.stringify(SCHEDULE))
			where("weekly schedule differs from the four office-hours subjects");
		if (!r.mobileSchedule) where("class times should precede topics and tutor profiles on phones");
		if (!r.focusVisible) where("the header hides the focused payment link");
		if (!r.reflow) where("large text clips a payment control");
		if (!r.paymentLink) where("the payment link must open the same comparison in a new tab");
		if (!r.comparisonDestinations || !r.payment) where("payment comparison missing either offer");
		if (!r.dismissed) where("close button must dismiss payment options and return focus without submitting a form");
		if (!r.keyboard) where("availability control is not keyboard operable");
		if (r.brand !== "book") where("the logo does not lead to the home page");
		for (const target of r.goTargets) if (!r.panels.includes(target)) where(`a button opens "${target}", which is not a page`);
		const other = live ? new URL(PREVIEW_API).host : new URL(LIVE_API).host;
		for (const url of r.urls) if (url.includes(other)) where(`page links to ${url}`);
		if (r.formsApi !== api + "/forms") where(`forms would post to ${r.formsApi}`);

		const words = r.text.match(PREVIEW_WORDS);
		if (words) where(`shows preview wording "${words[0]}"`);
		if (live ? r.hasNotice : !r.applicationNotice) where("submission availability must be clear before the first field");
		if (r.lastProfileLink !== "/call/maggie") where("the final profile must link to Maggie's calendar");
		if (r.text !== results[0].text) where("visible copy differs from the production host");
		if (!r.mobileActions || !r.shortActions || !r.desktopActions || !r.back) where("mobile enrollment or Back lost its origin");
		if (!r.singlePair) where("the schedule repeats the visible enrollment buttons on tablets");
		if (!r.landscapeChoices) where("both payment choices must fit on a landscape phone");
		if (!r.mobileForm || !r.desktopForm || !r.applyShown || !r.applyReachesForm || !r.forms["tj-apply"].shown) where("Apply now does not reach the tutor application");
		if (r.forms.callForm.shown) where("legacy call request form is visible");
		if (r.forms["tj-apply"].label !== "Submit application" || r.forms.callForm.label !== "Request my free intro call")
			where("unexpected submission labels");
		for (const [id, form] of Object.entries(r.forms)) {
			if (form.disabled !== !live) where(`${id} submit button has the wrong state`);
		}
		if (!r.tutorFormReady) where("test could not fill in the tutor application");

		const origin = host === "localhost" ? `https://localhost:${port}` : `https://${host}`;
		const sent = requests.filter((q) => q.origin === origin);
		const posts = sent.filter((q) => q.method === "POST" && q.path === "/forms");
		if (live) {
			if (!r.subjectWarning || !r.subjectCorrected || !r.typedCorrected) where("subject validation failed to follow the selection");
			if (!r.timeWarning || !r.timeCorrected) where("availability validation failed to follow the selected hours");
			const kinds = posts.map((q) => `${q.host}:${new URLSearchParams(q.body).get("form-name")}`).sort().join(" ");
			if (kinds !== `${API_HOSTS[0]}:intro-call ${API_HOSTS[0]}:tutor-application`) where(`form submissions reached ${kinds || "nothing"}`);
			if (!posts.some(q => new URLSearchParams(q.body).get("availability") === "Sunday: 4pm–5pm ET"))
				where("tutor availability is missing the Eastern time label");
			if (!r.tutorForm.sent || !r.callForm.sent) where("a form did not confirm its submission");
		} else {
			if (sent.length) where(`contacted ${sent.map((q) => `${q.method} ${q.host}${q.path}`).join(", ")}`);
			if (r.tutorForm.done || r.callForm.done) where("a form accepted a submission");
		}

		const servers = [...new Set(r.links.map((link) => new URL(link.href).host))].join(", ");
		const forms = live ? `${posts.length}/2 to ${API_HOSTS[0]}` : "0 (blocked)";
		console.log(`${host.padEnd(42)} ${version.padEnd(8)} ${`${r.links.length} → ${servers}`.padEnd(42)} ${forms.padEnd(28)} ${live ? "indexable" : "noindex"}`);
	});

	// Supplying the same marker to another host must not make it writable.
	requests.length = 0;
	captureFixture = true;
	const [privateSite, other] = await Promise.all([PRIVATE_HOST, "staging.thetutorlyfe.com"].map(host => render(host, port)));
	if (privateSite.error || other.error) fail(privateSite.error || other.error);
	else {
		if (privateSite.hasNotice || privateSite.forms["tj-apply"].disabled || !privateSite.tutorForm.sent ||
			!privateSite.failedSafely || !privateSite.keptAnswers || !privateSite.robots.includes("noindex") || privateSite.site !== "preview")
			fail("Private applications must recover from expired access and confirm only after capture");
		if (!privateSite.forms.callForm.disabled || privateSite.callForm.done || !other.applicationNotice || other.tutorForm.done)
			fail("The capture marker enabled another form or another host");
		if (requests.length !== 2 || requests.some(q => q.host !== PRIVATE_HOST || q.origin !== `https://${PRIVATE_HOST}` ||
			q.method !== "POST" || q.path !== "/forms" || new URLSearchParams(q.body).get("form-name") !== "tutor-application"))
			fail("Expected only an isolated tutor application and its retry");
	}
} finally {
	server?.close();
	rmSync(work, {recursive: true, force: true});
}

if (failures.length) {
	console.error(`\n${failures.length} problem(s):\n- ${failures.join("\n- ")}`);
	process.exit(1);
}
console.log(`\nPassed: ${ADDRESSES.length} addresses plus private application capture and retry. Read-only previews sent nothing.`);

function serve(request, response) {
	const url = new URL(request.url, "https://local");
	const host = (request.headers.host || "").replace(/:\d+$/, "");
	if (API_HOSTS.includes(host) || url.pathname === "/forms") {
		let body = "";
		request.on("data", (chunk) => { body += chunk; });
		request.on("end", () => {
			requests.push({host, method: request.method, path: url.pathname, origin: request.headers.origin || "", body});
			if (captureFixture && host === PRIVATE_HOST && requests.length === 1)
				return send(response, 200, ".html", "<h1>Sign in</h1>");
			const ok = request.method === "POST" && url.pathname === "/forms";
			response.writeHead(ok ? 200 : 404, {"Content-Type": "application/json", "Access-Control-Allow-Origin": request.headers.origin || "*"});
			response.end(JSON.stringify({ok}));
		});
		return;
	}
	const path = decodeURIComponent(url.pathname);
	if (path === "/__check.html") return send(response, 200, ".html", HARNESS);
	if (captureFixture && path === "/")
		return send(response, 200, ".html", page.replace("<html ", '<html data-test-applications="capture" '));
	const file = normalize(join(ROOT, path === "/" ? "index.html" : path));
	const inside = file.startsWith(ROOT + sep) && !file.slice(ROOT.length).includes(`${sep}.`);
	if (!inside || !existsSync(file)) return send(response, 404, ".txt", "Not found");
	send(response, 200, extname(file), readFileSync(file));
}

function send(response, status, ext, body) {
	const types = {".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".png": "image/png"};
	response.writeHead(status, {"Content-Type": types[ext] || "text/plain", "Cache-Control": "no-store"});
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
		execFile(chrome, args, {timeout: 90000, maxBuffer: 32 << 20}, (error, stdout) => {
			const match = /<pre id="out">([^<]*)<\/pre>/.exec(stdout || "");
			if (match && match[1]) return done(JSON.parse(decodeURIComponent(match[1])));
			done({error: `page did not finish loading in Chrome${error ? ` (${error.message.split("\n")[0]})` : ""}`});
		});
	});
}

function findChrome() {
	const candidates = [process.env.CHROME_BIN, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
		"/Applications/Chromium.app/Contents/MacOS/Chromium"].filter(Boolean);
	for (const name of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"]) {
		try {
			candidates.push(execFileSync("which", [name], {encoding: "utf8"}).trim());
		} catch {
		}
	}
	const found = candidates.find((path) => path && existsSync(path));
	if (!found) {
		console.error("Chrome was not found. Install Chrome or set CHROME_BIN; this check cannot pass without a browser.");
		process.exit(1);
	}
	return found;
}
