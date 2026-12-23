import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4322";

export default defineConfig({
	testDir: "./tests",
	use: {
		baseURL,
		browserName: "chromium",
	},
	webServer: {
		command: "npm run preview -- --host 127.0.0.1 --port 4322",
		url: baseURL,
		reuseExistingServer:
			process.env.PORTFOLIO_REUSE_PREVIEW === "1" && !process.env.CI,
	},
	projects: [
		{
			name: "desktop",
			use: {
				channel: process.env.PORTFOLIO_CHROME === "1" ? "chrome" : undefined,
				viewport: { width: 1440, height: 900 },
			},
		},
		{
			name: "mobile",
			use: {
				channel: process.env.PORTFOLIO_CHROME === "1" ? "chrome" : undefined,
				viewport: { width: 390, height: 844 },
				isMobile: true,
				hasTouch: true,
			},
		},
		...(["chromium", "webkit"] as const).flatMap((browserName) =>
			[
				{ name: "tablet", width: 768, height: 1024, touch: true, mobile: true },
				{
					name: "hybrid",
					width: 1366,
					height: 900,
					touch: true,
					mobile: false,
				},
				...(browserName === "webkit"
					? [
							{
								name: "phone",
								width: 390,
								height: 844,
								touch: true,
								mobile: true,
							},
							{
								name: "desktop",
								width: 1440,
								height: 900,
								touch: false,
								mobile: false,
							},
						]
					: []),
			].map(({ name, width, height, touch, mobile }) => ({
				name: `${browserName}-${name}`,
				testMatch: /(responsive|input)\.spec\.ts/,
				use: {
					browserName,
					channel:
						browserName === "chromium" && process.env.PORTFOLIO_CHROME === "1"
							? "chrome"
							: undefined,
					viewport: { width, height },
					isMobile: mobile,
					hasTouch: touch,
				},
			})),
		),
	],
});
