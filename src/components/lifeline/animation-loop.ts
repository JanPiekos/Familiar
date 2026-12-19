// Return true to request the next frame. Never reschedule after a callback
// synchronously unmounts the timeline or skips its intro.
export function startAnimationLoop(advance: (now: number) => boolean) {
	let active = true;
	const tick = (now: number) => {
		if (!active) return;
		const more = advance(now);
		if (more && active) frame = requestAnimationFrame(tick);
	};
	let frame = requestAnimationFrame(tick);
	return () => {
		active = false;
		cancelAnimationFrame(frame);
	};
}
