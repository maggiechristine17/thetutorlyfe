const paymentOptions = document.getElementById("payment-options");
const paymentChoices = document.getElementById("payment-choices");
if (typeof paymentChoices.showModal === "function") {
	paymentOptions.setAttribute("aria-haspopup", "dialog");
	paymentOptions.addEventListener("click", event => {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		paymentChoices.showModal();
	});
	paymentChoices.addEventListener("close", () => paymentOptions.focus());
}
