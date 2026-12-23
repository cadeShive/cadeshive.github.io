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
			"Students often rewrite the same experience for every job application. I built Spill so they can enter it once. The AI highlights relevant work for each job while keeping the original résumé layout. Students can also track applications and compare offers by pay, benefits and living costs.",
		],
		stack: "Next.js · TypeScript · Docker",
	},
	{
		id: "evaluation",
		title: "AI coding agent evaluation",
		context: "Software development",
		skills: ["AI agents", "Blind review"],
		diagram: ["One task", "Two answers", "Blind review"],
		question: "Which AI assistant solved the problem better?",
		story: [
			"I gave two AI coding assistants the same task and built a tool to test both answers against the same requirements. I also had the code reviewed without revealing which assistant wrote it. That helped me decide which parts of each answer to keep.",
		],
		stack: "Automated tests · Blind review",
	},
	{
		id: "validation",
		title: "Broadcast schedule validation",
		context: "Broadcast engineering",
		skills: ["Python", "Regression tests"],
		diagram: ["Sample schedule", "Compare start times", "5 min shift"],
		question: "Did the schedule change, or just the file?",
		story: [
			"Two files can look different even when the same shows air at the same times. I built a tool that ignores those harmless differences and flags changes like a show starting late. Engineers can review the changes instead of comparing entire files by hand.",
		],
		stack: "Python · XML",
	},
	{
		id: "transfer",
		title: "Tracking file transfers",
		context: "Local prototype",
		skills: ["Status view", "Prototyping", "User interface"],
		diagram: ["Queued", "In progress", "Complete"],
		question: "Has the file arrived yet?",
		story: [
			"I built and tested a local prototype that shows whether a file is waiting, moving or already delivered. It gives operators a way to check progress at a glance.",
		],
		stack: "Interface design · Software testing",
	},
	{
		id: "automation",
		title: "Infrastructure automation",
		context: "DevOps",
		skills: ["Automation", "Testing"],
		diagram: ["Check eligibility", "Run or skip", "Verify result"],
		question: "When should automation skip a machine?",
		story: [
			"Not every device needs the same update. I added a check that decides whether to run a task or skip it, then tested both cases to make sure the right devices were left alone.",
		],
		stack: "Workflow automation · Testing",
	},
	{
		id: "vision",
		title: "3D reconstruction",
		context: "Colorado School of Mines",
		skills: ["OpenCV", "3D reconstruction"],
		diagram: ["Calibrate cameras", "Match two views", "Reconstruct in 3D"],
		question: "How can two photos reveal depth?",
		story: [
			"I matched the same points in photos taken from two angles. By measuring how far those points appeared to shift, I could estimate their depth and recreate the scene in 3D.",
		],
		stack: "OpenCV · Camera geometry",
	},
] as const satisfies readonly Featured[];

export const additional = [
	{
		id: "digest",
		title: "Quarterly digest",
		text: "I built a Python app that summarizes work activity each quarter. If the laptop is asleep at the scheduled time, the app catches up when it wakes.",
	},
	{
		id: "help",
		title: "AI help desk assistant · Ulteig",
		text: "I led project meetings, coordinated with vendors and built a Copilot Studio assistant that turns support requests into tickets.",
	},
	{
		id: "wifi",
		title: "WiFi troubleshooting · Capstone prototype",
		text: "I helped decide which WiFi problems an AI assistant could guide someone through at home.",
	},
	{
		id: "hri",
		title: "Human–robot interaction research",
		text: "I studied how people interpret robot behavior.",
	},
	{
		id: "productivity",
		title: "Preparing code for review",
		text: "I wrote scripts that check the project setup and gather code changes so reviewers can see what changed.",
	},
	{
		id: "documentation",
		title: "Guides for operators and developers",
		text: "I wrote step-by-step guides for operators and used OpenSpec to spell out how developers could check that a change worked.",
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
			["JavaScript", null],
			["OpenSpec development", "documentation"],
		],
	],
	[
		"AI & intelligent systems",
		[
			["Agentic coding", "evaluation"],
			["AI agent evaluation", "evaluation"],
			["LLM integration", "spill"],
			["Copilot Studio", "help"],
		],
	],
	[
		"DevOps",
		[
			["CI/CD", null],
			["Docker", "spill"],
			["Git & GitHub", "productivity"],
			["Infrastructure automation", "automation"],
		],
	],
	[
		"Data & interfaces",
		[
			["SQL", null],
			["PostgreSQL", null],
			["Interface prototyping", "transfer"],
		],
	],
	[
		"Robotics & vision",
		[
			["OpenCV", "vision"],
			["Human–robot interaction", "hri"],
		],
	],
	[
		"Testing",
		[
			["Regression testing", "validation"],
			["Code review", "productivity"],
		],
	],
	[
		"Leadership & collaboration",
		[
			["Leadership", "help"],
			["Project management", "help"],
			["Technical writing", "documentation"],
			["Public speaking", null],
			["Stakeholder engagement", null],
			["Cross-functional collaboration", null],
			["Communication", null],
			["Problem solving", null],
		],
	],
] as const satisfies readonly (readonly [
	string,
	readonly (readonly [string, ProjectId | null])[],
])[];
