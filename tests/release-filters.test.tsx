import {
	cleanup,
	fireEvent,
	render,
	screen,
	within,
} from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TimelinesReleaseNotes } from "@/components/layout/timelines-changelog";
import en from "@/i18n/en";
import pl from "@/i18n/pl";

vi.mock("@/components/ui/markdown-display", () => ({
	MarkdownDisplay: ({ content }: { content: string }) => <p>{content}</p>,
}));

vi.mock("@/hooks/ui/use-mobile", () => ({ useIsMobile: () => false }));
beforeEach(() => {
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	);
	HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

async function showNotes(lang: "en" | "pl") {
	const i18n = createInstance();
	await i18n.init({
		lng: lang,
		resources: { en: { translation: en }, pl: { translation: pl } },
	});
	render(
		<I18nextProvider i18n={i18n}>
			<TimelinesReleaseNotes />
		</I18nextProvider>,
	);
}

it("follows the reading direction without pulling a manually scrolled list back", async () => {
	await showNotes("en");
	vi.stubGlobal("scrollY", 500);
	vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(
		12000,
	);
	const nav = screen.getByRole("navigation");
	const viewport = nav.querySelector<HTMLElement>("[data-drag-scroll]")!;
	const scroll = vi.fn();
	viewport.scrollBy = scroll;
	viewport.getBoundingClientRect = () => new DOMRect(0, 0, 160, 356);
	let section = 5;
	let offset = 0;
	const links = within(nav).getAllByRole("link");
	links.forEach((link, index) => {
		const release = document.getElementById(
			link.getAttribute("href")!.slice(1),
		)!;
		release.getBoundingClientRect = () =>
			new DOMRect(0, 96 + (index - section) * 400, 720, 400);
		link.getBoundingClientRect = () =>
			new DOMRect(0, 4 + 44 * index - offset, 160, 40);
	});
	fireEvent.resize(window);
	expect(scroll).not.toHaveBeenCalled();

	section++;
	fireEvent.scroll(window);
	expect(scroll.mock.calls[0][0].behavior).toBe("smooth");
	expect(scroll.mock.calls[0][0].top).toBeGreaterThan(0);
	offset = 616;
	section++;
	fireEvent.scroll(window);
	expect(links[section].getAttribute("aria-current")).toBe("location");
	expect(scroll).toHaveBeenCalledTimes(1);

	vi.stubGlobal("matchMedia", () => ({ matches: true }));
	section--;
	fireEvent.scroll(window);
	expect(scroll.mock.calls[1][0].behavior).toBe("instant");
	expect(scroll.mock.calls[1][0].top).toBeLessThan(0);
});

it("visits short releases in order while reading the end of the page", async () => {
	await showNotes("en");
	const links = within(screen.getByRole("navigation")).getAllByRole("link");
	vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(
		window.innerHeight + 1000,
	);
	links.forEach((link, index) => {
		const release = document.getElementById(
			link.getAttribute("href")!.slice(1),
		)!;
		const top = 1000 + (index - links.length + 3) * 200;
		release.getBoundingClientRect = () =>
			new DOMRect(0, top - window.scrollY, 720, 180);
	});
	for (const [index, y] of [900, 960, 1000].entries()) {
		vi.stubGlobal("scrollY", y);
		fireEvent.scroll(window);
		expect(links.at(index - 3)?.getAttribute("aria-current")).toBe("location");
	}
});

it("tracks the selected version when the last links share a scroll position", async () => {
	const originalUrl = window.location.href;
	vi.stubGlobal("scrollY", 500);
	try {
		await showNotes("en");
		const navigation = screen.getByRole("navigation");
		expect(navigation.classList.contains("workspace-navigation")).toBe(true);
		expect(navigation.querySelector("[data-drag-scroll]")).toBeTruthy();
		for (const version of ["0.2.0", "0.1.0"]) {
			const link = within(navigation).getByRole("link", {
				name: `v${version}`,
			});
			expect(link.classList.contains("rounded-full")).toBe(true);
			window.history.replaceState(null, "", link.getAttribute("href"));
			fireEvent(window, new Event("hashchange"));
			expect(link.getAttribute("aria-current")).toBe("location");
		}
	} finally {
		window.history.replaceState(null, "", originalUrl);
	}
});
