(() => {
	function show() {
		let name = location.hash.slice(1);
		if (name === "call" && onLiveSite()) {
			location.replace(document.querySelector("nav [data-api-path]").href);
			return;
		}
		if (name === "tutors") name = "about";
		if (!["about", "join"].includes(name)) name = "book";
		for (const link of document.querySelectorAll("nav [data-tab]")) {
			if (link.dataset.tab === name) link.setAttribute("aria-current", "page");
			else link.removeAttribute("aria-current");
		}
		for (const page of document.querySelectorAll("[data-panel]")) {
			page.hidden = page.dataset.panel !== name;
		}
		const heading = document.querySelector("[data-panel]:not([hidden]) h1");
		heading.tabIndex = -1;
		if (location.hash) heading.focus({preventScroll: true});
		window.scrollTo(0, 0);
	}

	// Only repeat the actions below the schedule when the original pair scrolls out of reach.
	// Measure without the repeat row so that showing it cannot change the decision.
	const original = document.querySelector(".hero-actions .btn");
	const repeat = document.querySelector(".schedule-actions");
	const footer = document.querySelector("footer");
	function fitScheduleActions() {
		if (!original.getClientRects().length || repeat.contains(document.activeElement)) return;
		const extra = repeat.hidden ? 0 : repeat.getBoundingClientRect().height + parseFloat(getComputedStyle(repeat).marginTop);
		const span = footer.getBoundingClientRect().bottom - extra - original.getBoundingClientRect().top;
		repeat.hidden = span + 8 <= window.innerHeight;
	}
	if (typeof ResizeObserver === "function") {
		const observer = new ResizeObserver(fitScheduleActions);
		for (const section of [document.querySelector(".hero"), document.querySelector(".schedule ul"), footer]) observer.observe(section);
	}
	repeat.addEventListener("focusout", () => requestAnimationFrame(fitScheduleActions));
	window.addEventListener("resize", fitScheduleActions);
	fitScheduleActions();

	window.addEventListener("hashchange", show);
	document.addEventListener("DOMContentLoaded", show);
})();
