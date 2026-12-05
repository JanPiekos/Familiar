import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	Outlet,
	RouterProvider,
} from "@tanstack/react-router";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { ProfileBio } from "@/components/layout/profile/bio";
import { ProfileDetailsContent } from "@/components/layout/profile/profile-details";
import { ProfileMusicPlayer } from "@/components/layout/profile/profile-music-player";
import {
	ProfileLanguagePreview,
	ProfileLanguageSummary,
	ProfileLocalTimeSummary,
	ProfilePronounsSummary,
} from "@/components/layout/profile/profile-language-preview";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import type { TUserProfile } from "@/types/user";
import en from "@/i18n/en";
import pl from "@/i18n/pl";

const artist: TUserProfile = {
	userId: "artist-id",
	username: "artist",
	displayName: "Artist",
	pronouns: "they/them",
	bio: "An artist who loves **character artwork**.\n\n[My portfolio](https://example.com/art)",
	avatarPath: null,
	coverPath: null,
	accentColor: null,
	isVerified: false,
	isPremium: false,
	roles: [],
	socials: [{ platform: "WEBSITE", value: "https://example.com" }],
	createdAt: "2026-09-20T12:00:00Z",
};
beforeEach(() => {
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	);
	window.scrollTo = vi.fn();
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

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

async function show(user = artist, locale = "en") {
	const i18n = await profileI18n(locale);
	const root = createRootRoute({ component: Outlet });
	const route = createRoute({
		getParentRoute: () => root,
		path: "/",
		component: () => (
			<Dialog>
				<DialogTrigger asChild>
					<Button>Open about</Button>
				</DialogTrigger>
				<ProfileDetailsContent user={user} />
			</Dialog>
		),
	});
	const router = createRouter({
		routeTree: root.addChildren([route]),
		history: createMemoryHistory({ initialEntries: ["/"] }),
		defaultPendingMinMs: 0,
	});
	render(
		<I18nextProvider i18n={i18n}>
			<RouterProvider router={router as never} />
		</I18nextProvider>,
	);
	const trigger = await screen.findByRole("button", { name: "Open about" });
	fireEvent.click(trigger);
	return { trigger, dialog: await screen.findByRole("dialog") };
}
describe("profile music preview", () => {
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

describe("profile language flags", () => {
	it("labels saved pronouns on focus without making them a button", async () => {
		const i18n = await profileI18n("pl");
		render(<I18nextProvider i18n={i18n}><ProfilePronounsSummary user={artist} /></I18nextProvider>);
		const summary = screen.getByRole("group", { name: "Zaimki" });
		expect(summary.textContent).toBe("they/them");
		expect(screen.queryByRole("button")).toBeNull();
		act(() => summary.focus());
		const tooltip = await screen.findByRole("tooltip");
		expect(within(tooltip).getByText("Zaimki")).toBeDefined();
		fireEvent.keyDown(summary, { key: "Escape" });
		expect(screen.queryByRole("tooltip")).toBeNull();
	});

	it("explains the clock on hover and the language icon on keyboard focus", async () => {
		const i18n = await profileI18n("pl");
		render(
			<I18nextProvider i18n={i18n}>
				<ProfileLocalTimeSummary />
				<ProfileLanguageSummary />
			</I18nextProvider>,
		);
		const clock = screen.getByRole("figure", { name: "Czas lokalny" });
		fireEvent.pointerMove(clock, { pointerType: "mouse", clientX: 10, clientY: 10 });
		const timeTip = await screen.findByRole("tooltip");
		expect(within(timeTip).getByText("Europe/Warsaw")).toBeDefined();
		fireEvent.keyDown(clock, { key: "Escape" });

		const icon = screen.getByRole("img", { name: "Znajomość języków" });
		act(() => icon.focus());
		const languagesTip = await screen.findByRole("tooltip");
		expect(within(languagesTip).getByText("polski, angielski i czeski")).toBeDefined();
		fireEvent.keyDown(icon, { key: "Escape" });
		expect(screen.queryByRole("tooltip")).toBeNull();
	});

	it("shows the flag, full language name and level for each code in the profile sidebar", async () => {
		const i18n = await profileI18n("pl");
		render(<I18nextProvider i18n={i18n}><ProfileLanguageSummary /></I18nextProvider>);
		const list = screen.getByRole("list", { name: "Znajomość języków" });
		expect(within(list).queryByRole("button")).toBeNull();
		expect(within(list).queryByRole("link")).toBeNull();
		for (const [code, asset, name, level] of [
			["PL", "pl", "polski", "Ojczysty"],
			["EN", "us", "angielski", "Biegły"],
			["CZ", "cz", "czeski", "Podstawowy"],
		]) {
			const chip = within(list).getByRole("img", { name: `${code}, ${name}, ${level}` });
			expect(chip.textContent).toBe(code);
			expect(chip.querySelector("img")?.getAttribute("src")).toBe(`/assets/twemoji/${asset}.svg`);
			fireEvent.click(chip);
			expect(screen.queryByRole("tooltip")).toBeNull();
			act(() => chip.focus());
			const tooltip = await screen.findByRole("tooltip");
			expect(within(tooltip).getByText(name)).toBeDefined();
			expect(within(tooltip).getByText(level)).toBeDefined();
			expect(tooltip.textContent).not.toContain("·");
			fireEvent.keyDown(chip, { key: "Escape" });
		}
	});

	it("shows the first five languages in both the sidebar and About me", async () => {
		const i18n = await profileI18n("en");
		const languages = [
			["pl", "PL", "🇵🇱"], ["en", "EN", "🇺🇸"], ["cs", "CZ", "🇨🇿"],
			["de", "DE", "🇩🇪"], ["fr", "FR", "🇫🇷"], ["it", "IT", "🇮🇹"],
		].map(([locale, code, flag]) => ({ locale, code, flag, experience: "basic" as const }));
		render(
			<I18nextProvider i18n={i18n}>
				<ProfileLanguageSummary languages={languages} />
				<ProfileLanguagePreview languages={languages} />
			</I18nextProvider>,
		);
		const list = screen.getByRole("list", { name: "Spoken languages" });
		expect(within(list).getAllByRole("listitem")).toHaveLength(5);
		expect(within(list).getByRole("img", { name: "FR, French, Basic" })).toBeDefined();
		expect(within(list).queryByRole("img", { name: /Italian/ })).toBeNull();
		expect(screen.getAllByRole("term").map((term) => term.textContent))
			.toEqual(["Polish", "English", "Czech", "German", "French"]);
	});
});

describe("About me dialog", () => {
	it.each([
		{
			locale: "en", zone: "Time zone", heading: "Spoken languages",
			languages: ["Polish", "English", "Czech"], levels: ["Native", "Fluent", "Basic"],
		},
		{
			locale: "pl", zone: "Strefa czasowa", heading: "Znajomość języków",
			languages: ["polski", "angielski", "czeski"], levels: ["Ojczysty", "Biegły", "Podstawowy"],
		},
	])("shows Warsaw time and @ki’s language levels in $locale", async ({ locale, zone, heading, languages, levels }) => {
		vi.useFakeTimers({ toFake: ["Date"] });
		try {
			vi.setSystemTime(new Date("2026-07-01T10:34:00Z"));
			const { dialog } = await show({
				...artist,
				userId: "675b7a6f-ee6f-4838-8f3e-9a0707851759",
				username: "ki",
				pronouns: null,
			}, locale);
			expect(within(dialog).getByText("He/him")).toBeDefined();
			const timeZone = within(dialog).getByRole("region", { name: zone });
			expect(within(timeZone).getByText("Europe/Warsaw")).toBeDefined();
			expect(within(timeZone).getByText(/12:34/)).toBeDefined();
			const section = within(dialog).getByRole("region", { name: heading });
			const rows = within(section).getAllByRole("term");
			expect(rows.map((term) => term.textContent)).toEqual(languages);
			expect(rows.map((term) => term.nextElementSibling?.textContent)).toEqual(levels);
		} finally {
			vi.useRealTimers();
		}
	});

	it("keeps the preview tied to the account even if someone else has the handle", async () => {
		const { dialog } = await show({ ...artist, username: "ki", pronouns: "  " });
		expect(within(dialog).queryByRole("group", { name: "Pronouns" })).toBeNull();
		expect(within(dialog).queryByText("He/him")).toBeNull();
		expect(within(dialog).queryByRole("region", { name: "Time zone" })).toBeNull();
		expect(within(dialog).queryByRole("region", { name: "Spoken languages" })).toBeNull();
	});

	it("keeps a second bio paragraph and its inline Markdown in the compact preview", () => {
		const { container } = render(
			<ProfileBio
				user={{
					...artist,
					bio: "Love & art rule the world~\n\n✦ **Furry Artist**\n[Portfolio](https://example.com/art)\n\n",
				}}
				previewAction={<button type="button">About me</button>}
			/>,
		);
		const paragraphs = container.querySelectorAll("p");
		expect(paragraphs).toHaveLength(2);
		expect(paragraphs[0].textContent).toBe("Love & art rule the world~");
		expect(paragraphs[1].querySelector("strong")?.textContent).toBe(
			"Furry Artist",
		);
		expect(paragraphs[1].querySelector("br")).toBeTruthy();
		expect(within(paragraphs[1]).getByRole("link").getAttribute("href")).toBe(
			"https://example.com/art",
		);
		expect(screen.getByRole("button", { name: "About me" })).toBeDefined();
	});

	it("shows the profile identity, localized date, markdown bio, and website links", async () => {
		const { dialog } = await show();
		expect(dialog.getAttribute("aria-labelledby")).toBe(
			screen.getByRole("heading", { name: "About me" }).id,
		);
		expect(
			document.getElementById(dialog.getAttribute("aria-describedby")!)
				?.textContent,
		).toBe("More about Artist.");
		expect(
			within(dialog).getByRole("heading", { name: "Artist" }),
		).toBeDefined();
		expect(within(dialog).getByText("@artist")).toBeDefined();
		expect(within(dialog).getByText("they/them")).toBeDefined();
		expect(within(dialog).getByText("Joined September 2026")).toBeDefined();
		const bio = within(dialog).getByRole("region", { name: "Bio" });
		expect(within(bio).getByText("character artwork").tagName).toBe("STRONG");
		expect(
			within(bio)
				.getByRole("link", { name: "My portfolio" })
				.getAttribute("href"),
		).toBe("https://example.com/art");
		expect(
			within(dialog)
				.getByRole("region", { name: "Links" })
				.querySelector("a")
				?.getAttribute("href"),
		).toBe("https://example.com/");
	});
	it("omits missing sections and invalid dates and falls back to the username", async () => {
		const { dialog } = await show({
			...artist,
			displayName: "",
			pronouns: null,
			bio: "  ",
			socials: [],
			createdAt: "invalid",
		});
		expect(
			within(dialog).getByRole("heading", { name: "artist" }),
		).toBeDefined();
		expect(within(dialog).queryByRole("region", { name: "Bio" })).toBeNull();
		expect(within(dialog).queryByRole("region", { name: "Links" })).toBeNull();
		expect(within(dialog).queryByText(/Joined|Unknown/)).toBeNull();
	});
	it("uses Polish labels and join-date formatting", async () => {
		const { dialog } = await show(artist, "pl");
		expect(
			within(dialog).getByRole("heading", { name: "O mnie" }),
		).toBeDefined();
		expect(within(dialog).getByText("Dołączył(a) wrzesień 2026")).toBeDefined();
		expect(
			within(dialog).getByRole("region", { name: "Biografia" }),
		).toBeDefined();
		expect(within(dialog).getByRole("region", { name: "Linki" })).toBeDefined();
		expect(
			within(dialog).getByRole("button", { name: "Zamknij" }),
		).toBeDefined();
	});
	it("dismisses with Escape and returns focus to its trigger", async () => {
		const { trigger, dialog } = await show();
		fireEvent.keyDown(dialog, { key: "Escape" });
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(document.activeElement).toBe(trigger));
	});
});
