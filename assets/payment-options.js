const paymentOptions = document.getElementById("payment-options");
const paymentChoices = document.getElementById("payment-choices");
if (typeof paymentChoices.showModal === "function") {
	// A copied link or new tab should open this same comparison, including on the isolated host.
	paymentOptions.removeAttribute("data-api-path");
	paymentOptions.href = "#payments";
	paymentOptions.setAttribute("aria-haspopup", "dialog");
	function openFromLink() {
		if (location.hash === "#payments" && !paymentChoices.open) paymentChoices.showModal();
	}
	document.addEventListener("DOMContentLoaded", openFromLink);
	window.addEventListener("hashchange", openFromLink);
	paymentOptions.addEventListener("click", event => {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		paymentChoices.showModal();
	});
	// Closing the dialog must also work on hosts that block form submissions.
	paymentChoices.querySelector(".payment-head button").addEventListener("click", () => paymentChoices.close());
	paymentChoices.addEventListener("close", () => {
		if (location.hash === "#payments") history.replaceState(history.state, "", location.pathname + location.search);
		paymentOptions.focus();
	});
}
