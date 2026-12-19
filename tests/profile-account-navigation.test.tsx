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
import { I18nextProvider } from "react-i18next";
import type { TUserResponse } from "@/types/user";
import { TRoles } from "@/types/user/roles";
import i18n, { localizePath, resolveLocale, syncLanguage } from "@/lib/i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/providers/theme";

const state = vi.hoisted(() => ({
	user: null as TUserResponse | null,
	pending: false,
	compact: true,
	logout: vi.fn(),
}));
vi.mock("@/providers/auth", () => ({
	useAuth: () => ({
		user: state.user,
		isPending: state.pending,
		logout: state.logout,
	}),
}));
const notifications = vi.hoisted(() => ({
	getUnread: vi.fn(),
	getInbox: vi.fn(),
	readAllNotifications: vi.fn(),
}));
vi.mock("@/api/notifications", () => notifications);
vi.mock("@/hooks/ui/use-mobile", () => ({
	useIsMobile: () => state.compact,
	useIsTablet: () => state.compact,
}));
vi.mock("@/components/layout/profile/avatar", () => ({
	default: ({ user }: { user: TUserResponse }) => (
		<img alt={user.displayName} src="/avatar.png" />
	),
}));
vi.mock("@/hooks/chat/use-chat", async (importOriginal) => ({
	...await importOriginal<typeof import("@/hooks/chat/use-chat")>(),
	useGetChatConversations: () => ({ data: { pages: [{ content: [{
		id: "chat-1", otherParticipant: { userId: "other", username: "artist", displayName: "Artist", avatarPath: null },
		commissionRequestId: null, createdAt: "2026-01-01", lastMessageAt: "2026-01-02", lastMessagePreview: "Hello", unreadCount: 0,
	}] }] }, hasNextPage: false, error: null, isLoading: false }),
	useGetChatMessages: () => ({ messagesData: { content: [] }, isLoading: false, error: null }),
}));
import Header from "@/components/layout/header";
import { Route as NotificationsRoute } from "@/routes/{-$locale}/_chat/notifications";
import { Route as DashboardIndexRoute } from "@/routes/{-$locale}/dashboard/index";

async function renderNavigation(locale = "pl", path = "/pl/user/hasira") {
	await syncLanguage(locale);
	window.history.replaceState({}, "", path);
	document.documentElement.lang = locale;
	const root = createRootRoute({
		component: () => (
			<ThemeProvider>
				<Header />
				<Outlet />
			</ThemeProvider>
		),
	});
	const page = createRoute({
		getParentRoute: () => root,
		path: "$",
		component: () => <h1>Page content</h1>,
	});
	const router = createRouter({
		routeTree: root.addChildren([
			NotificationsRoute.update({
				getParentRoute: () => root,
				path: "/{-$locale}/notifications",
			} as never),
			DashboardIndexRoute.update({
				getParentRoute: () => root,
				path: "/{-$locale}/dashboard",
			} as never),
			page,
		]),
		history: createMemoryHistory({ initialEntries: [path] }),
		defaultPendingMinMs: 0,
	});
	render(
		<I18nextProvider i18n={i18n}>
			<QueryClientProvider client={new QueryClient()}><RouterProvider router={router as never} /></QueryClientProvider>
		</I18nextProvider>,
	);
	await screen.findByRole("heading", { name: "Page content" });
	return {
		router,
		navigation: screen.getByRole("navigation", {
			name: locale === "pl" ? "Nawigacja konta" : "Account navigation",
		}),
	};
}

beforeEach(() => {
	notifications.getUnread.mockReset().mockResolvedValue({ unreadCount: 0 });
	notifications.getInbox.mockReset().mockResolvedValue({ content: [], number: 0, last: true });
	notifications.readAllNotifications.mockReset().mockResolvedValue(undefined);
	vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
	state.user = {
		userId: "me",
		username: "hasira",
		displayName: "Hasira",
		pronouns: null,
		bio: null,
		avatarPath: null,
		coverPath: null,
		accentColor: null,
		isVerified: false,
		isPremium: false,
		roles: [TRoles.Artist],
		socials: [],
		createdAt: "2026-10-26",
	};
	state.pending = false;
	state.compact = true;
	localStorage.clear();
	window.scrollTo = vi.fn();
	window.matchMedia = vi.fn().mockImplementation(() => ({
		matches: false,
		addListener: vi.fn(),
		removeListener: vi.fn(),
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
		dispatchEvent: vi.fn(),
	}));
});
afterEach(async () => {
	cleanup();
	vi.unstubAllGlobals();
	localStorage.clear();
	await syncLanguage("en");
	document.documentElement.lang = "en";
});

describe("mobile account dock", () => {
	it.each([true, false])("asks before logging out from the account menu (compact=%s)", async (compact) => {
		state.logout.mockClear();
		state.compact = compact;
		const { navigation } = await renderNavigation("en", "/user/hasira");
		const openPrompt = async () => {
			const trigger = within(navigation).getByRole("button", { name: "Hasira" });
			if (compact) fireEvent.click(trigger);
			else fireEvent.keyDown(trigger, { key: "ArrowDown" });
			fireEvent.click(await screen.findByRole(compact ? "button" : "menuitem", { name: "Logout" }));
			return screen.findByRole("alertdialog", { name: "Log out of Familiar?" });
		};
		const prompt = await openPrompt();
		fireEvent.click(within(prompt).getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
		expect(state.logout).not.toHaveBeenCalled();
		fireEvent.click(within(await openPrompt()).getByRole("button", { name: "Logout" }));
		await waitFor(() => expect(state.logout).toHaveBeenCalledOnce());
	});

	it.each([TRoles.Admin, TRoles.Artist, TRoles.Moderator, TRoles.User])(
		"only exposes administration to the admin role: %s",
		async (role) => {
			state.user!.roles = [role];
			const { navigation } = await renderNavigation();
			fireEvent.click(
				within(navigation).getByRole("button", { name: "Hasira" }),
			);
			const drawer = await screen.findByRole("dialog");
			const link = within(drawer).queryByRole("link", {
				name: "Panel administratora",
			});
			if (role === TRoles.Admin)
				expect(link?.getAttribute("href")).toBe("/pl/admin");
			else expect(link).toBeNull();
		},
	);
	it("opens the full localized feed from the bell and refreshes new activity", async () => {
		const { router, navigation } = await renderNavigation();
		fireEvent.click(within(navigation).getByRole("button", { name: "Powiadomienia (0)" }));
		const popup = await screen.findByRole("dialog", { name: "Powiadomienia" });
		await within(popup).findByText("Jesteś na bieżąco.");
		const link = within(popup).getByRole("link", { name: "Zobacz wszystkie powiadomienia" });
		expect(link.getAttribute("href")).toBe("/pl/notifications");
		fireEvent.click(link);
		await screen.findByRole("heading", { name: "Powiadomienia", level: 1 });
		expect(router.state.location.pathname).toBe("/pl/notifications");
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(within(navigation).getByRole("link", { name: "Powiadomienia (0)" }).getAttribute("aria-current")).toBe("page");
		await screen.findByText("Jesteś na bieżąco.");
		expect(notifications.readAllNotifications).not.toHaveBeenCalled();
		notifications.getInbox.mockResolvedValue({
			content: [{
				id: "notice", type: "NEW_MESSAGE", actorUserIds: [],
				targetType: "CONVERSATION", targetId: "thread", createdAt: new Date().toISOString(),
			}],
			number: 0, last: true,
		});
		fireEvent.click(screen.getByRole("button", { name: "Odśwież powiadomienia" }));
		const message = await screen.findByRole("link", { name: /Nowa wiadomość/ });
		expect(message.getAttribute("href")).toBe("/pl/chat/conversation/thread");
		await waitFor(() => expect(notifications.readAllNotifications).toHaveBeenCalledTimes(1));
		fireEvent.click(screen.getByRole("button", { name: "Obserwacje" }));
		expect(screen.queryByRole("listitem")).toBeNull();
		fireEvent.click(screen.getByRole("button", { name: "Wszystkie" }));
		expect(screen.getByRole("link", { name: /Nowa wiadomość/ })).toBeTruthy();
		expect(notifications.readAllNotifications).toHaveBeenCalledTimes(1);

		// An immediate refresh can return unchanged rows, including their unread state.
		fireEvent.click(screen.getByRole("button", { name: "Odśwież powiadomienia" }));
		await waitFor(() => expect(notifications.readAllNotifications).toHaveBeenCalledTimes(2));
	});

	it("keeps the notifications page private when signed out", async () => {
		state.user = null;
		const { router } = await renderNavigation("en", "/");
		await act(() => router.navigate({
			to: "/{-$locale}/notifications",
			params: { locale: undefined },
		}));
		await screen.findByText("Sign in to see your notifications.");
		expect(screen.getAllByRole("link").some((link) => link.getAttribute("href") === "/auth/login")).toBe(true);
		expect(notifications.getInbox).not.toHaveBeenCalled();
		expect(notifications.getUnread).not.toHaveBeenCalled();
		expect(notifications.readAllNotifications).not.toHaveBeenCalled();
	});

	it("keeps one set of artist controls without a top hamburger, with localized chat navigation", async () => {
		const { router, navigation } = await renderNavigation();
		expect(
			screen.getAllByRole("navigation", { name: "Nawigacja konta" }),
		).toHaveLength(1);
		expect(
			screen.queryByRole("button", { name: "Otwórz nawigację" }),
		).toBeNull();
		const chat = within(navigation).getByRole("button", { name: "Wiadomości" });
		await act(async () => {
			fireEvent.click(chat);
			await vi.dynamicImportSettled();
		});
		const popup = await screen.findByRole("dialog");
		const thread = await within(popup).findByRole("button", { name: /Artist,/ });
		fireEvent.click(thread);
		expect(router.state.location.pathname).toBe("/pl/user/hasira");
		await waitFor(() => expect(within(popup).getByRole("link", { name: "Otwórz pełny czat" }).getAttribute("href")).toBe("/pl/chat/conversation/chat-1"));
		fireEvent.click(within(popup).getByRole("button", { name: i18n.t("ui.back") }));
		const expand = await within(popup).findByRole("link", { name: "Otwórz pełny czat" });
		expect(expand.getAttribute("href")).toBe("/pl/chat");
		expect(expand.getAttribute("title")).toBe("Otwórz pełny czat");
		expect(expand.textContent).toBe("");
		expect(expand.querySelector("svg")).toBeTruthy();
		fireEvent.click(expand);
		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/pl/chat"),
		);
		expect(
			within(navigation)
				.getByRole("link", { name: "Wiadomości" })
				.getAttribute("aria-current"),
		).toBe("page");
	});

	it("dismisses the open thread when the desktop account menu takes over", async () => {
		state.compact = false;
		const { navigation } = await renderNavigation();
		const chat = within(navigation).getByRole("button", { name: "Wiadomości" });
		await act(async () => {
			fireEvent.click(chat);
			await vi.dynamicImportSettled();
		});
		const inbox = await screen.findByRole("dialog");
		fireEvent.click(await within(inbox).findByRole("button", { name: /Artist,/ }));
		const expand = await within(inbox).findByRole("link", { name: "Otwórz pełny czat" });
		expect(expand.textContent).toBe("");
		await waitFor(() => expect(expand.getAttribute("href")).toContain("/conversation/chat-1"));
		const account = within(navigation).getByRole("button", { name: "Hasira" });
		fireEvent.pointerDown(account, { button: 0, ctrlKey: false, pointerType: "mouse" });
		await screen.findByRole("menu");
		await waitFor(() => expect(inbox.isConnected).toBe(false));
		expect(chat.getAttribute("aria-expanded")).toBe("false");
		expect(account.getAttribute("aria-expanded")).toBe("true");
	});

	it.each([
		["Strona główna", "/pl"],
		["Historia zmian", "/pl/release-notes"],
		["Zapytania", "/pl/my-requests"],
		["Oferty", "/pl/dashboard/services"],
		["Formularze", "/pl/dashboard/forms_templates"],
	])(
		"opens %s from the avatar menu and closes the drawer",
		async (label, path) => {
			const { router, navigation } = await renderNavigation();
			fireEvent.click(
				within(navigation).getByRole("button", { name: "Hasira" }),
			);
			const drawer = await screen.findByRole("dialog");
			expect(
				within(drawer).getByRole("link", { name: "Strona główna" }),
			).toBeDefined();
			expect(within(drawer).queryByRole("link", { name: "Sklep" })).toBeNull();
			expect(within(drawer).queryByRole("link", { name: "Plan rozwoju" })).toBeNull();
			fireEvent.click(within(drawer).getByRole("link", { name: label }));
			await waitFor(() => expect(router.state.location.pathname).toBe(path));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(document.body.style.pointerEvents).not.toBe("none");
		},
	);

	it("keeps Home and authentication available without Shop in the guest dock menu", async () => {
		state.user = null;
		const { router, navigation } = await renderNavigation();
		fireEvent.click(
			within(navigation).getByRole("button", { name: "Nawigacja konta" }),
		);
		const drawer = await screen.findByRole("dialog");
		expect(within(drawer).getByRole("link", { name: "Zaloguj" })).toBeDefined();
		expect(
			within(drawer).getByRole("link", { name: "Zarejestruj" }),
		).toBeDefined();
		expect(
			within(drawer).getByRole("link", { name: "Strona główna" }),
		).toBeDefined();
		expect(within(drawer).queryByRole("link", { name: "Sklep" })).toBeNull();
		fireEvent.click(within(drawer).getByRole("link", { name: "Zaloguj" }));
		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/pl/auth/login"),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	});

	it("opens the localized artist dashboard and marks it active", async () => {
		const { router, navigation } = await renderNavigation();
		fireEvent.click(
			within(navigation).getByRole("link", { name: "Panel artysty" }),
		);
		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/pl/dashboard"),
		);
		expect(
			within(navigation)
				.getByRole("link", { name: "Panel artysty" })
				.getAttribute("aria-current"),
		).toBe("page");
	});

	it("opens account settings from the dock avatar and releases the drawer", async () => {
		const { router, navigation } = await renderNavigation();
		fireEvent.click(within(navigation).getByRole("button", { name: "Hasira" }));
		const drawer = await screen.findByRole("dialog");
		fireEvent.click(within(drawer).getByRole("button", { name: /Ustawienia/ }));
		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/pl/settings/profile"),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(document.body.style.pointerEvents).not.toBe("none");
	});

	it("keeps chat and the avatar available for clients without an artist dashboard", async () => {
		state.user!.roles = [TRoles.User];
		const { navigation } = await renderNavigation("en", "/user/hasira");
		expect(
			within(navigation).getByRole("button", { name: "Messages" }),
		).toBeDefined();
		expect(
			within(navigation).getByRole("button", { name: "Hasira" }),
		).toBeDefined();
		expect(
			within(navigation).queryByRole("link", { name: "Dashboard" }),
		).toBeNull();
		expect(
			screen.queryByRole("button", { name: "Add to portfolio" }),
		).toBeNull();
	});

	it.each([false, true])(
		"offers guests login without chat on mobile=%s",
		async (compact) => {
			state.compact = compact;
			state.user = null;
			const { navigation } = await renderNavigation();
			expect(
				within(navigation).queryByRole("button", { name: "Wiadomości" }),
			).toBeNull();
			expect(
				screen.queryByRole("button", { name: "Dodaj do portfolio" }),
			).toBeNull();
			expect(
				within(navigation)
					.getByRole("link", { name: "Zaloguj" })
					.getAttribute("href"),
			).toBe("/pl/auth/login");
			expect(
				within(navigation)
					.getByRole("link", { name: "Zarejestruj" })
					.getAttribute("href"),
			).toBe("/pl/auth/register");
		},
	);

	it("shows a loading state before account information is ready", async () => {
		state.user = null;
		state.pending = true;
		const { navigation } = await renderNavigation();
		expect(navigation.getAttribute("aria-busy")).toBe("true");
		expect(
			within(navigation).queryByRole("button", { name: "Wiadomości" }),
		).toBeNull();
		expect(
			within(navigation).queryByRole("link", { name: "Zaloguj" }),
		).toBeNull();
	});

	it.each([false, true])(
		"offers desktop appearance choices to guests=%s",
		async (guest) => {
			state.compact = false;
			if (guest) state.user = null;
			const { navigation } = await renderNavigation("en", "/user/hasira");
			fireEvent.keyDown(
				within(navigation).getByRole("button", {
					name: guest ? "Account navigation" : "Hasira",
				}),
				{ key: "ArrowDown" },
			);
			const appearance = await screen.findByRole("menuitem", {
				name: /^Appearance/,
			});
			if (guest)
				expect(screen.queryByRole("menuitem", { name: "Logout" })).toBeNull();
			fireEvent.keyDown(appearance, { key: "ArrowRight" });
			expect(
				await screen.findByRole("menuitemradio", { name: "OLED" }),
			).toBeDefined();
			fireEvent.click(screen.getByRole("menuitemradio", { name: "Dark" }));
			await waitFor(() =>
				expect(localStorage.getItem("familiar-theme")).toBe("dark"),
			);
			expect(document.documentElement.classList.contains("dark")).toBe(true);
			await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
		},
	);

	it("keeps mobile theme selection in the account sheet", async () => {
		const { navigation } = await renderNavigation();
		fireEvent.click(within(navigation).getByRole("button", { name: "Hasira" }));
		const drawer = await screen.findByRole("dialog");
		fireEvent.click(within(drawer).getByText("Wygląd"));
		fireEvent.click(within(drawer).getByRole("radio", { name: "Ciemny" }));
		await waitFor(() =>
			expect(localStorage.getItem("familiar-theme")).toBe("dark"),
		);
		expect(
			within(drawer)
				.getByRole("radio", { name: "Ciemny" })
				.getAttribute("aria-checked"),
		).toBe("true");
		expect(screen.getByRole("dialog")).toBe(drawer);
	});

	it.each([false, true])(
		"searches flagged languages and preserves the URL on mobile=%s",
		async (compact) => {
			state.compact = compact;
			state.user = null;
			const { router, navigation } = await renderNavigation(
				"en",
				"/user/hasira?settings=profile#portfolio",
			);
			const trigger = within(navigation).getByRole("button", {
				name: "Account navigation",
			});
			if (compact) {
				fireEvent.click(trigger);
				const drawer = await screen.findByRole("dialog");
				const languageLabel = within(drawer).getByText("Language");
				expect(languageLabel.closest("summary")?.textContent).toContain(
					"English (US)",
				);
				fireEvent.click(languageLabel);
			} else {
				fireEvent.keyDown(trigger, { key: "ArrowDown" });
				const language = await screen.findByRole("menuitem", { name: /^Language/ });
				expect(within(language).getByText("English (US)")).toBeDefined();
				fireEvent.keyDown(language, { key: "ArrowRight" });
			}
			const role = compact ? "radio" : "menuitemradio";
			const english = await screen.findByRole(role, {
				name: "English (US)",
			});
			expect(english.getAttribute("aria-checked")).toBe("true");
			expect(
				within(english.closest("label") ?? english)
					.getByAltText("")
					.getAttribute("src"),
			).toBe("/assets/twemoji/us.svg");
			let search = await screen.findByRole("textbox", {
				name: "Search languages",
			});
			if (!compact) {
				await waitFor(() => expect(document.activeElement).toBe(search));
				fireEvent.keyDown(search, { key: "Escape" });
				await waitFor(() =>
					expect(
						screen.queryByRole("textbox", { name: "Search languages" }),
					).toBeNull(),
				);
				fireEvent.keyDown(trigger, { key: "ArrowDown" });
				fireEvent.keyDown(
					await screen.findByRole("menuitem", { name: /^Language/ }),
					{ key: "ArrowRight" },
				);
				search = await screen.findByRole("textbox", {
					name: "Search languages",
				});
			}
			fireEvent.change(search, { target: { value: "unavailable language" } });
			expect(screen.getByRole("status").textContent).toBe("No language found");
			expect(screen.queryByRole(role, { name: "English (US)" })).toBeNull();
			fireEvent.change(search, { target: { value: "pl" } });
			expect(screen.getByRole(role, { name: "Polski" })).toBeDefined();
			fireEvent.change(search, { target: { value: "Polish" } });
			const polish = screen.getByRole(role, { name: "Polski" });
			expect(
				within(polish.closest("label") ?? polish)
					.getByAltText("")
					.getAttribute("src"),
			).toBe("/assets/twemoji/pl.svg");
			if (compact) fireEvent.click(polish);
			else {
				fireEvent.keyDown(search, { key: "ArrowDown" });
				expect(document.activeElement).toBe(polish);
				fireEvent.keyDown(polish, { key: "Enter" });
			}
			await waitFor(() =>
				expect(router.state.location.pathname).toBe("/pl/user/hasira"),
			);
			expect(router.state.location.searchStr).toContain("settings=profile");
			expect(router.state.location.hash).toBe("portfolio");
			expect(i18n.language).toBe("pl");
			await waitFor(() =>
				expect(screen.queryByRole(compact ? "dialog" : "menu")).toBeNull(),
			);
			expect(document.body.style.pointerEvents).not.toBe("none");
		},
	);

	it("selects British English without changing the route, search, or anchor", async () => {
		state.compact = false;
		state.user = null;
		const { router, navigation } = await renderNavigation(
			"en",
			"/user/hasira?settings=profile#portfolio",
		);
		const trigger = within(navigation).getByRole("button", {
			name: "Account navigation",
		});
		fireEvent.keyDown(trigger, { key: "ArrowDown" });
		fireEvent.keyDown(
			await screen.findByRole("menuitem", { name: /^Language/ }),
			{ key: "ArrowRight" },
		);
		const search = await screen.findByRole("textbox", { name: "Search languages" });
		fireEvent.change(search, { target: { value: "UK" } });
		const british = screen.getByRole("menuitemradio", {
			name: "English (GB)",
		});
		expect(british.getAttribute("aria-checked")).toBe("false");
		expect(within(british).getByAltText("").getAttribute("src")).toBe(
			"/assets/twemoji/gb.svg",
		);
		expect(screen.getAllByRole("menuitemradio")).toEqual([british]);
		fireEvent.keyDown(search, { key: "Enter" });

		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/en-gb/user/hasira"),
		);
		expect(router.state.location.searchStr).toContain("settings=profile");
		expect(router.state.location.hash).toBe("portfolio");
		expect(i18n.language).toBe("en-GB");
		expect(document.documentElement.lang).toBe("en-GB");
		expect(i18n.t("accessibility.color_default")).toBe("Standard colours");
		expect(resolveLocale("en-US")).toBe("en");
		expect(localizePath("/en-gb/user/hasira", "en-US")).toBe("/user/hasira");
		await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
		fireEvent.keyDown(trigger, { key: "ArrowDown" });
		const language = await screen.findByRole("menuitem", { name: /^Language/ });
		expect(within(language).getByText("English (GB)")).toBeDefined();
	});
});
