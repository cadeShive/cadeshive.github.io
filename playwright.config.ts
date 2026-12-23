import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4322";

export default defineConfig({
	testDir: "./tests",
	use: {
		baseURL,
		browserName: "chromium",
		channel: process.env.PORTFOLIO_CHROME === "1" ? "chrome" : undefined,
	},
	webServer: {
		command: "npm run preview -- --host 127.0.0.1 --port 4322",
		url: baseURL,
		reuseExistingServer:
			process.env.PORTFOLIO_REUSE_PREVIEW === "1" && !process.env.CI,
	},
	projects: [
		{ name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
		{
			name: "mobile",
			use: {
				viewport: { width: 390, height: 844 },
				isMobile: true,
				hasTouch: true,
			},
		},
	],
});
