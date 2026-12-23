type Point = { x: number; y: number };
type Particle = Point & {
	z: number;
	size: number;
	fade: number;
	screen: Point;
	light: number;
	zoom: number;
};

type Vertex = [number, number, number];

// Irregular growth sites in 3D. Each has a parent, a local spread and its
// own population. There is no enclosing surface or shared radial boundary.
const sites: [Vertex, number, number, number][] = [
	[[-0.16, 0.04, -0.08], -1, 0.32, 152],
	[[-0.37, -0.12, 0.12], 0, 0.24, 55],
	[[-0.58, -0.18, 0.05], 1, 0.17, 19],
	[[0.08, -0.12, 0.21], 0, 0.26, 50],
	[[0.33, -0.19, 0.03], 3, 0.21, 31],
	[[0.56, -0.14, -0.16], 4, 0.15, 14],
	[[0.23, 0.13, -0.22], 0, 0.24, 43],
	[[0.41, 0.29, 0.01], 6, 0.16, 17],
	[[-0.21, 0.28, 0.24], 0, 0.17, 21],
	[[-0.04, -0.18, -0.35], 0, 0.18, 23],
	[[0.03, 0.07, 0.42], 3, 0.16, 18],
];

function constellation(count: number) {
	let seed = 71397;
	const random = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
	const noise = () => random() + random() + random() - 1.5;
	const points: Particle[] = [];
	const edges: [Particle, Particle, number][] = [];
	function add([x, y, z]: Vertex, size: number, fade = 1) {
		const p = {
			x,
			y,
			z,
			size,
			fade,
			screen: { x: 0, y: 0 },
			light: 0,
			zoom: 1,
		};
		points.push(p);
		return p;
	}
	const distance = (a: Particle, b: Particle) =>
		Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
	const hubs: Particle[] = [];
	sites.forEach(([center, parent, spread, population]) => {
		const hub = add(center, 1.7);

		for (let i = 0; i < population; i++) {
			const jitter = center.map((v) => v + noise() * spread * 1.55) as Vertex;
			add(jitter, 0.48 + random() ** 3 * 2.25, 0.32 + random() * 0.68);
		}
		// Join the preceding cluster with a loose, twisting filament.
		if (parent >= 0) {
			const start = sites[parent][0];
			let last = hubs[parent];
			const steps = Math.ceil(
				Math.hypot(...center.map((v, k) => v - start[k])) * 12,
			);
			for (let i = 1; i < steps; i++) {
				const t = i / steps;
				const next = add(
					center.map(
						(v, k) => start[k] + (v - start[k]) * t + noise() * 0.095,
					) as Vertex,
					1 + random(),
				);
				edges.push([last, next, 0.42]);
				last = next;
			}
			edges.push([last, hub, 0.42]);
		}
		hubs.push(hub);
	});
	// Let sparse branches escape each dense patch, fading toward the tips.
	for (const [i, hub] of hubs.entries()) {
		if ([2, 5, 7, 8, 9].includes(i)) {
			let prev = hub;
			const steps = 5 + Math.floor(random() * 3);
			const vector = [hub.x, hub.y, hub.z].map(
				(v) => v * 0.085 + noise() * 0.032,
			);
			for (let n = 1; n <= steps; n++) {
				const fade = 1 - (0.93 * n) / steps;
				const pos = [prev.x, prev.y, prev.z].map(
					(v, k) => v + vector[k] + noise() * 0.04,
				) as Vertex;
				const tip = add(pos, 0.8 + random(), fade);
				edges.push([prev, tip, 0.5 * fade]);
				prev = tip;
			}
		}
	}
	// Use actual interior vertices for project links. Spread them across the
	// model without adding a ring of evenly spaced hotspots.
	const anchors = hubs.slice(0, count);
	while (anchors.length < count) {
		let best = -1,
			choice = hubs[0];
		for (const p of points) {
			if (p.fade < 0.67 || anchors.includes(p)) continue;
			const gap = Math.min(...anchors.map((a) => distance(p, a)));
			if (gap > best) {
				best = gap;
				choice = p;
			}
		}
		anchors.push(choice);
	}
	const order = [...anchors, ...points.filter((p) => !anchors.includes(p))];
	const connected = new Set<number>();
	for (const [i, p] of order.entries()) {
		// Sparse outer points can fall beyond the usual linking radius.
		// Give project nodes multiple paths so rotation can't hide their only link.
		const minimum = i < count ? 3 : 1;
		const candidates = order
			.map((q, j) => ({ j, d: distance(p, q) }))
			.filter(({ j }) => j !== i);
		const local = candidates.filter(({ d }) => d < 0.27);
		const limit = i < count ? 8 : p.fade < 0.34 ? 1 : 5;
		const near = (local.length < minimum ? candidates : local)
			.sort((a, b) => a.d - b.d)
			.slice(0, local.length < minimum ? minimum : limit);
		for (const { j, d } of near) {
			const pair = Math.min(i, j) * order.length + Math.max(i, j);
			if (connected.has(pair)) continue;
			connected.add(pair);
			const q = order[j];
			const opacity =
				Math.max(0.28, 0.54 - d * 1.35) * Math.min(p.fade, q.fade);
			edges.push([p, q, i < count ? Math.max(0.32, opacity) : opacity]);
		}
	}
	return { points: order, edges };
}

// Relax projected hit boxes, not the underlying model. Edge endpoints follow
// the adjusted centers so the visible links stay attached while rotating.
function separate(anchors: { screen: Point }[], width: number, height: number) {
	for (let pass = 0; pass < 48; pass++) {
		let changed = false;
		for (const [i, { screen: a }] of anchors.entries()) {
			a.x = Math.max(23, Math.min(width - 23, a.x));
			a.y = Math.max(23, Math.min(height - 23, a.y));
			for (let j = 0; j < i; j++) {
				const b = anchors[j].screen;
				const dx = a.x - b.x;
				const dy = a.y - b.y;
				if (Math.max(Math.abs(dx), Math.abs(dy)) >= 44.5) continue;
				const axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
				const gap = a[axis] - b[axis];
				const push = ((Math.sign(gap) || 1) * (46 - Math.abs(gap))) / 2;
				a[axis] += push;
				b[axis] -= push;
				changed = true;
			}
		}
		if (!changed) return;
	}
	// A projected column can be longer than the viewport. Move only the
	// unresolved targets to the closest available neighboring boundary.
	const placed: Point[] = [];
	for (const { screen } of anchors) {
		const fits = (x: number, y: number) =>
			x >= 22 &&
			x <= width - 22 &&
			y >= 22 &&
			y <= height - 22 &&
			placed.every((p) => Math.abs(p.x - x) >= 44 || Math.abs(p.y - y) >= 44);
		if (!fits(screen.x, screen.y)) {
			const xs = [
				screen.x,
				22,
				width - 22,
				...placed.flatMap((p) => [p.x - 45, p.x + 45]),
			];
			const ys = [
				screen.y,
				22,
				height - 22,
				...placed.flatMap((p) => [p.y - 45, p.y + 45]),
			];
			let best = Infinity;
			let nearest = screen;
			for (const x of xs) {
				for (const y of ys) {
					const distance = Math.hypot(x - screen.x, y - screen.y);
					if (distance < best && fits(x, y)) {
						nearest = { x, y };
						best = distance;
					}
				}
			}
			Object.assign(screen, nearest);
		}
		placed.push(screen);
	}
}

function mountNetwork(
	brain: HTMLElement,
	canvas: HTMLCanvasElement,
	motion: HTMLButtonElement,
	ctx: CanvasRenderingContext2D,
) {
	const links = Array.from(brain.querySelectorAll<HTMLAnchorElement>("a.node"));
	const { points, edges } = constellation(links.length);
	const anchors = points.slice(0, links.length);
	const targets = anchors.map(() => ({ screen: { x: 0, y: 0 } }));
	const hint = document.getElementById("gesture-hint");
	const coarse = matchMedia("(pointer: coarse), (hover: none)");
	function setInput(touch: boolean) {
		const input = touch ? "touch" : "mouse";
		if (brain.dataset.input === input) return;
		brain.dataset.input = input;
		if (hint)
			hint.textContent = touch
				? "Swipe ↔ to rotate. Tap a dot for work."
				: "Drag anywhere to rotate";
	}
	function detectInput() {
		setInput(coarse.matches && navigator.maxTouchPoints > 0);
	}
	brain.toggleAttribute("data-touch-capable", navigator.maxTouchPoints > 0);
	detectInput();
	coarse.addEventListener("change", detectInput);
	function usePointer(event: PointerEvent) {
		if (
			(!drag || event.pointerId === drag.id) &&
			event.isPrimary &&
			event.pointerType
		)
			setInput(event.pointerType === "touch");
	}
	brain.addEventListener("pointerdown", usePointer, true);
	brain.addEventListener("pointerenter", usePointer);
	brain.addEventListener("pointermove", usePointer);
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	let reduceMotion = reduced.matches;
	let width = 0,
		height = 0;
	let yaw = -0.14,
		tilt = 0.25,
		spinX = 0,
		spinY = 0;
	let pointer: Point | null = null;
	let drag: (Point & { id: number; moved: boolean; time: number }) | null =
		null;
	let suppressClick = false;
	let finger: number | null = null;
	let touchScrolling = false;
	let gestureId = 0;
	let tapLink: HTMLAnchorElement | null = null;
	function nearestLink(x: number, y: number) {
		let best = 30,
			link: HTMLAnchorElement | null = null;
		for (const [i, { screen }] of anchors.entries()) {
			const distance = Math.hypot(x - screen.x, y - screen.y);
			if (distance < best) {
				best = distance;
				link = links[i];
			}
		}
		return link;
	}
	let paused = false,
		visible = false;
	let frame = 0,
		last = 0,
		time = 0;
	const moving = () => !paused && !reduceMotion;

	let previousYaw = NaN,
		previousTilt = NaN,
		previousScale = 0;
	function draw(elapsed = 0) {
		const scale = Math.min(width, height) / 2;
		const rotating = yaw !== previousYaw || tilt !== previousTilt;
		const layout = rotating || scale !== previousScale;
		const direct = !!drag || Math.abs(spinX) + Math.abs(spinY) > 0.0001;
		const smooth = moving() && elapsed > 0 && scale === previousScale;
		previousYaw = yaw;
		previousTilt = tilt;
		previousScale = scale;
		const cos = Math.cos(yaw),
			sin = Math.sin(yaw);
		const up = Math.sin(tilt),
			flat = Math.cos(tilt);
		const phase = time % 6;
		const origin = anchors[Math.floor(time / 6) % anchors.length];
		// Keep the camera fixed. Ease only peripheral points into the glow margin
		// so a stray branch never rescales the entire cloud during a drag.
		const halfWidth = width / 2 - 26;
		const halfHeight = height / 2 - 26;
		const focal = Math.min(halfWidth, halfHeight * 1.36) * 1.14;
		if (layout) {
			for (const [index, p] of points.entries()) {
				const depth = p.z * cos - p.x * sin;
				p.zoom = 5 / (5 - depth * flat - p.y * up);
				const dx = (p.x * cos + p.z * sin) * p.zoom * focal;
				const dy = (p.y * flat - depth * up) * p.zoom * focal;
				const extent = Math.max(
					Math.abs(dx) / halfWidth,
					Math.abs(dy) / halfHeight,
				);
				const factor =
					extent > 0.75
						? (0.75 + 0.25 * Math.tanh((extent - 0.75) * 4)) / extent
						: 1;
				const x = width / 2 + dx * factor;
				const y = height / 2 + dy * factor;
				// Keep collision corrections separate from the rendered trajectory.
				const target = targets[index]?.screen ?? p.screen;
				const blend =
					smooth && !direct && index < anchors.length
						? 1 - Math.exp(-elapsed / 150)
						: 1;
				target.x += (x - target.x) * blend;
				target.y += (y - target.y) * blend;
			}

			separate(targets, width, height);
			for (const [i, { screen }] of anchors.entries()) {
				const dx = targets[i].screen.x - screen.x,
					dy = targets[i].screen.y - screen.y;
				// A new collision axis must not teleport a link or its canvas endpoint.
				const rate =
					direct && smooth
						? 1 - Math.exp(-elapsed / 27)
						: smooth
							? Math.min(
									1 - Math.exp(-elapsed / 65),
									(elapsed * 0.035) / Math.max(0.001, Math.hypot(dx, dy)),
								)
							: 1;
				screen.x += dx * rate;
				screen.y += dy * rate;
			}
		}
		for (const p of points) {
			const near = pointer
				? 1 - Math.hypot(pointer.x - p.screen.x, pointer.y - p.screen.y) / 94
				: 0;
			// A short wave propagates outwards, followed by several seconds of quiet.
			const wave =
				phase < 2.5 && moving()
					? 1 -
						Math.abs(
							phase * 0.9 -
								Math.hypot(p.x - origin.x, p.y - origin.y, p.z - origin.z),
						) /
							0.18
					: 0;
			p.light = Math.max(0, near, wave * 0.55);
		}
		if (layout) {
			for (const [i, link] of links.entries()) {
				const { x, y } = anchors[i].screen;
				link.style.transform = `translate3d(${x - 22}px, ${y - 22}px, 0)`;
				link.classList.toggle("edge-top", y < 110);
				link.classList.toggle("edge-left", x < 115);
				link.classList.toggle("edge-right", width - x < 115);
			}
		}
		ctx.clearRect(0, 0, width, height);
		ctx.strokeStyle = ctx.fillStyle = "#adbaff";
		ctx.lineWidth = Math.max(0.65, scale * 0.003);
		for (const [a, b, opacity] of edges) {
			const depth = ((a.zoom + b.zoom) / 2 - 0.83) * 2.4;
			ctx.globalAlpha = Math.min(
				1,
				opacity * (0.44 + Math.max(0, depth)) +
					0.38 * Math.max(a.light, b.light) * Math.min(a.fade, b.fade),
			);
			ctx.beginPath();
			ctx.moveTo(a.screen.x, a.screen.y);
			ctx.lineTo(b.screen.x, b.screen.y);
			ctx.stroke();
		}
		for (const p of points) {
			const { x, y } = p.screen;
			const radius = (p.size * p.zoom + p.light) * Math.max(0.8, scale * 0.004);
			ctx.globalAlpha =
				p.fade * Math.min(1, 0.38 + (p.zoom - 0.83) * 1.6 + p.light);
			ctx.beginPath();
			ctx.arc(x, y, radius, 0, 2 * Math.PI);
			ctx.fill();
			if (p.light > 0.05 || p.size > 1.3) {
				ctx.globalAlpha = p.fade * (0.07 + 0.13 * p.light);
				ctx.beginPath();
				ctx.arc(x, y, radius * 3, 0, 2 * Math.PI);
				ctx.fill();
			}
		}
	}

	function requestDraw() {
		if (!frame && visible && !document.hidden && width && height)
			frame = requestAnimationFrame(tick);
	}
	function tick(now: number) {
		frame = 0;
		if (!visible || document.hidden) return;
		const elapsed = Math.min(64, now - last);
		if (elapsed >= 15 || drag || !moving()) {
			last = now;
			if (moving()) {
				time += elapsed / 1000;
				if (brain.querySelector(".node:focus-visible")) {
					spinX = spinY = 0;
				} else if (!drag) {
					const drift = pointer ? 0 : 0.000045;
					yaw += (spinX + drift) * elapsed;
					tilt += spinY * elapsed;
					spinX *= Math.exp(-elapsed / 330);
					spinY *= Math.exp(-elapsed / 330);
				}
			}
			draw(elapsed);
		}
		if (moving()) requestDraw();
	}

	brain.addEventListener("mousedown", (event) => {
		if (suppressClick) event.preventDefault();
	});
	brain.addEventListener("dragstart", (event) => event.preventDefault());
	// Once the gesture belongs to scrolling or zooming, never reinterpret
	// later sideways movement as rotation, even if it ends over a link.
	function yieldToTouchNavigation() {
		touchScrolling = true;
		tapLink = null;
		spinX = spinY = 0;
		pointer = null;
	}
	window.addEventListener(
		"pointerdown",
		(event) => {
			if (finger !== null && event.pointerType === "touch" && !event.isPrimary)
				yieldToTouchNavigation();
		},
		true,
	);
	brain.addEventListener("pointerdown", (event) => {
		if (!event.isPrimary) {
			tapLink = null;
			return;
		}
		if (event.button !== 0 || (drag && drag.id !== event.pointerId)) return;
		gestureId++;
		suppressClick = false;
		tapLink = null;
		if (event.pointerType === "touch") {
			const rect = brain.getBoundingClientRect();
			touchScrolling = false;
			finger = event.pointerId;
			const hit =
				event.target instanceof Element
					? event.target.closest<HTMLAnchorElement>("a.node")
					: null;
			tapLink =
				hit ?? nearestLink(event.clientX - rect.left, event.clientY - rect.top);
			brain.setPointerCapture(event.pointerId);
		}
		spinX = spinY = 0;
		drag = {
			id: event.pointerId,
			x: event.clientX,
			y: event.clientY,
			time: event.timeStamp,
			moved: false,
		};
	});
	brain.addEventListener("pointermove", (event) => {
		if (
			!event.isPrimary ||
			(finger !== null && (touchScrolling || finger !== event.pointerId))
		)
			return;
		const rect = brain.getBoundingClientRect();
		pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
		if (drag && event.pointerId === drag.id) {
			const dx = event.clientX - drag.x,
				dy = event.clientY - drag.y;
			if (!drag.moved) {
				if (Math.hypot(dx, dy) < (event.pointerType === "touch" ? 9 : 6))
					return;
				if (event.pointerType === "touch" && Math.abs(dy) >= Math.abs(dx)) {
					yieldToTouchNavigation();
					return;
				}
				brain.setPointerCapture(event.pointerId);
				drag.moved = true;
			}
			const factor =
				Math.PI / Math.max(event.pointerType === "touch" ? 425 : 240, width);
			const dt = Math.max(12, event.timeStamp - drag.time);
			yaw += dx * factor;
			tilt -= dy * factor;
			const speed = Math.min(
				factor / dt,
				0.0035 / Math.max(1, Math.hypot(dx, dy)),
			);
			const weight = 1 - Math.exp(-dt / 35);
			spinX += (dx * speed - spinX) * weight;
			spinY += (-dy * speed - spinY) * weight;
			drag.x = event.clientX;
			drag.y = event.clientY;
			drag.time = event.timeStamp;
		}
		requestDraw();
	});
	function release(event: PointerEvent) {
		if (!drag || event.pointerId !== drag.id) return;
		if (drag.moved && !moving()) draw();
		const touch = finger === event.pointerId;
		const selected =
			touch &&
			!touchScrolling &&
			!drag.moved &&
			event.type === "pointerup" &&
			Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 9
				? tapLink
				: null;
		finger = null;
		touchScrolling = false;
		tapLink = selected;
		const releasedId = gestureId;
		// A mobile browser can suppress the compatibility click after a swipe.
		// Let a native click consume the tap first, otherwise activate it once.
		if (selected)
			requestAnimationFrame(() => {
				if (releasedId === gestureId && tapLink === selected && !drag) {
					tapLink = null;
					selected.click();
				}
			});
		suppressClick = drag.moved || touch;
		if (
			!moving() ||
			event.type !== "pointerup" ||
			event.timeStamp - drag.time > 90
		)
			spinX = spinY = 0;
		drag = null;

		if (event.pointerType !== "mouse") pointer = null;
		requestDraw();
	}
	window.addEventListener("pointerup", release);
	window.addEventListener("pointercancel", release);
	brain.addEventListener("pointerleave", () => {
		pointer = null;
		requestDraw();
	});
	brain.addEventListener(
		"click",
		(event) => {
			if (suppressClick && event.detail) {
				event.preventDefault();
				event.stopImmediatePropagation();
				const link = tapLink;
				tapLink = null;
				link?.click();
			}
		},
		true,
	);

	function updateMotion() {
		motion.hidden = reduceMotion;
		motion.textContent = paused ? "Play animation" : "Pause motion";
		if (!moving()) spinX = spinY = 0;
		requestDraw();
	}
	motion.addEventListener("click", () => {
		paused = !paused;
		updateMotion();
	});
	reduced.addEventListener("change", (event) => {
		reduceMotion = event.matches;
		updateMotion();
	});
	updateMotion();
	new ResizeObserver(() => {
		previousScale = 0;
		width = brain.clientWidth;
		height = brain.clientHeight;
		if (!width || !height) return;
		const ratio = Math.min(devicePixelRatio, 2);
		canvas.width = Math.round(width * ratio);
		canvas.height = Math.round(height * ratio);
		ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
		// Offscreen links still contribute to the page's scroll width. Reproject
		// before paint even when the animation loop is asleep.
		draw();
		if (moving()) requestDraw();
	}).observe(brain);
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		requestDraw();
	}).observe(brain);
	document.addEventListener("visibilitychange", requestDraw);
}

const brain = document.querySelector<HTMLElement>(".brain");
const canvas = brain?.querySelector("canvas");
const motion = document.querySelector<HTMLButtonElement>("#motion");
const context = canvas?.getContext("2d");
if (brain && canvas && motion && context && brain.querySelector("a.node")) {
	mountNetwork(brain, canvas, motion, context);
	brain.parentElement?.removeAttribute("hidden");
}
