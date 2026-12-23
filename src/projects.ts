interface Featured {
	id: string;
	title: string;
	context: string;
	skills: readonly string[];
	diagram: readonly [string, string, string];
	question: string;
	story: readonly string[];
	stack: string;
}
export const projects = [
	{
		id: "spill",
		title: "Spill — AI-powered career platform",
		context: "Independent product",
		question: "How do you tailor a résumé without changing the facts?",
		skills: ["Spill", "TypeScript", "AI integration"],
		diagram: [
			"Experience record",
			"Match job criteria",
			"Tailored application",
		],
		story: [
			"I built Spill to match job requirements to experience a student has already recorded. It tailors résumés and cover letters while preserving the original résumé layout. Students can track applications and compare offers by pay, benefits and living costs.",
		],
		stack: "Next.js · TypeScript · Docker",
	},
	{
		id: "evaluation",
		title: "AI coding agent evaluation",
		context: "Developer tooling",
		skills: ["AI agents", "Blind review"],
		diagram: ["One specification", "Two solutions", "Blind review"],
		question: "How do you compare coding agents fairly?",
		story: [
			"I built a test harness that checks competing solutions against the same requirements. Anonymous review alongside build and test results helped me choose which changes to keep from each solution.",
		],
		stack: "Automated tests · Blind review",
	},
	{
		id: "validation",
		title: "Broadcast schedule validation",
		context: "Regression testing",
		skills: ["Python", "Regression tests"],
		diagram: ["Sample schedule", "Compare start times", "5 min shift"],
		question: "Which differences actually matter?",
		story: [
			"I built a Python comparison tool that filters out irrelevant differences. It isolates meaningful changes between schedules so engineers can review them during regression testing.",
		],
		stack: "Python · XML",
	},
	{
		id: "transfer",
		title: "File-transfer status prototype",
		context: "Local prototype",
		skills: ["Status view", "Prototyping", "User interface"],
		diagram: ["Queued", "In progress", "Complete"],
		question: "How can operators follow a transfer?",
		story: [
			"I built a status view to help operators see where a file transfer stands. Built and validated as a local prototype.",
		],
		stack: "Local prototyping",
	},
	{
		id: "automation",
		title: "Infrastructure automation",
		context: "DevOps",
		skills: ["Automation", "Testing"],
		diagram: ["Check eligibility", "Run or skip", "Verify result"],
		question: "When should automation skip a machine?",
		story: [
			"I added checks to determine whether a task applies before running it. The automation skips ineligible devices, and tests cover both paths.",
		],
		stack: "Workflow automation · Testing",
	},
	{
		id: "vision",
		title: "3D reconstruction",
		context: "Colorado School of Mines",
		skills: ["OpenCV", "3D reconstruction"],
		diagram: ["Calibrate cameras", "Match two views", "Reconstruct in 3D"],
		question: "How do two flat images describe a three-dimensional scene?",
		story: [
			"I calibrated cameras with OpenCV and matched points across two images to reconstruct a scene in 3D.",
		],
		stack: "OpenCV · Camera geometry",
	},
] as const satisfies readonly Featured[];

export const additional = [
	{
		id: "digest",
		title: "Quarterly digest",
		text: "I built a Python digest that catches up quietly after a missed run.",
	},
	{
		id: "help",
		title: "AI help desk assistant · Ulteig",
		text: "I built a Copilot Studio assistant that turns support requests into tickets.",
	},
	{
		id: "wifi",
		title: "WiFi troubleshooting · Capstone prototype",
		text: "I helped assess and scope an AI assistant for WiFi troubleshooting.",
	},
	{
		id: "hri",
		title: "Human–robot interaction research",
		text: "I studied how people interpret robot behavior.",
	},
	{
		id: "productivity",
		title: "Developer productivity automation",
		text: "I automated setup checks and collected Git changes for review.",
	},
	{
		id: "documentation",
		title: "Technical documentation & workflows",
		text: "I wrote operator guides and acceptance criteria for proposed changes.",
	},
] as const satisfies readonly { id: string; title: string; text: string }[];

type ProjectId =
	(typeof projects)[number]["id"] | (typeof additional)[number]["id"];
export const skills = [
	[
		"Development",
		[
			["TypeScript & Next.js", "spill"],
			["Python", "digest"],
		],
	],
	[
		"AI",
		[
			["Agent evaluation", "evaluation"],
			["AI integration", "spill"],
		],
	],
	[
		"DevOps",
		[
			["Automation", "automation"],
			["Docker", "spill"],
		],
	],
	["Interfaces", [["Prototyping", "transfer"]]],
	[
		"Robotics & vision",
		[
			["OpenCV", "vision"],
			["Human–robot interaction", "hri"],
		],
	],
	["Testing", [["Regression testing", "validation"]]],
	[
		"Collaboration",
		[
			["Technical writing", "documentation"],
			["Code review", "productivity"],
		],
	],
] as const satisfies readonly (readonly [
	string,
	readonly (readonly [string, ProjectId])[],
])[];
