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
import { useIsMobile } from "@/hooks/ui/use-mobile";
import en from "@/i18n/en";
import pl from "@/i18n/pl";
import { releases } from "@/lib/release-notes";

vi.mock("@/components/ui/markdown-display", () => ({
	MarkdownDisplay: ({ content }: { content: string }) => <p>{content}</p>,
}));

vi.mock("@/hooks/ui/use-mobile", () => ({ useIsMobile: vi.fn(() => false) }));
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
	vi.mocked(useIsMobile).mockReset();
	vi.restoreAllMocks();
	vi.useRealTimers();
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
	return screen.getByRole("textbox");
}

it("keeps the release sections and category picker in the same order", async () => {
	await showNotes("en");
	const article = within(screen.getByRole("article", { name: "v0.9.0" }));
	const labels = [
		"New features",
		"Improvements",
		"Fixes",
		"Security",
		"Experimental",
	];
	expect(
		article
			.getAllByRole("heading", { level: 3 })
			.map((node) => node.textContent),
	).toEqual(labels);

	fireEvent.click(screen.getByRole("button", { name: "Filter" }));
	fireEvent.click(await screen.findByRole("option", { name: "Category" }));
	const options = await screen.findAllByRole("option");
	const categories = [...labels, "Removed"];
	expect(options).toHaveLength(categories.length);
	options.forEach((option, index) => {
		expect(within(option).getByText(categories[index])).toBeTruthy();
	});
});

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

it("matches text within individual changes and updates the version list", async () => {
	const search = await showNotes("en");
	fireEvent.change(search, { target: { value: "  v0.9.0 TWEMOJI  " } });
	const article = screen.getByRole("article");
	expect(within(article).getByText(/Twemoji/)).toBeTruthy();
	expect(within(article).queryByText("Fixes")).toBeNull();
	expect(screen.getByRole("link").getAttribute("href")).toBe("#release-0-9-0");
	fireEvent.change(search, { target: { value: "" } });
	expect(screen.getAllByRole("article")).toHaveLength(releases.length);
});

it("combines categories with Polish search and resets an empty result", async () => {
	const search = await showNotes("pl");
	fireEvent.change(search, { target: { value: "0.9.0" } });
	fireEvent.click(screen.getByRole("button", { name: "Filtr" }));
	fireEvent.click(await screen.findByRole("option", { name: "Kategoria" }));
	for (const name of [/^Nowości/, /^Poprawki/]) {
		fireEvent.click(await screen.findByRole("option", { name }));
	}
	fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });
	const result = within(screen.getByRole("article"));
	expect(result.getAllByRole("heading", { level: 3 })).toHaveLength(2);
	expect(result.queryByText("Ulepszenia")).toBeNull();
	fireEvent.change(search, { target: { value: "nieistniejąca wersja xyz" } });
	expect(screen.queryByRole("article")).toBeNull();
	expect(screen.queryByRole("navigation")).toBeNull();
	fireEvent.click(screen.getByRole("button", { name: "Wyczyść filtry" }));
	expect(screen.getAllByRole("article")).toHaveLength(releases.length);
});

it("includes or excludes a version with the shared filter operators", async () => {
	await showNotes("en");
	fireEvent.click(screen.getByRole("button", { name: "Filter" }));
	fireEvent.click(await screen.findByRole("option", { name: "Version" }));
	fireEvent.click(await screen.findByRole("option", { name: /^v0\.8\.1/ }));
	fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });
	expect(screen.getByRole("link").textContent).toBe("v0.8.1");
	fireEvent.click(await screen.findByRole("button", { name: "is" }));
	fireEvent.click(await screen.findByRole("option", { name: "is not" }));
	expect(screen.queryByRole("link", { name: "v0.8.1" })).toBeNull();
	expect(screen.getAllByRole("article")).toHaveLength(releases.length - 1);
});

it.each([false, true])(
	"opens on the current month and only shows the previous month when there is room (mobile %s)",
	async (mobile) => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date(2027, 0, 15, 12));
		vi.mocked(useIsMobile).mockReturnValue(mobile);
		await showNotes("en");
		fireEvent.click(screen.getByRole("button", { name: "Filter" }));
		fireEvent.click(await screen.findByRole("option", { name: "Date" }));
		const months = await screen.findAllByRole("grid");
		expect(months.map((month) => month.getAttribute("aria-label"))).toEqual(
			mobile ? ["January 2027"] : ["December 2026", "January 2027"],
		);
		const next = screen.getByRole("button", { name: /next month/i });
		expect(next.hasAttribute("disabled")).toBe(true);
		fireEvent.click(screen.getByRole("button", { name: /previous month/i }));
		expect(next.hasAttribute("disabled")).toBe(false);
		fireEvent.click(next);
		expect(next.hasAttribute("disabled")).toBe(true);
		expect(
			screen
				.getByRole("button", { name: /January 15/ })
				.hasAttribute("disabled"),
		).toBe(false);
		expect(
			screen
				.getByRole("button", { name: /January 16/ })
				.hasAttribute("disabled"),
		).toBe(true);
	},
);

it("matches a local release day and an inclusive range alongside search", async () => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date(2026, 1, 16, 12));
	const search = await showNotes("en");
	fireEvent.click(screen.getByRole("button", { name: "Filter" }));
	fireEvent.click(await screen.findByRole("option", { name: "Date" }));
	const versions = () =>
		within(screen.getByRole("navigation", { name: "Versions" }))
			.getAllByRole("link")
			.map((link) => link.textContent);
	fireEvent.click(await screen.findByRole("button", { name: /February 13/ }));
	expect(versions()).toEqual(["v0.5.3", "v0.5.2"]);
	fireEvent.click(screen.getByRole("button", { name: /February 14/ }));
	expect(versions()).toEqual(["v0.6.0", "v0.5.4", "v0.5.3", "v0.5.2"]);
	fireEvent.keyDown(document, { key: "Escape" });
	fireEvent.change(search, { target: { value: "v0.6.0" } });
	expect(versions()).toEqual(["v0.6.0"]);
	fireEvent.change(search, { target: { value: "" } });
	fireEvent.click(screen.getByRole("button", { name: "Date: Clear" }));
	expect(versions()).toHaveLength(releases.length);
});
