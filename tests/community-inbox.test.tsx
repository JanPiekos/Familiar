import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	render,
	renderHook,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { createInstance } from "i18next";
import type { ComponentProps } from "react";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QuickChat } from "@/components/layout/chat/quick-chat";
import { usePostConversationRead } from "@/hooks/chat/use-chat";
import { CommunityInbox } from "@/components/layout/community-inbox";
import en from "@/i18n/en";
import { groupNotifications } from "@/lib/notification-groups";
import pl from "@/i18n/pl";

vi.mock("@/providers/auth", () => ({ useAuth: () => ({ user: viewer }) }));
vi.mock("@/lib/supabase", () => ({ getAccessToken: async () => "local-test" }));
vi.mock("@tanstack/react-router", () => ({
	Link: ({ to, ...props }: ComponentProps<"a"> & { to: string }) => (
		<a href={to} {...props} />
	),
}));
const device = vi.hoisted(() => ({ compact: false }));
vi.mock("@/hooks/ui/use-mobile", () => ({ useIsTablet: () => device.compact }));
const client = new QueryClient({
	defaultOptions: { queries: { retry: false } },
});
const request = vi.fn();
const event = {
	id: "follow",
	type: "FOLLOW",
	targetType: "USER",
	targetId: "fox",
	actorUserIds: ["fox"],
	createdAt: "2026-01-21T11:00:00Z",
	readAt: null,
};
const actor = {
	userId: "fox",
	displayName: "Fennec",
	username: "fox",
	roles: [],
};
const viewer = { userId: "viewer", username: "ki", displayName: "Kiro" };
function page(content: unknown[], number = 0, last = true) {
	return Response.json({
		content,
		number,
		last,
		totalElements: content.length,
	});
}

beforeEach(() => {
	device.compact = false;
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	);
	vi.stubEnv("VITE_API_URL", "https://local.test/api/v1");
	vi.stubGlobal("fetch", request);
	request.mockReset().mockImplementation(async (url: string) => {
		if (url.endsWith("unread-count")) return Response.json({ unreadCount: 2 });
		if (url.includes("/users/id/fox")) return Response.json(actor);
		if (url.endsWith("/users/fox/relationship"))
			return Response.json({ following: true });
		if (url.endsWith("/read") || url.endsWith("/read-all"))
			return new Response(null, { status: 204 });
		if (url.endsWith("page=1"))
			return page(
				[
					{
						...event,
						id: "system",
						targetType: "COMMISSION_REQUEST",
						type: "COMMISSION_ALERT",
						subtype: "COMMISSION_ACCEPTED",
						actorUserIds: [],
						readAt: event.createdAt,
					},
				],
				1,
			);
		return page(
			[
				event,
				{
					...event,
					id: "like",
					type: "LIKE",
					targetType: "POST",
					targetId: "work",
				},
			],
			0,
			false,
		);
	});
});
afterEach(() => {
	cleanup();
	client.clear();
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
});

async function renderControls(
	language = "en",
	chat?: ComponentProps<typeof QuickChat>,
) {
	const i18n = createInstance();
	await i18n.init({
		lng: language,
		resources: { en: { translation: en }, pl: { translation: pl } },
	});
	render(
		<I18nextProvider i18n={i18n}>
			<QueryClientProvider client={client}>
				<CommunityInbox viewer={viewer} />
				{chat && <QuickChat {...chat} />}
			</QueryClientProvider>
		</I18nextProvider>,
	);
	return i18n;
}

async function openInbox(language = "en", unread = 2) {
	const i18n = await renderControls(language);
	const title = i18n.t("community.inbox");
	const bell = await screen.findByRole("button", {
		name: `${title} (${unread})`,
	});
	expect(request).toHaveBeenCalledTimes(1);
	fireEvent.click(bell);
	const dialog = await screen.findByRole("dialog", { name: title });
	return within(dialog);
}

it("shows independent unread totals with both popovers closed and refreshes after a chat read", async () => {
	let read = false;
	request.mockImplementation(async (url: string, init?: RequestInit) => {
		if (url.endsWith("/unread-count")) return Response.json({ unreadCount: 2 });
		if (url.endsWith("/direct/read") && init?.method === "POST") {
			read = true;
			return new Response(null, { status: 204 });
		}
		const first = new URL(url).searchParams.get("page") === "0";
		return Response.json({
			content: first
				? [
						{ id: "direct", unreadCount: read ? 0 : 3 },
						{ id: "order", commissionRequestId: "job", unreadCount: 1 },
						{ id: "request", messageRequest: "RECEIVED", unreadCount: 7 },
					]
				: [
						{ id: "order", unreadCount: 1 },
						{ id: "old", unreadCount: 4 },
					],
			totalPages: 2,
			number: first ? 0 : 1,
			last: !first,
		});
	});
	await renderControls("en", { viewerId: viewer.userId });
	const messages = await screen.findByRole("button", { name: "Messages (8)" });
	const bell = screen.getByRole("button", { name: "Notifications (2)" });
	expect(messages.textContent).toBe("8");
	expect(bell.textContent).toBe("2");
	expect(screen.queryByRole("dialog")).toBeNull();
	expect(request).toHaveBeenCalledTimes(3);
	expect(request.mock.calls.some(([url]) => url.includes("/requests"))).toBe(
		false,
	);

	const { result } = renderHook(usePostConversationRead, {
		wrapper: ({ children }) => (
			<QueryClientProvider client={client}>{children}</QueryClientProvider>
		),
	});
	await act(() =>
		result.current.mutateAsync({
			conversationId: "direct",
			lastMessageId: "latest",
		}),
	);
	await waitFor(() => expect(messages.textContent).toBe("5"));
	expect(bell.textContent).toBe("2");
});

it("caps both badges and skips older pages when the chat total already exceeds the cap", async () => {
	request.mockImplementation(async (url: string) =>
		url.endsWith("/unread-count")
			? Response.json({ unreadCount: 120 })
			: Response.json({
					content: [{ id: "direct", unreadCount: 100 }],
					number: 0,
					totalPages: 3,
					last: false,
				}),
	);
	await renderControls("pl", { viewerId: viewer.userId, active: true });
	const link = await screen.findByRole("link", { name: "Wiadomości (99+)" });
	expect(link.getAttribute("aria-current")).toBe("page");
	expect(link.getAttribute("href")).toBe("/pl/chat");
	expect(screen.getAllByText("99+")).toHaveLength(2);
	expect(request).toHaveBeenCalledTimes(2);
});

it("hides empty counts and keeps the original chat label", async () => {
	request.mockImplementation(async (url: string) =>
		url.endsWith("/unread-count")
			? Response.json({ unreadCount: 0 })
			: page([]),
	);
	await renderControls("en", { viewerId: viewer.userId });
	await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
	expect(
		screen.getByRole("button", { name: "Notifications (0)" }).textContent,
	).toBe("");
	expect(screen.getByRole("button", { name: "Messages" }).textContent).toBe("");
});

it("searches loaded activity by handle and notification, including further pages", async () => {
	const panel = await openInbox();
	const input = panel.getByRole("textbox", { name: "Search notifications..." });
	expect(document.activeElement).toBe(input);
	await panel.findAllByText("Fennec");
	expect(
		panel.getByRole("button", { name: "All" }).getAttribute("aria-pressed"),
	).toBe("true");
	expect(
		request.mock.calls.filter(([url]) => url.endsWith("/users/id/fox")),
	).toHaveLength(1);
	fireEvent.change(input, { target: { value: "@FOX" } });
	expect(panel.getAllByRole("listitem")).toHaveLength(2);
	fireEvent.change(input, { target: { value: "liked" } });
	const link = within(panel.getByRole("listitem")).getByRole("link");
	expect(link.getAttribute("href")).toBe("/user/ki/portfolio/work");
	fireEvent.change(input, { target: { value: "commission" } });
	expect(panel.getByText("No results found.")).toBeTruthy();
	fireEvent.click(panel.getByRole("button", { name: "Load more" }));
	expect(await panel.findByText("Commission accepted")).toBeTruthy();
	expect(panel.queryByRole("button", { name: "Load more" })).toBeNull();
});

it("reads the inbox once on open and leaves later notifications unread until the next open", async () => {
	const panel = await openInbox();
	const reads = () =>
		request.mock.calls.filter(
			([url, init]) =>
				url.endsWith("/inbox/read-all") && init.method === "POST",
		);
	const bell = await screen.findByRole("button", { name: "Notifications (0)" });
	expect(reads()).toHaveLength(1);
	expect(
		panel.queryByRole("button", { name: /Mark (all )?as read/ }),
	).toBeNull();
	await panel.findAllByText("Fennec");
	await act(async () => {
		client.setQueryData(["notifications", viewer.userId, "unread"], {
			unreadCount: 1,
		});
	});
	fireEvent.click(panel.getByRole("button", { name: "Load more" }));
	await panel.findByText("Commission accepted");
	expect(bell.textContent).toBe("1");
	expect(reads()).toHaveLength(1);
	fireEvent.click(bell);
	await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	fireEvent.click(bell);
	await waitFor(() => expect(bell.textContent).toBe(""));
	expect(reads()).toHaveLength(2);
});

it("recognizes unread activity with a stale bell and uses the filled Chat icon without reading the conversation", async () => {
	request.mockImplementation(async (url: string) => {
		if (url.endsWith("/unread-count")) return Response.json({ unreadCount: 0 });
		if (url.includes("/chat/conversations"))
			return page([{ id: "direct", unreadCount: 3 }]);
		if (url.endsWith("/users/id/fox")) return Response.json(actor);
		if (url.endsWith("/read-all")) return new Response(null, { status: 204 });
		return page([
			{
				...event,
				type: "NEW_MESSAGE",
				targetType: "CONVERSATION",
				targetId: "direct",
			},
		]);
	});
	await renderControls("en", { viewerId: viewer.userId, active: true });
	const messages = await screen.findByRole("link", { name: "Messages (3)" });
	fireEvent.click(screen.getByRole("button", { name: "Notifications (0)" }));
	await screen.findByText("@fox");
	const link = screen.getByRole("link", { name: /New message/ });
	expect(link.getAttribute("href")).toBe("/chat/conversation/direct");
	const badge = link.querySelector('[data-slot="notification-badge"]');
	const chatPath = messages.querySelector("svg path")?.getAttribute("d");
	expect(chatPath).toBeTruthy();
	expect(badge?.querySelector("svg path")?.getAttribute("d")).toBe(chatPath);
	expect(request).toHaveBeenCalledWith(
		expect.stringContaining("/inbox/read-all"),
		expect.objectContaining({ method: "POST" }),
	);
	expect(request.mock.calls.some(([url]) => url.endsWith("/read"))).toBe(false);
	expect(messages.textContent).toBe("3");
});

it("keeps the bell count if marking read fails and retries on the next open", async () => {
	const original = request.getMockImplementation()!;
	let attempts = 0;
	request.mockImplementation(async (url: string, init?: RequestInit) => {
		if (url.endsWith("/read-all") && ++attempts === 1)
			return Response.json({}, { status: 503 });
		return original(url, init);
	});
	const panel = await openInbox();
	await panel.findAllByText("Fennec");
	await waitFor(() => expect(attempts).toBe(1));
	const bell = screen.getByRole("button", { name: "Notifications (2)" });
	fireEvent.click(bell);
	await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	fireEvent.click(bell);
	await waitFor(() => expect(bell.textContent).toBe(""));
	expect(attempts).toBe(2);
});

it("waits for the inbox to load before marking it as read", async () => {
	request
		.mockResolvedValueOnce(Response.json({ unreadCount: 2 }))
		.mockResolvedValueOnce(Response.json({}, { status: 503 }));
	const panel = await openInbox();
	const retry = await panel.findByRole("button", { name: "Try again" });
	expect(request).toHaveBeenCalledTimes(2);
	fireEvent.click(retry);
	await panel.findAllByText("Fennec");
	expect(
		await screen.findByRole("button", { name: "Notifications (0)" }),
	).toBeTruthy();
});

it("filters by event and only requests relationships when needed, keeping bookmarks out of the bell", async () => {
	const panel = await openInbox();
	await panel.findAllByText("Fennec");
	expect(panel.queryByText("Bookmarks")).toBeNull();
	const choose = (name: string) =>
		fireEvent.click(panel.getByRole("button", { name }));
	choose("Follows");
	expect(
		within(panel.getByRole("listitem")).getByRole("link").getAttribute("href"),
	).toBe("/user/fox/portfolio");
	choose("Post alerts");
	expect(
		within(panel.getByRole("listitem")).getByRole("link").getAttribute("href"),
	).toBe("/user/ki/portfolio/work");
	choose("Replies");
	expect(panel.getByText("No matching notifications")).toBeTruthy();
	const relationships = () =>
		request.mock.calls.filter(([url]) => url.endsWith("/relationship"));
	expect(relationships()).toHaveLength(0);
	choose("People I follow");
	await waitFor(() => expect(panel.getAllByRole("listitem")).toHaveLength(2));
	expect(relationships()).toHaveLength(1);
	expect(request.mock.calls.some(([url]) => url.includes("bookmarks"))).toBe(
		false,
	);
});

it("opens the full inbox from a single icon beside notification settings", async () => {
	const panel = await openInbox();
	const expand = panel.getByRole("link", { name: "View all notifications" });
	expect(expand.getAttribute("href")).toBe("/notifications");
	expect(expand.textContent).toBe("");
	expect(expand.querySelector("svg")).toBeTruthy();
	expect(
		panel.queryByRole("button", { name: "Expand notifications" }),
	).toBeNull();
	expect(
		panel.getByRole("button", { name: "Notification settings" }),
	).toBeTruthy();
});

it("badges a single person's avatar for follows and likes, including likes across posts", async () => {
	const like = { ...event, type: "LIKE", targetType: "POST" };
	request
		.mockResolvedValueOnce(Response.json({ unreadCount: 2 }))
		.mockResolvedValueOnce(
			page([
				event,
				{ ...like, id: "like1", targetId: "work1" },
				{ ...like, id: "like2", targetId: "work2" },
			]),
		);
	const panel = await openInbox();
	await panel.findAllByText("Fennec");
	const follow = panel.getByRole("link", { name: /followed you/ });
	const likes = panel.getByRole("button", { name: /liked 2 of your posts/ });
	for (const row of [follow, likes]) {
		expect(row.querySelector('[data-slot="avatar-group"]')).toBeNull();
		expect(row.querySelectorAll('[data-slot="avatar"]')).toHaveLength(1);
		expect(
			row.querySelector('[data-slot="notification-badge"] svg'),
		).toBeTruthy();
	}
});

it.each([2, 6])("shows a standalone icon for a stack of %i followers", async (count) => {
	const ids = ["fox", "otter", "kiwi", "hare", "jay", "lynx"].slice(0, count);
	request.mockImplementation(async (url: string) => {
		if (url.endsWith("/unread-count")) return Response.json({ unreadCount: 2 });
		if (url.endsWith("/read-all")) return new Response(null, { status: 204 });
		if (url.includes("/users/id/")) {
			const name = url.split("/").at(-1);
			return Response.json({
				...actor,
				userId: name,
				username: name,
				displayName: name,
			});
		}
		return page([{ ...event, actorUserIds: ids }]);
	});
	const panel = await openInbox();
	const row = await panel.findByRole("listitem");
	const group = row.querySelector('[data-slot="avatar-group"]');
	await waitFor(() =>
		expect(group?.querySelectorAll('[data-slot="avatar"]')).toHaveLength(
			Math.min(count, 4),
		),
	);
	expect(row.querySelector('[data-slot="notification-badge"]')).toBeNull();
	const toggle = within(row).getByRole("button");
	expect(toggle.querySelector(":scope > span:first-child > svg")).toBeTruthy();
	expect(group?.nextElementSibling?.textContent).toBe(count > 4 ? "+2" : undefined);
	fireEvent.click(toggle);
	expect(within(row).getAllByRole("link")).toHaveLength(ids.length);
});

it("groups follows and likes by local day and removes duplicated page entries", () => {
	const first = {
		...event,
		type: "FOLLOW" as const,
		targetType: "USER" as const,
	};
	const second = { ...first, id: "follow2", actorUserIds: ["other"] };
	const previous = {
		...first,
		id: "follow3",
		createdAt: "2026-01-20T11:00:00Z",
	};
	const like = {
		...first,
		id: "like",
		type: "LIKE" as const,
		targetType: "POST" as const,
		targetId: "p1",
	};
	const items = [
		first,
		like,
		second,
		{ ...like, id: "like2", targetId: "p2" },
		second,
		previous,
	];
	const days = groupNotifications(items, true);
	expect(days).toHaveLength(2);
	expect(days[0].groups.map((group) => group.actorIds)).toEqual([
		["fox", "other"],
		["fox"],
	]);
	expect(days[0].groups.map((group) => group.items.length)).toEqual([2, 2]);
	expect(days[1].groups[0].items).toEqual([previous]);
	expect(groupNotifications(items, false)[0].groups).toHaveLength(4);
});

it("opens a localized empty inbox without focusing the mobile keyboard", async () => {
	device.compact = true;
	request
		.mockImplementationOnce(async () => Response.json({ unreadCount: 0 }))
		.mockImplementationOnce(async () => page([]));
	const panel = await openInbox("pl", 0);
	expect(await panel.findByText("Jesteś na bieżąco.")).toBeTruthy();
	expect(
		panel.queryByRole("button", { name: "Odczytaj wszystkie" }),
	).toBeNull();
	expect(request).toHaveBeenCalledTimes(2);
	expect(
		panel.getByRole("textbox", { name: "Szukaj powiadomień..." }),
	).not.toBe(document.activeElement);
	expect(panel.getByRole("button", { name: "Wszystkie" })).toBeTruthy();
});

it("keeps the previous page visible and retries a failed request for more activity", async () => {
	const panel = await openInbox();
	await panel.findAllByText("Fennec");
	request.mockResolvedValueOnce(Response.json({}, { status: 503 }));
	fireEvent.click(panel.getByRole("button", { name: "Load more" }));
	const retry = await panel.findByRole("button", { name: "Try again" });
	expect(panel.getAllByRole("listitem")).toHaveLength(2);
	fireEvent.click(retry);
	const system = (await panel.findByText("Commission accepted")).closest("li");
	expect(system?.querySelector('[data-slot="notification-badge"]')).toBeTruthy();
	expect(panel.getAllByRole("listitem")).toHaveLength(3);
});
