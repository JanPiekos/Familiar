import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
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
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import type { ReactNode } from "react";
import { parseColor } from "react-aria-components/ColorSlider";
import en from "@/i18n/en";
import pl from "@/i18n/pl";
import { getUserAccentStylesFromHex } from "@/lib/colors";

const state = vi.hoisted(() => ({ rename: vi.fn(), remove: vi.fn() }));
vi.mock("@/hooks/portfolio/use-portfolio", async () => {
	const { useMutation } = await import("@tanstack/react-query");
	return {
		useUpdateCatalog: () => useMutation({ mutationFn: state.rename }),
		useDeleteCatalog: (onDeleted?: () => void | Promise<void>) =>
			useMutation({ mutationFn: state.remove, onSuccess: onDeleted }),
		useRemovePortfolioPostFromCatalog: () => ({ mutateAsync: vi.fn() }),
		useAddPortfolioPostToCatalog: () => ({ mutateAsync: vi.fn() }),
	};
});
vi.mock("@/hooks/ui/use-mobile", () => ({
	useIsTablet: () => false,
	useIsMobile: () => false,
}));
vi.mock("@/components/layout/profile/feed/profile-feed", () => ({
	ProfileFeed: () => null,
}));
vi.mock("@/components/layout/filter-bar", () => ({ FilterBar: () => null }));
vi.mock("@/components/layout/content-warning-overlay", () => ({
	ContentWarningOverlay: ({ children }: { children: ReactNode }) => (
		<>{children}</>
	),
}));
import { ProfilePortfolio } from "@/components/layout/profile/feed/portfolio";

const folders = [
	{ id: "folder-1", name: "Illustrations", description: "Finished artwork" },
	{ id: "folder-2", name: "Sketches", description: "Work in progress" },
];
const clients: QueryClient[] = [];
beforeEach(() => {
	window.localStorage.clear();
	state.rename.mockReset().mockResolvedValue(folders[1]);
	state.remove.mockReset().mockResolvedValue(undefined);
	window.scrollTo = vi.fn();
	window.HTMLElement.prototype.scrollIntoView = vi.fn();
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe() {}
			disconnect() {}
		},
	);
});
afterEach(() => {
	cleanup();
	clients.forEach((client) => client.clear());
	clients.length = 0;
	vi.unstubAllGlobals();
});

async function app(owner = true, locale = "en") {
	const i18n = createInstance();
	await i18n.init({
		lng: locale,
		fallbackLng: "en",
		resources: { en: { translation: en }, pl: { translation: pl } },
		interpolation: { escapeValue: false },
	});
	document.documentElement.lang = locale;
	const root = createRootRoute({ component: Outlet });
	const profile = createRoute({
		getParentRoute: () => root,
		path: "/{-$locale}/user/$username/$tab",
		component: Outlet,
	});
	const index = createRoute({
		getParentRoute: () => profile,
		path: "/",
		component: () => (
			<ProfilePortfolio
				username="artist"
				posts={[]}
				folders={folders}
				canManageCatalogs={owner}
			/>
		),
	});
	const folder = createRoute({
		getParentRoute: () => profile,
		path: "folder/$folderSlug",
		component: () => <h1>Opened folder</h1>,
	});
	const router = createRouter({
		routeTree: root.addChildren([profile.addChildren([index, folder])]),
		history: createMemoryHistory({
			initialEntries: [
				(locale === "pl" ? "/pl" : "") + "/user/artist/portfolio",
			],
		}),
		defaultPendingMinMs: 0,
	});
	const client = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	clients.push(client);
	render(
		<QueryClientProvider client={client}>
			<I18nextProvider i18n={i18n}>
				<RouterProvider router={router as never} />
			</I18nextProvider>
		</QueryClientProvider>,
	);
	await screen.findByRole("heading", { name: "Sketches" });
	return router;
}
async function menu(locale = "en") {
	const trigger = screen.getByRole("button", {
		name:
			locale === "pl"
				? "Zarządzaj folderem: Sketches"
				: "Manage folder: Sketches",
	});
	expect(trigger.closest("a")).toBeNull();
	fireEvent.keyDown(trigger, { key: "ArrowDown" });
	return screen.findByRole("menu");
}

describe("folder card management", () => {
	it("renames the selected folder without entering it", async () => {
		const router = await app();
		fireEvent.click(
			within(await menu()).getByRole("menuitem", { name: "Edit folder" }),
		);
		const dialog = await screen.findByRole("dialog", { name: "Edit folder" });
		expect(router.state.location.pathname).toBe("/user/artist/portfolio");
		const name = within(dialog).getByRole("textbox", {
			name: /Folder name/,
		}) as HTMLInputElement;
		expect(name.value).toBe("Sketches");
		fireEvent.change(name, { target: { value: "  Studies  " } });
		fireEvent.click(
			within(dialog).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() =>
			expect(state.rename).toHaveBeenCalledWith(
				{
					catalogId: "folder-2",
					data: { name: "Studies", description: "Work in progress" },
				},
				expect.anything(),
			),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(state.remove).not.toHaveBeenCalled();
	});

	it("previews, cancels, and saves a local icon for the selected folder", async () => {
		await app();
		const card = screen.getByRole("group", { name: "Sketches" });
		const other = screen.getByRole("group", { name: "Illustrations" });
		async function edit() {
			fireEvent.click(
				within(await menu()).getByRole("menuitem", { name: "Edit folder" }),
			);
			return screen.findByRole("dialog", { name: "Edit folder" });
		}

		let dialog = await edit();
		fireEvent.click(within(dialog).getByRole("radio", { name: "Star" }));
		expect(dialog.querySelector('[data-folder-icon="star"]')).not.toBeNull();
		expect(card.querySelector('[data-folder-icon="folder"]')).not.toBeNull();
		fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

		dialog = await edit();
		expect(
			within(dialog).getByRole("radio", { name: "Folder", checked: true }),
		).toBeDefined();
		fireEvent.click(within(dialog).getByRole("radio", { name: "Heart" }));
		fireEvent.click(
			within(dialog).getByRole("button", { name: "Save changes" }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(card.querySelector('[data-folder-icon="heart"]')).not.toBeNull();
		expect(other.querySelector('[data-folder-icon="folder"]')).not.toBeNull();
		expect(state.rename).not.toHaveBeenCalled();
		expect(window.localStorage.getItem("familiar:folder-icon:folder-2")).toBe(
			"heart",
		);
	});

	it("previews a hue, saves it with a legacy icon, and restores the default color", async () => {
		const key = "familiar:folder-icon:folder-2";
		window.localStorage.setItem(key, "star");
		await app();
		const card = screen.getByRole("group", { name: "Sketches" });
		const editColor = async () => {
			fireEvent.click(within(await menu()).getByRole("menuitem", { name: "Edit folder" }));
			const dialog = await screen.findByRole("dialog", { name: "Edit folder" });
			return { dialog, slider: within(dialog).getByRole("slider", { name: "Folder color" }) };
		};
		const { dialog, slider } = await editColor();
		expect(within(dialog).queryByRole("tab", { name: "Wheel" })).toBeNull();
		const previewIcon = dialog.querySelector('[data-folder-icon="star"]')!;
		const savedIcon = card.querySelector('[data-folder-icon="star"]')!;
		const initialInk = getComputedStyle(savedIcon).color;
		let lastInk = initialInk;
		fireEvent.change(slider, { target: { value: "360" } });
		expect((slider as HTMLInputElement).value).toBe("360");
		for (const hue of ["285", "286", "210"]) {
			fireEvent.change(slider, { target: { value: hue } });
			expect(within(dialog).queryByText(/^#[\da-f]{6}$/i)).toBeNull();
			const hex = parseColor(`hsl(${hue}, 75%, 50%)`).toString("hex");
			const { avatarForegroundStyle } = getUserAccentStylesFromHex(hex);
			const swatch = document.createElement("span");
			swatch.style.color = String(avatarForegroundStyle.color);
			expect(getComputedStyle(previewIcon).color).toBe(swatch.style.color);
			expect(getComputedStyle(previewIcon).color).not.toBe(lastInk);
			expect(getComputedStyle(savedIcon).color).toBe(initialInk);
			lastInk = swatch.style.color;
		}
		expect(window.localStorage.getItem(key)).toBe("star");
		fireEvent.click(await screen.findByRole("button", { name: "Save changes" }));
		await waitFor(() => expect(window.localStorage.getItem(key)).toMatch(/^star:#[\da-f]{6}$/i));
		expect(getComputedStyle(savedIcon).color).toBe(lastInk);
		const reopened = await editColor();
		expect(Number((reopened.slider as HTMLInputElement).value)).toBeCloseTo(210, 0);
		fireEvent.click(screen.getByRole("button", { name: "Use default color" }));
		fireEvent.click(await screen.findByRole("button", { name: "Save changes" }));
		await waitFor(() => expect(window.localStorage.getItem(key)).toBe("star"));
		expect(getComputedStyle(savedIcon).color).toBe(initialInk);
		expect(state.rename).not.toHaveBeenCalled();
	});

	it("keeps accent saturation and layer lightness stable across adjacent hues", () => {
		function tones(hex: string) {
			const { coverBgStyle, avatarBgStyle, avatarForegroundStyle } = getUserAccentStylesFromHex(hex);
			return [coverBgStyle.backgroundColor, avatarBgStyle.backgroundColor, avatarForegroundStyle.color]
				.map((color) => parseColor(color).toFormat("hsl"));
		}

		// Moving one degree between these purples used to switch the whole folder to a darker shade.
		const baseline = tones("#AF20DF").map((tone) => tone.getChannelValue("lightness"));
		expect(baseline[0]).toBeGreaterThan(baseline[1]);
		expect(baseline[1]).toBeGreaterThan(baseline[2]);
		for (const hex of ["#AF20DF", "#B320DF", "#20DF80", "#A29AAB", "#888"]) {
			const source = parseColor(hex).toFormat("hsl");
			const shades = tones(hex);
			expect(shades.map((tone) => tone.getChannelValue("lightness"))).toEqual(baseline);
			for (const tone of shades) {
				expect(tone.getChannelValue("hue")).toBeCloseTo(source.getChannelValue("hue"), 1);
				expect(tone.getChannelValue("saturation")).toBeCloseTo(source.getChannelValue("saturation"), 1);
			}
		}
	});

	it.each(["en", "pl"])(
		"confirms deletion of the selected card and supports cancellation in %s",
		async (locale) => {
			const router = await app(true, locale);
			fireEvent.click(
				within(await menu(locale)).getByRole("menuitem", {
					name: locale === "pl" ? "Usuń folder" : "Delete folder",
				}),
			);
			let dialog = await screen.findByRole("alertdialog");
			expect(within(dialog).getByText("Sketches")).toBeDefined();
			expect(state.remove).not.toHaveBeenCalled();
			fireEvent.click(
				within(dialog).getByRole("button", {
					name: locale === "pl" ? "Anuluj" : "Cancel",
				}),
			);
			await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
			expect(state.remove).not.toHaveBeenCalled();
			fireEvent.click(
				within(await menu(locale)).getByRole("menuitem", {
					name: locale === "pl" ? "Usuń folder" : "Delete folder",
				}),
			);
			dialog = await screen.findByRole("alertdialog");
			fireEvent.click(
				within(dialog).getByRole("button", {
					name: locale === "pl" ? "Usuń" : "Delete",
				}),
			);
			await waitFor(() =>
				expect(state.remove).toHaveBeenCalledWith(
					"folder-2",
					expect.anything(),
				),
			);
			await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
			expect(router.state.location.pathname).toBe(
				(locale === "pl" ? "/pl" : "") + "/user/artist/portfolio",
			);
		},
	);

	it("retains a failed deletion for retry and disables repeated submits while pending", async () => {
		state.remove.mockRejectedValueOnce(new Error("unavailable"));
		let finish!: () => void;
		state.remove.mockImplementationOnce(
			() =>
				new Promise<void>((resolve) => {
					finish = resolve;
				}),
		);
		await app();
		fireEvent.click(
			within(await menu()).getByRole("menuitem", { name: "Delete folder" }),
		);
		const dialog = await screen.findByRole("alertdialog");
		fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
		await screen.findByRole("alert");
		fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
		const pending = (await within(dialog).findByRole("button", {
			name: "Deleting...",
		})) as HTMLButtonElement;
		expect(pending.disabled).toBe(true);
		expect(
			(
				within(dialog).getByRole("button", {
					name: "Cancel",
				}) as HTMLButtonElement
			).disabled,
		).toBe(true);
		fireEvent.click(pending);
		expect(state.remove).toHaveBeenCalledTimes(2);
		finish();
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
	});

	it("hides management controls for visitors while ordinary folder links still work", async () => {
		const router = await app(false);
		expect(screen.queryByRole("button", { name: /Manage folder/ })).toBeNull();
		const folder = screen.getByRole("group", { name: "Sketches" });
		fireEvent.click(within(folder).getByRole("link"));
		await screen.findByRole("heading", { name: "Opened folder" });
		expect(router.state.location.pathname).toContain("folder/folder-2");
	});
});
