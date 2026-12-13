# thetutorlyfe.com

The main website for The Tutor Lyfe: `index.html` plus the `assets` and `img` folders.

Cloudflare (Worker `square-feather-ec59`) deploys this site automatically whenever `main` changes. Settings are in `wrangler.jsonc`; files listed in `.assetsignore` are not published. An address that isn't a file gets `404.html` (status 404), which links back to the home page.

## Live and preview versions

The same files serve the live site and the internal preview at `thetutorlyfe.jacobdanderson.net`. The website's address picks the version, so `dev` can merge into `main` without edits:

| Website address | Version |
| --- | --- |
| `thetutorlyfe.com`, `www.thetutorlyfe.com` | Live: main's wording, booking through `api.thetutorlyfe.com`, working forms and sign-in, listed in search |
| Anything else: the internal preview, Cloudflare preview links, a local copy | Preview: a preview notice, booking through `api.thetutorlyfe.jacobdanderson.net`, forms switched off, hidden from search |

`index.html` holds the live wording, so search engines read the live page. In the page:

- `data-preview-text="..."` gives an element its preview wording.
- `data-live-only` marks something previews hide and switch off.
- Booking links name only a path: `<a class="btn" href="#call" data-api-path="/call/maggie">`.

`assets/site-version.js` applies these and is the only file that names the booking servers.

`node tests/check-site-versions.mjs` opens the site in headless Chrome under each address and checks what a crawler receives, what a parent sees, where every booking link goes, and that only the live version sends forms. It uses a stand-in booking server, so nothing real is sent. GitHub runs it on every push and pull request.

GitHub also builds the site the way Cloudflare does, without uploading anything (`wrangler deploy --dry-run`, using the Wrangler version locked in `tests/package-lock.json`). A failed "cloudflare-build" check on GitHub shows the error. It catches a broken `wrangler.jsonc`, a missing assets folder and files over Cloudflare's 25 MiB limit. It can't catch problems on Cloudflare's side, a compatibility date set in the future, or settings only the preview deploy uses.

The booking pages and dashboard (api.thetutorlyfe.com) live in the separate repo `api.thetutorlyfe`.

## Pages and booking

Home and About us link straight to Maggie’s calendar. The shared sign-in
serves parents, students and staff. The application is linked from About
us and the footer. Paid registration stays with staff during the call.
SAT enrollment is on hold until course dates and billing are approved.
Use the API’s /policies page for the terms families see before payment.

The older dashboard demo and private lesson page are archived under
legacy/, excluded from static publishing. Old #call links lead to the
calendar and #try returns home. Keep the paired API dev release in sync.
