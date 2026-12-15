/* Allow local interaction while blocking both clicks and keyboard submissions. */
if (!onLiveSite()) {
	document.addEventListener("DOMContentLoaded", () => {
		// Reuse the notice supplied by the test host when available.
		const form = document.getElementById("tj-apply");
		const button = document.getElementById("tj-submitBtn");
		const notice = document.getElementById("tj-submitBtn-availability") || document.createElement("small");
		notice.id = "tj-submitBtn-availability";
		if (!notice.textContent) notice.textContent = "Applications cannot be submitted on this site.";
		form.querySelector("h2").after(notice);
		form.setAttribute("aria-describedby", notice.id);
		if (!button.hasAttribute("aria-describedby")) button.setAttribute("aria-describedby", notice.id);
	});

	for (const id of ["tj-apply", "callForm"]) {
		const form = document.getElementById(id);
		form.querySelector("button[type=\"submit\"]").disabled = true;
		form.addEventListener("submit", event => {
			event.preventDefault();
			event.stopImmediatePropagation();
		}, {capture: true});
	}
}

(() => {

	(() => {
		const $ = id => document.getElementById(id);
		document.querySelector("#tj [data-scroll]").addEventListener("click", () => $("tj-name").focus());

		function chips(box, list, single) {
			list.forEach(t => {
				const b = document.createElement("button");
				b.type = "button";
				b.className = "chip";
				b.textContent = t;
				b.setAttribute("aria-pressed", "false");
				b.addEventListener("click", () => {
					const on = b.getAttribute("aria-pressed") !== "true";
					if (single) box.querySelectorAll(".chip").forEach(x => x.setAttribute("aria-pressed", "false"));
					b.setAttribute("aria-pressed", on);
				});
				box.appendChild(b);
			});
		}

		const picked = box => [...box.querySelectorAll("[aria-pressed=\"true\"]")].map(b => b.textContent);
		chips($("tj-subjChips"), ["Elementary Math", "Prealgebra", "Algebra 1", "Geometry", "Algebra 2", "Trigonometry", "Precalculus", "Calculus", "Statistics", "Physics", "Chemistry", "Biology", "SAT/ACT Math", "SAT/ACT Reading & Writing", "Reading", "Writing", "Grammar", "Spanish", "French", "Study skills / Executive function"]);
		chips($("tj-gradeChips"), ["Elementary (K–5)", "Middle (6–8)", "High school (9–12)", "College", "Adult / test prep"]);
		chips($("tj-ldChips"), ["Yes, a lot", "Some", "Not yet"], true);

		const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
		const startHour = 7, count = 14;
		const hours = days.map(() => Array(count).fill(false));
		const day = $("tj-day"), from = $("tj-from"), to = $("tj-to"), rangeError = $("tj-availError");
		const formatHour = h => (h % 12 || 12) + (h < 12 ? "am" : "pm");
		days.forEach((name, i) => day.add(new Option(name, i)));
		for (let h = 0; h < count; h++) {
			from.add(new Option(formatHour(startHour + h), h));
			to.add(new Option(formatHour(startHour + h + 1), h + 1));
		}

		function ranges(selected) {
			const result = [];
			for (let h = 0; h < count; h++) {
				if (!selected[h]) continue;
				const first = h;
				while (selected[h + 1]) h++;
				result.push(formatHour(startHour + first) + "–" + formatHour(startHour + h + 1));
			}
			return result;
		}

		function availability() {
			return hours.map((selected, i) => selected.some(Boolean) ? days[i] + ": " + ranges(selected).join(", ") : "").filter(Boolean);
		}

		function renderHours() {
			const list = $("tj-times");
			list.replaceChildren();
			rangeError.hidden = true;
			const selected = hours.flat().filter(Boolean).length;
			$("tj-slotCount").textContent = selected ? selected + " hour" + (selected === 1 ? "" : "s") + " selected" : "";
			hours.forEach((row, i) => {
				if (!row.some(Boolean)) return;
				const item = document.createElement("li"), remove = document.createElement("button");
				item.append(days[i] + ": " + ranges(row).join(", "));
				remove.type = "button";
				remove.className = "chip";
				remove.textContent = "Clear";
				remove.setAttribute("aria-label", "Clear " + days[i] + " availability");
				remove.onclick = () => {
					row.fill(false);
					renderHours();
					day.focus();
				};
				item.append(remove);
				list.append(item);
			});
		}

		$("tj-addHours").addEventListener("click", () => {
			if (+from.value >= +to.value) {
				rangeError.textContent = "Choose an end time after the start time.";
				rangeError.hidden = false;
				to.focus();
				return;
			}
			hours[+day.value].fill(true, +from.value, +to.value);
			renderHours();
		});

		/* submit */
		const form = $("tj-apply");
		form.addEventListener("submit", async e => {
			e.preventDefault();
			const x = {
				name: $("tj-name").value.trim(), email: $("tj-email").value.trim(), phone: $("tj-phone").value.trim(), location: $("tj-location").value.trim(),
				subjects: [...picked($("tj-subjChips")), $("tj-subjOther").value.trim()].filter(Boolean).join(", "), grades: picked($("tj-gradeChips")).join(", "),
				credentials: $("tj-credentials").value.trim(), experience: $("tj-experience").value, learning_differences: picked($("tj-ldChips")).join(", "),
				availability: availability().map(day => day + " ET").join("\n"), rate: $("tj-rate").value.trim(), link: $("tj-link").value.trim(), why: $("tj-why").value.trim(), ai: $("tj-ai").value.trim(),
			};
			let err = null;
			if (!x.name) err = "Please add your name."; else if (!/^\S+@\S+\.\S+$/.test(x.email)) err = "Please add a valid email.";
			else if (!x.subjects) err = "Please choose at least one subject."; else if (!x.availability) err = "Add at least one time you can tutor.";
			$("tj-formErr").hidden = !err;
			$("tj-formErr").textContent = err || "";
			for (const field of form.querySelectorAll("[aria-invalid]")) {
				field.removeAttribute("aria-invalid");
				field.removeAttribute("aria-describedby");
			}
			if (err) {
				const target = !x.name ? $("tj-name") : !/^\S+@\S+\.\S+$/.test(x.email) ? $("tj-email") : !x.subjects ? $("tj-subjChips").querySelector("button") : day;
				(target.closest(".availability-fields,.chips") || target).after($("tj-formErr"));
				target.setAttribute("aria-invalid", "true");
				target.setAttribute("aria-describedby", "tj-formErr");
				target.focus();
				return;
			}
			const btn = $("tj-submitBtn");
			btn.disabled = true;
			btn.textContent = "Submitting…";
			let ok = false;
			if (onLiveSite()) {
				try {
					const r = await fetch(FORMS_API, {method: "POST", headers: {"Content-Type": "application/x-www-form-urlencoded"}, body: new URLSearchParams({"form-name": "tutor-application", ...x}).toString()});
					ok = r.ok;
				} catch (_) {
				}
			}
			btn.disabled = false;
			btn.textContent = "Submit application";
			form.hidden = true;
			document.querySelector(".hiring").hidden = true;
			$("tj-doneCard").hidden = false;
			$("tj-doneCard").focus();
			$("tj-copyFallback").hidden = ok;
			$("tj-retry").hidden = ok;
			$("tj-doneMsg").textContent = ok ? "Application received" : "Your application could not be sent";
			if (!ok) {
				$("tj-doneMsg").textContent = "Your application could not be sent";
				$("tj-copyText").value = Object.entries(x).filter(([k, v]) => v).map(([k, v]) => k + ": " + v).join("\n");
			}
			$("tj-doneCard").scrollIntoView({behavior: "smooth"});
		});
		$("tj-retry").addEventListener("click", () => {
			$("tj-doneCard").hidden = true;
			form.hidden = false;
			document.querySelector(".hiring").hidden = false;
			$("tj-submitBtn").focus();
		});
		$("tj-copyBtn").addEventListener("click", async () => {
			try {
				await navigator.clipboard.writeText($("tj-copyText").value);
				$("tj-copyBtn").textContent = "Copied ✓";
			} catch (_) {
				$("tj-copyText").select();
			}
		});
	})();

})();
