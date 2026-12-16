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
	waitFor,
} from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SiteNotices } from "@/components/layout/site-notices";
import { releases } from "@/lib/release-notes";
import {
	checkAnalyticsConsent,
	cookieSettingsEvent,
	isNewRelease,
} from "@/lib/site-preferences";
import en from "@/i18n/en";
import pl from "@/i18n/pl";

vi.mock("@vercel/analytics/react", () => ({
	Analytics: () => <span>Analytics loaded</span>,
}));
const latest = releases[0].version;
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

it("shows a newer release once, keeps dismissal after reload and respects tab changes", async () => {
	localStorage.setItem("familiar.release.seen", releases[1].version);
	await mount();
	fireEvent.click(await screen.findByText("Only essential"));
	expect(await screen.findByText("v" + latest)).toBeTruthy();
	fireEvent.click(screen.getByRole("button", { name: "Dismiss this update" }));
	expect(localStorage.getItem("familiar.release.seen")).toBe(latest);
	cleanup();
	await mount();
	expect(screen.queryByRole("complementary")).toBeNull();
	act(() => {
		localStorage.setItem("familiar.analytics.v1", "accepted");
		window.dispatchEvent(
			new StorageEvent("storage", { key: "familiar.analytics.v1" }),
		);
	});
	expect(await screen.findByText("Analytics loaded")).toBeTruthy();
	expect(isNewRelease("0.11.0", "0.9.0")).toBe(true);
	expect(isNewRelease("0.9.0", "0.11.0")).toBe(false);
});

it("links to translated pages and treats a direct visit as reading the update", async () => {
	const router = await mount("/", "pl");
	expect(
		(await screen.findByText("Polityka prywatności")).getAttribute("href"),
	).toBe("/pl/privacy");
	fireEvent.click(screen.getByText("Tylko niezbędne"));
	expect(screen.getByText("Zobacz listę zmian").getAttribute("href")).toBe(
		"/pl/release-notes",
	);
	await act(async () => {
		await router.navigate({
			to: "/{-$locale}/release-notes",
			params: { locale: "pl" },
		});
	});
	await waitFor(() =>
		expect(localStorage.getItem("familiar.release.seen")).toBe(latest),
	);
	expect(screen.queryByRole("complementary")).toBeNull();
});

it("still lets visitors decline and dismiss when storage is disabled", async () => {
	vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
		throw new Error("blocked");
	});
	await mount();
	fireEvent.click(await screen.findByText("Only essential"));
	fireEvent.click(
		await screen.findByRole("button", { name: "Dismiss this update" }),
	);
	expect(screen.queryByRole("complementary")).toBeNull();
	expect(checkAnalyticsConsent(event)).toBeNull();
});
