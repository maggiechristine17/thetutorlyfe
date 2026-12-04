# thetutorlyfe.com

This preview branch shows simulated booking availability at
`thetutorlyfe.jacobdanderson.net`. Its call and tutoring links use the matching
preview API, and forms and sign-in are disabled.

The main website for The Tutor Lyfe: `index.html` plus the `assets` and `img` folders.

Cloudflare (Worker `square-feather-ec59`) deploys this site automatically whenever `main` changes. Settings are in `wrangler.jsonc`; files listed in `.assetsignore` are not published.

The booking pages and dashboard (api.thetutorlyfe.com) live in the separate repo `api.thetutorlyfe`.
