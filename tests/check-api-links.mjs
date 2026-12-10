// Checks where the booking links actually go on each website address.
//
//   node tests/check-api-links.mjs
//
// Serves this folder over local HTTPS, opens it in headless Chrome under each
// address below, and reads every booking link after the page scripts have run.
// Chrome can reach only the local copy, so the check never contacts a real
// booking server. Set CHROME_BIN if Chrome is not in a standard location.

import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:https";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const LIVE_API = "https://api.thetutorlyfe.com";
const PREVIEW_API = "https://api.thetutorlyfe.jacobdanderson.net";
const RESOLVER = "assets/api-links.js";

// The requirement: only the live website reaches the live booking server.
const ADDRESSES = [
  ["thetutorlyfe.com", "live", LIVE_API],
  ["www.thetutorlyfe.com", "live", LIVE_API],
  ["thetutorlyfe.jacobdanderson.net", "internal preview", PREVIEW_API],
  ["square-feather-ec59.tutorlyfe.workers.dev", "Cloudflare preview", PREVIEW_API],
  ["dev.thetutorlyfe.pages.dev", "Pages preview", PREVIEW_API],
  ["staging.thetutorlyfe.com", "other subdomain", PREVIEW_API],
  ["thetutorlyfe.com.example.net", "look-alike", PREVIEW_API],
  ["localhost", "local copy", PREVIEW_API],
];
// Each of these must be on the page as a booking link.
const REQUIRED_PATHS = { "/call/maggie": "free intro call", "/book/joe": "lesson booking" };
const API_HOST = /api\.thetutorlyfe\.com|thetutorlyfe\.jacobdanderson\.net/;

// Loads the real page in a frame at the same address and reports its links once it has loaded.
const HARNESS = `<!doctype html><title>Link check</title><pre id="out"></pre><script>
const frame = document.createElement("iframe");
frame.onload = () => {
  const w = frame.contentWindow, d = w.document;
  const urls = [];
  for (const el of d.querySelectorAll("[href],[src],[action]")) for (const a of ["href", "src", "action"]) if (el.hasAttribute(a)) urls.push(el[a] || el.getAttribute(a));
  const links = [...d.querySelectorAll("a[data-api-path]")].map((a) => ({ path: a.dataset.apiPath, href: a.href, text: a.textContent.trim() }));
  document.getElementById("out").textContent = encodeURIComponent(JSON.stringify({ links, urls, formsApi: w.FORMS_API ?? null }));
};
frame.src = "/";
document.body.append(frame);
</script>`;

const failures = [];
const fail = (message) => failures.push(message);

// 1. Source scan: no page or script may name a booking server except the resolver.
const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8" }).split("\0").filter(Boolean);
for (const file of tracked) {
  if (file === RESOLVER || file.startsWith("tests/") || file.startsWith(".github/") || file.endsWith(".md")) continue;
  if (/\.(jpe?g|png|gif|webp|ico|woff2?)$/i.test(file)) continue;
  readFileSync(join(ROOT, file), "utf8").split(/\r?\n/).forEach((line, i) => {
    if (API_HOST.test(line)) fail(`${file}:${i + 1} names a booking server. Use data-api-path="/..." instead.`);
  });
}

// 2. Browser check under each address.
const chrome = findChrome();
const work = mkdtempSync(join(tmpdir(), "tutorlyfe-links-"));
try {
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost",
    "-keyout", join(work, "key.pem"), "-out", join(work, "cert.pem")], { stdio: "ignore" });
  const server = createServer({ key: readFileSync(join(work, "key.pem")), cert: readFileSync(join(work, "cert.pem")) }, serve);
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const port = server.address().port;
  const results = await Promise.all(ADDRESSES.map(([host]) => render(host, port)));
  server.close();

  console.log("Address                                    Version            Booking links");
  ADDRESSES.forEach(([host, label, api], i) => {
    const page = results[i];
    if (page.error) { fail(`${host}: ${page.error}`); return; }
    const where = new Set();
    for (const link of page.links) {
      where.add(link.href);
      if (link.href !== api + link.path) fail(`${host}: "${link.text}" goes to ${link.href}, expected ${api}${link.path}`);
    }
    for (const [path, name] of Object.entries(REQUIRED_PATHS)) {
      if (!page.links.some((link) => link.path === path)) fail(`${host}: no ${name} link (${path}) on the page`);
    }
    if (page.formsApi !== api + "/forms") fail(`${host}: forms would post to ${page.formsApi}, expected ${api}/forms`);
    const other = api === LIVE_API ? "thetutorlyfe.jacobdanderson.net" : "api.thetutorlyfe.com";
    for (const url of page.urls) if (url.includes(other)) fail(`${host}: page links to ${url}`);
    console.log(`${host.padEnd(42)} ${label.padEnd(18)} ${page.links.length} → ${[...where].join(", ")}`);
  });
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (failures.length) {
  console.error(`\n${failures.length} problem(s):\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log(`\nPassed: ${ADDRESSES.length} addresses, live booking server only on the live website.`);

function serve(request, response) {
  const path = decodeURIComponent(new URL(request.url, "https://local").pathname);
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
  const args = [
    "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--disable-extensions",
    `--user-data-dir=${profile}`, "--ignore-certificate-errors",
    `--host-resolver-rules=MAP ${host} 127.0.0.1, MAP * ~NOTFOUND`,
    "--virtual-time-budget=10000", "--dump-dom", `https://${host}:${port}/__check.html`,
  ];
  if (process.env.CI) args.unshift("--no-sandbox");
  return new Promise((done) => {
    execFile(chrome, args, { timeout: 60000, maxBuffer: 16 << 20 }, (error, stdout) => {
      const match = /<pre id="out">([^<]*)<\/pre>/.exec(stdout || "");
      if (match && match[1]) return done(JSON.parse(decodeURIComponent(match[1])));
      done({ error: `page did not load in Chrome${error ? ` (${error.message.split("\n")[0]})` : ""}` });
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
