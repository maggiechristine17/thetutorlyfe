// Read-only pre-publication check. Keep this separate from preview CI, where payments stay off.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const offers = new Map([["/office-hours", ["weekly", 100]], ["/office-hours/one-time", ["once", 110]]]);

export function checkEnrollment(path, html) {
	if (path === "/policies") {
		assert.match(html, /<h2>Renewals and cancellations<\/h2>/, "Missing renewal terms");
		assert.match(html, /<h2>Privacy<\/h2>/, "Missing privacy information");
		return;
	}
	assert.doesNotMatch(html, /\$50\b|promo(?:tion)? code|discount code|each extra subject/i, "Retired price or private offer");
	if (path === "/office-hours/options") {
		for (const [link, [, amount]] of offers) {
			assert.ok(html.includes('href="' + link + '"') && html.includes("$" + amount + " a week per subject"), "Missing payment option " + link);
		}
		return;
	}
	const [plan, price] = offers.get(path);
	const config = html.match(/<script type="application\/json" id="cfg">(.*?)<\/script>/s);
	assert.ok(config && html.includes('id="go"') && html.includes('id="subs"'), "Enrollment form missing");
	const c = JSON.parse(config[1]);
	assert.deepEqual([c.plan, c.subjectPrice, c.preview, c.sandbox, c.ready], [plan, price, false, false, true]);
	assert.ok(!("extra" in c) && html.includes("$" + price + " a week per subject"), "Unexpected pricing structure");
	assert.deepEqual(c.subjects.map(s => s.name), ["Algebra 1", "Algebra 2", "Geometry", "SAT Math"]);
	assert.ok(c.subjects.every(s => s.dates[0].length && Array.isArray(s.notices)), "Class review missing");
	assert.equal(c.liveEnrollment, true, "Live enrollment configuration is incomplete");
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
	await Promise.all(["/office-hours/options", ...offers.keys(), "/policies"].map(async path => {
		try {
			const response = await fetch("https://api.thetutorlyfe.com" + path, {redirect: "error", signal: AbortSignal.timeout(15000)});
			assert.equal(response.status, 200);
			assert.ok(response.headers.get("content-type")?.includes("text/html"), "Expected an HTML page");
			checkEnrollment(path, await response.text());
			console.log(path, "ready for manual verification");
		} catch (error) {
			console.error(path, error.message);
			process.exitCode = 1;
		}
	}));
}
