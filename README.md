# thetutorlyfe.com

The main website for The Tutor Lyfe: `index.html` plus the `assets` and `img` folders.

Cloudflare (Worker `square-feather-ec59`) deploys this site automatically whenever `main` changes. Settings are in `wrangler.jsonc`; files listed in `.assetsignore` are not published.

The `dev` branch is the internal preview at `thetutorlyfe.jacobdanderson.net`. It shows simulated booking availability, and its forms and sign-in are disabled.

## Booking links

Booking buttons pick their server from the website's address, so `dev` can merge into `main` without editing links:

| Website address | Booking server |
| --- | --- |
| `thetutorlyfe.com`, `www.thetutorlyfe.com` | `api.thetutorlyfe.com` |
| Anything else: the internal preview, Cloudflare preview links, a local copy | `api.thetutorlyfe.jacobdanderson.net` |

Write a booking link as `<a class="btn" href="#session" data-api-path="/book/joe">`. The `href` is only a fallback if the page script can't run. `assets/api-links.js` is the only file that names the servers.

`node tests/check-api-links.mjs` opens the site in headless Chrome under each address and checks where every booking link goes. GitHub runs it on every push and pull request.

The booking pages and dashboard (api.thetutorlyfe.com) live in the separate repo `api.thetutorlyfe`.
