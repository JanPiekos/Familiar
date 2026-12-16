import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
} from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SiteNotices } from "@/components/layout/site-notices";
import {
	checkAnalyticsConsent,
	cookieSettingsEvent,
} from "@/lib/site-preferences";
import en from "@/i18n/en";
import pl from "@/i18n/pl";

vi.mock("@vercel/analytics/react", () => ({
	Analytics: () => <span>Analytics loaded</span>,
}));
const event = { type: "pageview", url: "https://familiar.art/" } as const;

beforeEach(() => {
	localStorage.clear();
	vi.stubGlobal("scrollTo", vi.fn());
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

async function mount(path = "/", lang = "en") {
	const i18n = createInstance();
	await i18n.init({
		lng: lang,
		resources: { en: { translation: en }, pl: { translation: pl } },
	});
	const root = createRootRoute({ component: SiteNotices });
	const index = createRoute({ getParentRoute: () => root, path: "/" });
	const notes = createRoute({
		getParentRoute: () => root,
		path: "/{-$locale}/release-notes",
	});
	const privacy = createRoute({
		getParentRoute: () => root,
		path: "/{-$locale}/privacy",
	});
	const router = createRouter({
		routeTree: root.addChildren([index, notes, privacy]),
		history: createMemoryHistory({ initialEntries: [path] }),
	});
	await router.load();
	render(
		<I18nextProvider i18n={i18n}>
			<RouterProvider router={router} />
		</I18nextProvider>,
	);
	return router;
}

it("requires opt-in and stops previously injected analytics after withdrawal", async () => {
	await mount();
	expect(screen.queryByText("Analytics loaded")).toBeNull();
	expect(checkAnalyticsConsent(event)).toBeNull();
	expect(screen.queryByRole("complementary")).toBeNull();
	fireEvent.click(await screen.findByText("Accept analytics"));
	expect(await screen.findByText("Analytics loaded")).toBeTruthy();
	expect(checkAnalyticsConsent(event)).toBe(event);
	act(() => {
		window.dispatchEvent(new Event(cookieSettingsEvent));
	});
	expect(screen.queryByRole("complementary")).toBeNull();
	fireEvent.click(screen.getByText("Only essential"));
	expect(screen.queryByText("Analytics loaded")).toBeNull();
	expect(checkAnalyticsConsent(event)).toBeNull();
	cleanup();
	await mount();
	expect(screen.queryByText("Analytics loaded")).toBeNull();
	expect(screen.queryByText("Accept analytics")).toBeNull();
});
