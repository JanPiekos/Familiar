import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import en from "@/i18n/en";
import pl from "@/i18n/pl";
import { ProfileMusicPlayer } from "@/components/layout/profile/profile-music-player";

afterEach(cleanup);

async function profileI18n(locale: string) {
	const i18n = createInstance();
	await i18n.init({
		lng: locale,
		fallbackLng: "en",
		resources: { en: { translation: en }, pl: { translation: pl } },
		interpolation: { escapeValue: false },
	});
	return i18n;
}

describe("profile music preview", () => {
	it("rotates twice as fast when the track tempo doubles", async () => {
		const i18n = await profileI18n("en");
		const player = (bpm: number) => (
			<I18nextProvider i18n={i18n}>
				<ProfileMusicPlayer bpm={bpm}><span data-slot="avatar" /></ProfileMusicPlayer>
			</I18nextProvider>
		);
		const view = render(player(80));
		const animate = vi.fn((_frames: Keyframe[], _timing: { duration: number }) => ({ cancel: vi.fn() }));
		Object.defineProperty(view.container.querySelector('[data-slot="avatar"]')!, "animate", { value: animate });
		fireEvent.click(screen.getByRole("button", { name: "Play Window Seat animation" }));
		const slowTurn = animate.mock.calls[0][1].duration;
		view.rerender(player(160));
		expect(animate.mock.lastCall?.[1].duration).toBe(slowTurn / 2);
	});

	it("adjusts the volume slider by keyboard without starting playback", async () => {
		const i18n = await profileI18n("en");
		render(<I18nextProvider i18n={i18n}><ProfileMusicPlayer>Avatar</ProfileMusicPlayer></I18nextProvider>);
		const play = screen.getByRole("button", { name: "Play Window Seat animation" });
		fireEvent.keyDown(play, { key: "ArrowUp" });
		const slider = screen.getByRole("slider", { name: "Preview volume" });
		for (const [key, expected] of [["Home", "0"], ["ArrowUp", "1"], ["PageUp", "11"], ["End", "100"]]) {
			fireEvent.keyDown(slider, { key });
			expect(slider.getAttribute("aria-valuenow")).toBe(expected);
		}
		fireEvent.keyDown(slider, { key: "Escape" });
		expect(screen.queryByRole("slider")).toBeNull();
		expect(document.activeElement).toBe(play);
	});

	it("runs a silent timeline, pauses, and restarts at zero after it finishes", async () => {
		const i18n = await profileI18n("en");
		vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "performance"] });
		try {
			const zoom = vi.fn();
			const { container } = render(
				<I18nextProvider i18n={i18n}>
					<ProfileMusicPlayer><button onClick={zoom}>Zoom avatar</button></ProfileMusicPlayer>
				</I18nextProvider>,
			);
			expect(container.querySelector("audio, video")).toBeNull();
			const arc = screen.getByRole("progressbar", { name: "Preview progress" });
			expect(arc.getAttribute("aria-valuenow")).toBe("0");
			const play = () => fireEvent.click(screen.getByRole("button", { name: "Play Window Seat animation" }));
			play();
			expect(container.querySelector("svg.profile-record-meter")).toBeTruthy();
			expect(zoom).not.toHaveBeenCalled();
			fireEvent.click(screen.getByRole("button", { name: "Zoom avatar" }));
			expect(zoom).toHaveBeenCalledOnce();
			act(() => vi.advanceTimersByTime(2000));
			expect(arc.getAttribute("aria-valuenow")).toBe("2");
			fireEvent.click(screen.getByRole("button", { name: "Pause Window Seat animation" }));
			expect(container.querySelector("svg.profile-record-meter")).toBeNull();
			act(() => vi.advanceTimersByTime(30000));
			expect(arc.getAttribute("aria-valuenow")).toBe("2");
			play();
			act(() => vi.advanceTimersByTime(19999));
			expect(screen.getByRole("button", { name: "Pause Window Seat animation" })).toBeDefined();
			act(() => vi.advanceTimersByTime(1));
			expect(arc.getAttribute("aria-valuenow")).toBe("0");
			play();
			act(() => vi.advanceTimersByTime(21999));
			expect(screen.getByRole("button", { name: "Pause Window Seat animation" })).toBeDefined();
		} finally {
			cleanup();
			vi.useRealTimers();
		}
	});
});
