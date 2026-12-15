# thetutorlyfe.com

## Branches

Work on `dev` in both repositories. The private server follows those two branches.
After the shared sign-in, choose **Sign in**, then **Parent**, **Student**, **Tutor** or **Admin**.
**Switch test role** changes dashboards. **Return to guest** stays inside the shared entrance.
These controls and all fictional accounts belong to the private server.

Use `codex/production-candidate` in each repository to prepare a matched pair for `main`.
Merge reviewed `dev` changes into the candidates and check both together before seeking
approval to publish. Keep the production settings on the candidate branches.

The main website for The Tutor Lyfe: `index.html` plus the `assets` and `img` folders.

Cloudflare (Worker `square-feather-ec59`) deploys this site automatically whenever `main` changes. Settings are in `wrangler.jsonc`; files listed in `.assetsignore` are not published. An address that isn't a file gets `404.html` (status 404), which links back to the home page.

## Live and preview versions

All addresses use the same page content, navigation, sign-in and application form. The hostname selects the backend and permissions at runtime, so merging `dev` into `main` requires no URL or copy changes.

| Website address                                                                               | API                                   | Submissions | Search    |
|-----------------------------------------------------------------------------------------------|---------------------------------------|-------------|-----------|
| `thetutorlyfe.com` and `www.thetutorlyfe.com`                                                 | `api.thetutorlyfe.com`                | Enabled     | Indexable |
| `thetutorlyfe.jacobdanderson.net` | `api.thetutorlyfe.jacobdanderson.net` | Private tutor application capture when available | Noindex |
| All other addresses, including Cloudflare previews and local copies | `api.thetutorlyfe.jacobdanderson.net` | Blocked | Noindex |

The private website accepts a tutor application for testing only when its HTTPS response includes `data-test-applications="capture"` on `<html>`. This signals availability only. The same-origin `POST /forms` endpoint must independently authenticate the developer and store the application in the isolated test inbox. A JSON `{"ok":true}` confirms capture. Redirects and sign-in pages leave the answers available for retry. The flag is absent from static files and ignored on other hosts.

Use paths such as `data-api-path="/call/maggie"` in `index.html`. Only `assets/site-version.js` names the booking servers.

`node tests/check-site-versions.mjs` opens the site in headless Chrome under each address and checks what a crawler receives, what a parent sees, where every booking link goes, and where each form can submit. It uses a stand-in booking server, so nothing real is sent. GitHub runs it on every push and pull request.

GitHub also builds the site the way Cloudflare does, without uploading anything (`wrangler deploy --dry-run`, using the Wrangler version locked in `tests/package-lock.json`). A failed "cloudflare-build" check on GitHub shows the error. It catches a broken `wrangler.jsonc`, a missing assets folder and files over Cloudflare's 25 MiB limit. It can't catch problems on Cloudflare's side, a compatibility date set in the future, or settings only the preview deploy uses.

The booking pages and dashboard (api.thetutorlyfe.com) live in the separate repo `api.thetutorlyfe`.

## Pages and booking

Home and About us link straight to Maggie’s calendar. The shared sign-in
serves parents, students and staff. The footer links to tutor applications. Families can enroll in weekly
office hours or buy one to four weeks from the homepage or dashboard.
Maggie can copy either offer on a call. SAT Math runs weekly like the other subjects.

Before publishing this homepage, release the matching API through the owner's
production process and run `node tests/check-enrollment.mjs` against the public API.
Verify both purchases, the class calendar and renewal in a separate Stripe test
environment. The public check only reads the enrollment and policy pages. A generic success response
does not establish that either checkout works.

Old #call links lead to the calendar and #try returns home. Keep the paired
API dev release in sync.
