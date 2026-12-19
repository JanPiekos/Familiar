import { afterEach, expect, it, vi } from "vitest";
import { startAnimationLoop } from "@/components/lifeline/animation-loop";

afterEach(() => {
	vi.unstubAllGlobals();
});

function frameQueue() {
	const frames: FrameRequestCallback[] = [];
	const cancel = vi.fn();
	vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
		frames.push(callback),
	);
	vi.stubGlobal("cancelAnimationFrame", cancel);
	return { frames, cancel };
}

it("cancels the most recent frame when leaving the timeline", () => {
	const { frames, cancel } = frameQueue();
	const advance = vi.fn(() => true);
	const stop = startAnimationLoop(advance);
	frames[0](10);
	stop();
	expect(cancel).toHaveBeenCalledWith(2);
	frames[1](20);
	expect(advance).toHaveBeenCalledTimes(1);
	expect(frames).toHaveLength(2);
});

it("does not schedule another frame when the intro stops inside a callback", () => {
	const { frames } = frameQueue();
	const stop = startAnimationLoop(() => {
		stop();
		return true;
	});
	frames[0](10);
	expect(frames).toHaveLength(1);
});
