/* Only the two live hosts use production services. Booking and sign-in links name only a path. */
(() => {
	const LIVE_SITES = ["thetutorlyfe.com", "www.thetutorlyfe.com"];
	const live = LIVE_SITES.includes(location.hostname);
	const API = live ? "https://api.thetutorlyfe.com" : "https://api.thetutorlyfe.jacobdanderson.net";
	const root = document.documentElement;

	root.dataset.site = live ? "live" : "preview";
	window.onLiveSite = () => live;
	window.FORMS_API = API + "/forms";

	// The private host signals when it can capture applications. It must authorize each POST independently.
	const capture = location.origin === "https://thetutorlyfe.jacobdanderson.net" && root.dataset.testApplications === "capture";
	window.tutorApplicationURL = live ? window.FORMS_API : capture ? location.origin + "/forms" : null;

	if (!live) {
		const robots = document.createElement("meta");
		robots.name = "robots";
		robots.content = "noindex";
		document.head.append(robots);
	}

	document.addEventListener("DOMContentLoaded", () => {
		for (const link of document.querySelectorAll("a[data-api-path]")) {
			const path = link.dataset.apiPath;
			if (/^\/[A-Za-z0-9/_-]*$/.test(path)) link.href = API + path;
		}
	});
})();
