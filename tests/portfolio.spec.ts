import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const featured = [
	"spill",
	"evaluation",
	"validation",
	"transfer",
	"automation",
	"vision",
];
const additional = [
	"digest",
	"help",
	"wifi",
	"hri",
	"productivity",
	"documentation",
];

async function checkAccessibility(page: Page) {
	const { violations } = await new AxeBuilder({ page }).analyze();
	expect(violations).toEqual([]);
}

async function checkWidth(page: Page) {
	expect(
		await page.evaluate(() => {
			const root = document.documentElement;
			return root.scrollWidth - root.clientWidth;
		}),
	).toBeLessThanOrEqual(0);
}

test("navigate sections and inspect expanded work", async ({ page }) => {
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	page.on("console", (message) => {
		if (message.type() === "error") errors.push(message.text());
	});
	await page.goto("/");
	await expect(page.locator("h1")).toHaveText("Cade Shiveley");
	await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
		"href",
		"https://cadeshive.github.io/",
	);
	await page.keyboard.press("Tab");
	await expect(page.locator(".skip")).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/#work$/);
	for (const section of ["experience", "skills", "about", "contact", "work"]) {
		await page.locator(`nav a[href="#${section}"]`).click();
		await expect(page.locator(`#${section}`)).toBeInViewport();
	}
	for (const link of await page.locator('#experience a[href^="#"]').all()) {
		await link.click();
		const hash = await link.getAttribute("href");
		await expect(page.locator(`${hash} > summary`)).toBeFocused();
	}
	const ids = (selector: string) =>
		page.locator(selector).evaluateAll((items) => items.map((item) => item.id));
	expect(await ids("#work details.project")).toEqual(featured);
	expect(await ids("#more details.extra")).toEqual(additional);
	for (const panel of await page.locator("#work details").all()) {
		if (!(await panel.evaluate((el) => el.hasAttribute("open")))) {
			await panel.locator(":scope > summary").press("Enter");
		}
		await expect(panel).toHaveJSProperty("open", true);
	}
	for (const panel of await page.locator("#work details.project").all()) {
		await expect(panel.locator("figure svg")).toBeVisible();
		await expect(panel.locator("figure svg > *").first()).toBeAttached();
	}
	for (const copy of await page.locator("#more .extra p").all())
		await expect(copy).toHaveText(/\S/);
	await checkAccessibility(page);
	await checkWidth(page);
	for (const width of [320, 768]) {
		await page.setViewportSize({ width, height: 850 });
		await checkWidth(page);
	}
	expect(errors).toEqual([]);
});

test("skill groups link to evidence and reopen the same fragment", async ({
	page,
}) => {
	await page.goto("/");
	const groups = page.locator("#skills dl > div");
	await expect(groups).toHaveCount(7);
	for (const group of await groups.all()) {
		await expect(group.locator("dt")).toBeVisible();
		const links = group.locator("dd a");
		await expect(links.first()).toBeVisible();
		for (const link of await links.all()) {
			const hash = await link.getAttribute("href");
			const panel = page.locator(`#work details:is(.project, .extra)${hash}`);
			await link.click();
			await expect(panel.locator(":scope > summary")).toBeFocused();
			await expect(panel).toHaveJSProperty("open", true);
		}
	}
	const link = groups.first().locator("dd a").first();
	const hash = await link.getAttribute("href");
	await link.click();
	const summary = page.locator(`${hash} > summary`);
	// Wait for hashchange to reveal the panel before trying to close it.
	// Locator.press would focus it early and race the pending navigation.
	await expect(summary).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(page.locator(`${hash}`)).toHaveJSProperty("open", false);
	await link.press("Enter");
	await expect(summary).toBeFocused();
	await expect(page.locator(`${hash}`)).toHaveJSProperty("open", true);
});

test("legacy nested project fragments reveal both disclosures on reload", async ({
	page,
}) => {
	for (const id of ["help", "digest"]) {
		await page.goto(`/#${id}`);
		await page.reload();
		await expect(page.locator("#more")).toHaveJSProperty("open", true);
		await expect(page.locator(`#${id}`)).toHaveJSProperty("open", true);
		await expect(page.locator(`#${id} > summary`)).toBeFocused();
	}
});

test("each network node opens and focuses its project", async ({
	page,
	hasTouch,
}) => {
	await page.goto("/");
	await page.locator("#motion").click();
	const nodes = page.locator(".brain a.node");
	await expect(nodes).toHaveCount(14);
	const targets = await nodes.evaluateAll((links) =>
		links.map((link) => link.getAttribute("href")),
	);
	expect(new Set(targets)).toEqual(new Set(featured.map((id) => `#${id}`)));
	for (const node of await nodes.all()) {
		const hash = await node.getAttribute("href");
		const panel = page.locator(`details${hash}`);
		const summary = panel.locator("summary");
		if (await panel.evaluate((el) => el.hasAttribute("open"))) {
			await summary.click();
		}
		if (hasTouch) await node.tap();
		else await node.click();
		await expect(summary).toBeFocused();
		await expect(panel.locator("h3")).toBeVisible();
	}
});

test("drag rotates without activating a link; pause and resume", async ({
	page,
}) => {
	await page.goto("/");
	const motion = page.locator("#motion");
	const node = page.locator(".brain a.node").first();
	await expect(node).toBeVisible();
	const position = () => node.evaluate((el) => el.style.transform);
	await expect.poll(position).not.toEqual("");
	const initial = await position();
	await expect.poll(position).not.toEqual(initial);
	await motion.click();
	await expect(motion).toHaveText("Play animation");
	const paused = await position();
	await page.waitForTimeout(180);
	expect(await position()).toEqual(paused);
	await node.scrollIntoViewIfNeeded();
	const start = await node.boundingBox();
	if (!start) throw new Error("Missing skill node");
	const x = start.x + start.width / 2;
	const y = start.y + start.height / 2;
	await page.mouse.move(x, y);
	await page.mouse.down();
	await page.mouse.move(x + 80, y, { steps: 8 });
	await page.mouse.up();
	await expect.poll(() => node.boundingBox()).not.toEqual(start);
	await expect(page).toHaveURL("/");
	await motion.click();
	await expect(motion).toHaveText("Pause motion");
	const resumed = await position();
	await expect.poll(position).not.toEqual(resumed);
});

test("reduced motion keeps keyboard navigation", async ({ page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/");
	const node = page.locator('.brain a[href="#evaluation"]').first();
	await expect(node).toBeVisible();
	await expect(page.locator("#motion")).toBeHidden();
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await expect(page.locator("#motion")).toBeVisible();
	await page.emulateMedia({ reducedMotion: "reduce" });
	await expect(page.locator("#motion")).toBeHidden();
	await node.press("Enter");
	await expect(page.locator("#evaluation > summary")).toBeFocused();
	await expect(page.locator("#evaluation h3")).toBeVisible();
});

test.describe("static fallback", () => {
	test.use({ javaScriptEnabled: false });
	test("projects and résumé work without scripts", async ({ page }) => {
		await page.goto("/");
		await page.locator('nav a[href="#work"]').click();
		await page.locator("#validation > summary").press("Enter");
		await expect(page.locator("#validation h3")).toBeVisible();
		await page.locator("#more > summary").press("Enter");
		await page.locator("#help > summary").press("Enter");
		await expect(page.locator("#help p").first()).toBeVisible();
		await expect(page.locator("#motion")).toBeHidden();
		await expect(page.locator("a.download")).toHaveAttribute(
			"href",
			"/Cade-Shiveley-Resume.pdf",
		);
		const pdf = await page.request.get("/Cade-Shiveley-Resume.pdf");
		expect(pdf.status()).toBe(200);
		expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
	});
});

test("missing route returns a useful 404", async ({ page }) => {
	const response = await page.goto("/missing-page/");
	expect(response?.status()).toBe(404);
	await expect(page.locator("h1")).toHaveText("Page not found");
	await checkAccessibility(page);
	await page.getByRole("link", { name: /back to the portfolio/i }).click();
	await expect(page).toHaveURL("/");
});

test("Project labels and résumé links", async ({ page, hasTouch }) => {
	await page.goto("/");
	await page.locator("#motion").click();
	const node = page.locator('.node[href="#evaluation"]').first();
	if (!hasTouch) {
		await node.hover();
		await expect(node.locator("span")).toBeVisible();
	}
	await page.keyboard.press("Tab");
	await node.focus();
	await expect(node.locator("span")).toHaveText("AI coding agent evaluation");
	await expect(node.locator("span")).toBeVisible();
	await expect(page.locator("#spill input")).toHaveCount(0);
	const view = page.locator("#about a");
	await expect(view).toHaveAttribute("target", "_blank");
	await expect(view).toHaveAttribute("href", "/Cade-Shiveley-Resume.pdf");
	await expect(page.locator("a.download")).toHaveAttribute(
		"download",
		"Cade-Shiveley-Resume.pdf",
	);
});

test("idle project nodes travel in subpixel steps without jumps", async ({
	page,
}) => {
	await page.goto("/");
	await page.locator(".node").first().waitFor();
	const result = await page.evaluate(async () => {
		const nodes = Array.from(document.querySelectorAll(".node"));
		const positions = () => nodes.map((n) => n.getBoundingClientRect());
		let previous = positions(),
			max = 0,
			fractional = false;
		for (let frame = 0; frame < 50; frame++) {
			await new Promise(requestAnimationFrame);
			const next = positions();
			next.forEach((r, i) => {
				const step = Math.hypot(r.x - previous[i].x, r.y - previous[i].y);
				max = Math.max(max, step);
				if (step > 0 && step < 0.9) fractional = true;
			});
			previous = next;
		}
		return { max, fractional };
	});
	expect(result.fractional).toBe(true);
	expect(result.max).toBeLessThan(2.4);
});
