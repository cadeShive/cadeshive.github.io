import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("expanded portfolio stays readable and keyboard accessible", async ({
	page,
	isMobile,
	viewport,
}) => {
	await page.goto("/");
	await page.locator("#motion").click();
	await page.locator("#work details").evaluateAll((panels) => {
		for (const panel of panels) panel.setAttribute("open", "");
	});
	const sizes = [viewport ?? page.viewportSize()];
	if (isMobile && viewport && viewport.width < 500) {
		for (const width of [320, 375, 430, 820])
			sizes.push({ width, height: 844 });
		sizes.push({ width: 844, height: 390 });
	}
	const longest = await page
		.locator(".node")
		.evaluateAll((nodes) =>
			nodes.reduce(
				(best, n, i) =>
					(n.textContent ?? "").length > (nodes[best].textContent ?? "").length
						? i
						: best,
				0,
			),
		);
	for (const size of sizes) {
		if (!size) throw Error("Missing viewport");
		await page.setViewportSize(size);
		await page.keyboard.press("Tab");
		const node = page.locator(".node").nth(longest);
		await node.focus();
		await expect(node.locator("span")).toBeVisible();
		const issues = await page.evaluate(() => {
			const root = document.documentElement;
			const errors: string[] = [];
			if (root.scrollWidth > root.clientWidth) errors.push("Page overflow");
			for (const el of document.querySelectorAll(
				"nav a, .controls button, .node:focus span, summary, footer a, .download",
			)) {
				const rect = el.getBoundingClientRect();
				if (rect.left < -1 || rect.right > root.clientWidth + 1)
					errors.push(`Out of bounds: ${el.textContent}`);
				if (innerWidth <= 850 && !el.matches("span") && rect.height < 44)
					errors.push(`Short target: ${el.textContent}`);
			}
			return errors;
		});
		expect(issues, JSON.stringify(size)).toEqual([]);
	}
	if (viewport) await page.setViewportSize(viewport);
	await expect(page.locator("nav a")).toHaveCount(5);
	await page.locator('nav a[href="#contact"]').click();
	await expect(page.locator("#contact")).toBeInViewport();
	await expect(page.locator('#contact a[href^="mailto:"]')).toBeVisible();
	const { violations } = await new AxeBuilder({ page }).analyze();
	expect(
		violations.map(({ id, nodes }) => [id, nodes.map((n) => n.target)]),
	).toEqual([]);
});
