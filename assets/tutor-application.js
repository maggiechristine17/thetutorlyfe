/* Keep read-only copies usable without allowing a click or Enter to submit. */
if (!window.tutorApplicationURL) {
	blockForm("tj-apply");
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
}

if (!onLiveSite()) blockForm("callForm");

function blockForm(id) {
	const form = document.getElementById(id);
	form.querySelector("button[type=submit]").disabled = true;
	form.addEventListener("submit", event => {
		event.preventDefault();
		event.stopImmediatePropagation();
	}, {capture: true});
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
			if (invalidField === day) clearWarning();
			renderHours();
		});

		/* submit */
		const form = $("tj-apply");
		const warning = $("tj-formErr"), subjects = $("tj-subjChips");
		const validEmail = email => /^\S+@\S+\.\S+$/.test(email);
		const subjectList = () => [...picked(subjects), $("tj-subjOther").value.trim()].filter(Boolean).join(", ");
		let invalidField;

		function clearWarning() {
			if (!invalidField) return;
			invalidField.removeAttribute("aria-invalid");
			invalidField.removeAttribute("aria-describedby");
			invalidField = null;
			warning.hidden = true;
			warning.textContent = "";
		}

		function warn(field, message) {
			invalidField = field;
			const target = field === subjects ? field.querySelector("button") : field;
			if (field === subjects) subjects.before(warning);
			else (field.closest(".availability-fields") || field).after(warning);
			field.setAttribute("aria-invalid", "true");
			field.setAttribute("aria-describedby", warning.id);
			warning.textContent = message;
			warning.hidden = false;
			target.focus();
		}

		$("tj-name").oninput = () => {
			if (invalidField === $("tj-name") && invalidField.value.trim()) clearWarning();
		};
		$("tj-email").oninput = () => {
			if (invalidField === $("tj-email") && validEmail(invalidField.value.trim())) clearWarning();
		};
		function checkSubjects() {
			if (invalidField === subjects && subjectList()) clearWarning();
		}
		subjects.addEventListener("click", checkSubjects);
		$("tj-subjOther").addEventListener("input", checkSubjects);
		for (const field of [from, to]) field.addEventListener("change", () => {
			if (+from.value < +to.value) rangeError.hidden = true;
		});

		form.addEventListener("submit", async e => {
			e.preventDefault();
			const x = {
				name: $("tj-name").value.trim(), email: $("tj-email").value.trim(), phone: $("tj-phone").value.trim(), location: $("tj-location").value.trim(),
				subjects: subjectList(), grades: picked($("tj-gradeChips")).join(", "),
				credentials: $("tj-credentials").value.trim(), experience: $("tj-experience").value, learning_differences: picked($("tj-ldChips")).join(", "),
				availability: availability().map(day => day + " ET").join("\n"), rate: $("tj-rate").value.trim(), link: $("tj-link").value.trim(), why: $("tj-why").value.trim(), ai: $("tj-ai").value.trim(),
			};
			clearWarning();
			if (!x.name) return warn($("tj-name"), "Please add your name.");
			if (!validEmail(x.email)) return warn($("tj-email"), "Please add a valid email.");
			if (!x.subjects) return warn(subjects, "Please choose at least one subject.");
			if (!x.availability) return warn(day, "Add at least one time you can tutor.");
			const btn = $("tj-submitBtn");
			btn.disabled = true;
			btn.textContent = "Submitting…";
			let ok = false;
			if (window.tutorApplicationURL) {
				try {
					const r = await fetch(window.tutorApplicationURL, {
						method: "POST",
						...(!onLiveSite() && {mode: "same-origin", redirect: "error"}),
						headers: {"Content-Type": "application/x-www-form-urlencoded"},
						body: new URLSearchParams({"form-name": "tutor-application", ...x}).toString(),
					});
					// A login page or generic host response is not a captured application.
					ok = r.ok && (onLiveSite() || (await r.json())?.ok === true);
				} catch (_) {
				}
			}
			btn.disabled = false;
			btn.textContent = "Submit application";
			form.hidden = true;
			document.querySelector(".hiring").hidden = true;
			$("tj-doneCard").hidden = false;
			$("tj-doneCard").focus();
			$("tj-copyFallback").hidden = ok || !onLiveSite();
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
