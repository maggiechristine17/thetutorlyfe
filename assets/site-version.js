/* Only the public site can open accounts, start bookings or collect applications. */
(() => {
	const live = ["https://thetutorlyfe.com", "https://www.thetutorlyfe.com"].includes(location.origin);
	const api = "https://api.thetutorlyfe.com";
	document.documentElement.dataset.site = live ? "live" : "preview";
	window.onLiveSite = () => live;
	window.FORMS_API = live ? api + "/forms" : null;
	window.tutorApplicationURL = window.FORMS_API;

	if (!live) {
		const robots = document.createElement("meta");
		robots.name = "robots";
		robots.content = "noindex";
		document.head.append(robots);
	}

	document.addEventListener("DOMContentLoaded", () => {
		for (const link of document.querySelectorAll("a[data-api-path]")) {
			const path = link.dataset.apiPath;
			if (live && /^\/[A-Za-z0-9/_-]*$/.test(path)) {
				link.href = api + path;
			} else {
				link.removeAttribute("href");
				link.setAttribute("role", "link");
				link.setAttribute("aria-disabled", "true");
			}
		}
	});
})();
