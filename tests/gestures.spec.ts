import { expect, test } from "@playwright/test";

test("touch rotates horizontally without stealing vertical scroll", async ({
	page,
	hasTouch,
}) => {
	test.skip(!hasTouch);
	await page.goto("/");
	// Isolate movement caused by the gesture from automatic rotation.
	await page.locator("#motion").click();
	await expect(page.locator("#motion")).toHaveText("Play animation");
	const map = page.locator(".brain");
	await map.scrollIntoViewIfNeeded();
	const box = await map.boundingBox();
	if (!box) throw Error("No graph");
	const session = await page.context().newCDPSession(page);
	const swipe = async (dx: number, dy: number) => {
		for (let i = 0; i <= 10; i++) {
			await session.send("Input.dispatchTouchEvent", {
				type: i === 0 ? "touchStart" : "touchMove",
				touchPoints: [
					{
						x: box.x + box.width / 2 + (dx * i) / 10,
						y: box.y + box.height / 2 + (dy * i) / 10,
					},
				],
			});
			await page.waitForTimeout(18);
		}
		await session.send("Input.dispatchTouchEvent", {
			type: "touchEnd",
			touchPoints: [],
		});
	};
	const positions = () =>
		page
			.locator(".node")
			.evaluateAll((links) => links.map((n) => n.getAttribute("style")));
	const start = await positions();
	const y = await page.evaluate(() => scrollY);
	await swipe(100, 0);
	await expect.poll(positions).not.toEqual(start);
	expect(await page.evaluate(() => scrollY)).toBe(y);
	await expect(page).toHaveURL("/");
	await swipe(0, -106);
	await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y);
});

test("hero size is independent of project content", async ({ page }) => {
	await page.goto("/");
	const graph = page.locator(".brain");
	await expect(graph).toBeVisible();
	const start = await graph.boundingBox();
	await page.locator("details").evaluateAll((panels) => {
		for (const panel of panels) panel.setAttribute("open", "");
	});
	expect(await graph.boundingBox()).toEqual(start);
	await expect(page.locator("#work details.project figure svg")).toHaveCount(6);
	await expect(page.locator("#trace")).toHaveCount(0);
});
