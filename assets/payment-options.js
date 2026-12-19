const paymentChoices = document.getElementById("payment-choices");
if (typeof paymentChoices.showModal === "function") {
	const triggers = [...document.querySelectorAll('[data-api-path="/office-hours/options"]')];
	let opener;
	function showChoices(trigger) {
		opener = trigger;
		// A trip back from checkout restores this comparison. New visits start with a blank order.
		const comparison = history.state?.comparison || globalThis.crypto?.randomUUID?.();
		if (comparison && onLiveSite()) {
			history.replaceState({ ...history.state, comparison }, "", location.href);
			for (const link of paymentChoices.querySelectorAll("a[data-api-path]")) {
				link.hash = "compare-" + comparison;
			}
		}
		paymentChoices.showModal();
		paymentChoices.scrollTop = 0;
	}
	for (const trigger of triggers) {
		trigger.removeAttribute("data-api-path");
		trigger.href = "#payments";
		trigger.setAttribute("aria-haspopup", "dialog");
		trigger.addEventListener("click", event => {
			if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
			event.preventDefault();
			// Back consumes only this dialog entry and leaves the page and scroll position intact.
			history.pushState({ paymentSource: trigger.id }, "", location.href);
			showChoices(trigger);
		});
	}
	function syncChoices() {
		const source = triggers.find(link => link.id === history.state?.paymentSource);
		if (source || location.hash === "#payments") {
			if (!paymentChoices.open) showChoices(source || triggers[0]);
		} else if (paymentChoices.open) {
			paymentChoices.close();
		}
	}
	document.addEventListener("DOMContentLoaded", syncChoices);
	window.addEventListener("popstate", syncChoices);
	window.addEventListener("hashchange", syncChoices);
	paymentChoices.querySelector(".payment-head button").addEventListener("click", () => paymentChoices.close());
	paymentChoices.addEventListener("close", () => {
		if (paymentChoices.open) return;
		for (const link of paymentChoices.querySelectorAll("a[href][data-api-path]")) link.hash = "";
		if (history.state?.paymentSource) history.back();
		else if (location.hash === "#payments") history.replaceState(null, "", location.pathname + location.search);
		const target = opener?.getClientRects().length ? opener : triggers[0];
		target.focus();
	});
}
