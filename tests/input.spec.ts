import { expect, test } from "@playwright/test";

test("input-specific instructions, gesture locking, and mouse recovery", async ({
	page,
	hasTouch,
}) => {
	await page.goto("/");
	const map = page.locator(".brain"),
		hint = page.locator("#gesture-hint"),
		button = page.locator("#motion");
	if (hasTouch) await button.tap();
	else await button.click();
	await expect(button).toHaveText("Play animation");
	await map.evaluate((el) => el.scrollIntoView({ block: "center" }));
	const node = map.locator(".node").first();
	const pose = () => node.evaluate((n) => n.style.transform);
	if (hasTouch) {
		// WebKit has native taps but no Playwright swipe API. Replay the pointer
		// sequence without OS capture; Chromium also exercises native touch in gestures.spec.
		const swipe = async (points: number[][]) =>
			map.evaluate((el, positions) => {
				const r = el.getBoundingClientRect();
				Object.defineProperty(el, "setPointerCapture", {
					value: () => {},
					configurable: true,
				});
				try {
					for (const [i, [x, y]] of positions.entries()) {
						el.dispatchEvent(
							new PointerEvent(
								i === 0
									? "pointerdown"
									: i === positions.length - 1
										? "pointerup"
										: "pointermove",
								{
									pointerId: 76,
									pointerType: "touch",
									isPrimary: true,
									clientX: r.left + 40 + x,
									clientY: r.top + 60 + y,
									bubbles: true,
								},
							),
						);
					}
				} finally {
					Reflect.deleteProperty(el, "setPointerCapture");
				}
			}, points);
		const start = await pose();
		await swipe([
			[0, 0],
			[2, 18],
			[85, 27],
			[87, 29],
		]);
		await expect(hint).toContainText("Swipe");
		expect(await pose()).toBe(start);
		await swipe([
			[0, 0],
			[20, 2],
			[98, 5],
			[99, 6],
		]);
		await expect.poll(pose).not.toBe(start);
		await expect(page).toHaveURL("/");
		await node.tap();
		await expect(page.locator("#spill > summary")).toBeFocused();
		await map.evaluate((el) => el.scrollIntoView({ block: "center" }));
	}
	await node.hover();
	await expect(hint).toHaveText("Drag anywhere to rotate");
	await expect(node.locator("span")).toBeVisible();
	await button.click();
	await expect(button).toHaveText("Pause motion");
});
