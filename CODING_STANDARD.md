# Coding Standard for The Tutor Lyfe Website

This adapts the shared [Sites coding standard](../CODING_STANDARD.md) to the static website on `dev`. Apply it to new and substantially revised code without reformatting unrelated pages.

- Use descriptive `camelCase` for JavaScript functions and variables. Use `kebab-case` for CSS classes and asset names. Keep booking URL selection in `assets/site-version.js`.
- Group styles and browser behavior by responsibility. Keep `index.html` focused on structure and meaningful customer content. Keep essential labels, prices, Eastern schedules, errors and accessibility text visible.
- Explain nonobvious intent and security boundaries in comments. Clear names and simple branches need no repeated comments. Use named values for prices, time windows and limits instead of unexplained numbers.
- Preserve the existing file's formatting. Local WebStorm defaults prefer tabs, smart tabs, a 140-column guide, semicolons and trailing commas in multiline declarations. Follow the current source style when it differs. Avoid formatting-only churn.
- Keep test-only behavior behind the hostname switch and guard. Preserve noindex, blocked submissions and isolated API routing on the internal site. Test navigation, form behavior and mobile rendering before publishing a change.
