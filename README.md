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

## Production addresses

Only `https://thetutorlyfe.com` and `https://www.thetutorlyfe.com` use the live
booking and sign-in service at `https://api.thetutorlyfe.com`. Other hosts show
a read-only copy. They have no API links or writable forms. Use the paired
`dev` branches for a working private walkthrough.

Put API paths in `data-api-path`. Keep the public origin in `assets/site-version.js`.
Run `node tests/check-site-versions.mjs` to check the public and read-only versions.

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
