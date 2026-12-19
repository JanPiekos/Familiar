import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterProvider,
	useLocation,
} from "@tanstack/react-router";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PortfolioFeedItem } from "@/components/layout/feed/item";
import { ProfileBookmarks } from "@/components/layout/profile/feed/bookmarks";
import { useAvailableFeeds } from "@/hooks/feed/use-available-feeds";
import en from "@/i18n/en";

const auth = vi.hoisted(() => ({
	user: null as { userId: string; username: string } | null,
	isPending: false,
}));
vi.mock("@/providers/auth", () => ({ useAuth: () => auth }));
vi.mock("@/lib/supabase", () => ({ getAccessToken: async () => "local-test" }));
vi.mock("@tanstack/react-router", async (importOriginal) => ({
	...(await importOriginal<typeof import("@tanstack/react-router")>()),
	Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
		<a href={to}>{children}</a>
	),
}));
vi.mock("@/components/layout/profile/feed/profile-feed", () => ({
	ProfileFeed: ({
		posts,
		onPostClick,
		renderPostMenu,
		renderPostCredit,
	}: {
		renderPostMenu: (postId: string) => ReactNode;
		renderPostCredit: (postId: string) => ReactNode;
		posts: { id: string; title: string }[];
		onPostClick: (post: { id: string; title: string }) => void;
	}) => (
		<>
			{posts.map((post) => (
				<div key={post.id}>
					<button type="button" onClick={() => onPostClick(post)}>
						{post.title}
					</button>
					<PortfolioFeedItem
						p={{
							id: post.id,
							createdAt: "2026-10-27",
							widthUnit: 1,
							heightUnit: 1,
							cover: {
								path: "/art.png",
								width: 300,
								height: 300,
								alt: post.title,
							},
						}}
						style={{ width: 300, height: 300 }}
						isOwner={false}
						handlePostClick={() => onPostClick(post)}
						post={post}
						menuItems={renderPostMenu(post.id)}
						credit={renderPostCredit(post.id)}
					/>
				</div>
			))}
		</>
	),
}));
let authorFields: {
	authorId?: string | null;
	userId?: string;
	artistId?: string;
	author?: { userId: string };
};
let secondAuthorId: string | undefined;
const request = vi.fn();
const client = new QueryClient({
	defaultOptions: { queries: { retry: false } },
});
const viewer = { userId: "viewer", username: "ki" };
beforeEach(() => {
	HTMLElement.prototype.scrollIntoView = vi.fn();
	vi.stubGlobal("scrollTo", vi.fn());
	authorFields = { authorId: "artist" };
	secondAuthorId = "viewer";
	sessionStorage.clear();
	auth.user = viewer;
	auth.isPending = false;
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	);
	vi.stubGlobal("matchMedia", () => ({
		matches: false,
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
	}));
	vi.stubEnv("VITE_API_URL", "https://local.test/api/v1");
	vi.stubGlobal("fetch", request);
	let saved = true;
	request
		.mockReset()
		.mockImplementation(async (url: string, options: RequestInit) => {
			if (
				url.endsWith("/portfolio/posts/art/bookmark") &&
				options.method === "DELETE"
			) {
				saved = false;
				return Response.json({ bookmarked: false });
			}
			if (url.endsWith("/users/id/artist")) {
				return Response.json({
					userId: "artist",
					displayName: "May Fox",
					username: "may",
					isPremium: true,
					avatarPath: "/fox.png",
				});
			}
			if (url.endsWith("/users/id/viewer")) {
				return Response.json({ ...viewer, displayName: "Kiro" });
			}
			if (url.includes("/portfolio/posts/art/comments?")) {
				return Response.json({ content: [], last: true });
			}
			if (url.includes("/portfolio/me/bookmarks?")) {
				const number = Number(new URL(url).searchParams.get("page"));
				const first = {
					id: "art",
					...authorFields,
					title: "Cloud study",
					description: "A little rain",
					tags: ["Clouds"],
					likedByCurrentUser: true,
					images: [
						{ id: "work", mediaType: "IMAGE", fullSize: { path: "/art.png" } },
					],
					createdAt: "2026-10-27T00:00:00Z",
					bookmarkedByCurrentUser: true,
				};
				return Response.json({
					content: number
						? [
								{
									...first,
									id: "two",
									authorId: secondAuthorId,
									title: "Garden",
									description: "Summer",
									tags: ["Flowers"],
									likedByCurrentUser: false,
									images: [
										...first.images,
										{ ...first.images[0], id: "second" },
									],
								},
							]
						: saved
							? [first]
							: [],
					number,
					last: number > 0 || !saved,
				});
			}
			throw new Error("Unexpected request " + url);
		});
});
afterEach(() => {
	cleanup();
	client.clear();
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
});
function Tabs({ owner }: { owner: boolean }) {
	return (
		<>
			{useAvailableFeeds(owner).map((tab) => (
				<span key={tab.id}>{tab.label}</span>
			))}
		</>
	);
}
async function mount(path = "/pl/user/ki/bookmarks") {
	const i18n = createInstance();
	await i18n.init({ lng: "en", resources: { en: { translation: en } } });
	const root = createRootRoute();
	const tab = createRoute({
		getParentRoute: () => root,
		path: "/{-$locale}/user/$username/$tab",
		component: function ProfileTab(): ReactNode {
			// Like the real tab route, re-render while navigation is in progress.
			useLocation();
			const { username, tab: current } = tab.useParams();
			return current === "portfolio" ? (
				<div>Public portfolio</div>
			) : (
				<ProfileBookmarks profileId={viewer.userId} username={username} />
			);
		},
	});
	const history = createMemoryHistory({ initialEntries: [path] });
	const replace = vi.spyOn(history, "replace");
	const router = createRouter({ routeTree: root.addChildren([tab]), history });
	await router.load();
	const { unmount } = render(
		<I18nextProvider i18n={i18n}>
			<QueryClientProvider client={client}>
				<Tabs owner={auth.user?.userId === viewer.userId} />
				<RouterProvider router={router} />
			</QueryClientProvider>
		</I18nextProvider>,
	);
	return { router, replace, unmount };
}
it.each([
	{ path: "/user/ki/bookmarks", user: null },
	{ path: "/pl/user/ki/bookmarks", user: { userId: "different", username: "ki" } },
	{ path: "/pl/user/ki/saved", user: null },
])(
	"replaces $path once without loading private posts for a visitor",
	async ({ user, path }) => {
		auth.user = user;
		const { router, replace } = await mount(path);
		await screen.findByText("Public portfolio");
		expect(router.state.location.pathname).toBe(
			path.replace(/[^/]+$/, "portfolio"),
		);
		expect(replace).toHaveBeenCalledTimes(1);
		expect(screen.getByText("Portfolio")).toBeTruthy();
		expect(screen.queryByText("Bookmarks")).toBeNull();
		expect(request).not.toHaveBeenCalled();
	},
);
it("waits for the session before requesting private posts", async () => {
	auth.user = null;
	auth.isPending = true;
	const { replace } = await mount();
	expect(replace).not.toHaveBeenCalled();
	expect(request).not.toHaveBeenCalled();
});
it("shows the private tab for the owner, searches across pages and removes a bookmark from the viewer", async () => {
	authorFields = {};
	secondAuthorId = undefined;
	await mount();
	expect(screen.getByText("Portfolio")).toBeTruthy();
	expect(screen.getByText("Bookmarks")).toBeTruthy();
	expect(screen.getByRole("button", { name: "Filter" })).toBeTruthy();
	expect(screen.queryByText("Only you can see your bookmarks")).toBeNull();
	await screen.findByText("Cloud study");
	fireEvent.click(screen.getByRole("button", { name: "Load more" }));
	await screen.findByText("Garden");
	const search = screen.getByRole("textbox", { name: "Search bookmarks..." });
	fireEvent.change(search, { target: { value: "RAIN" } });
	expect(screen.queryByText("Garden")).toBeNull();
	fireEvent.click(screen.getByText("Cloud study"));
	const dialog = within(await screen.findByRole("dialog"));
	expect(dialog.queryByRole("button", { name: "More options" })).toBeNull();
	expect(dialog.getByText("Creator unavailable")).toBeTruthy();
	expect(dialog.queryByText("Bookmarks")).toBeNull();
	await dialog.findByText("No comments yet.");
	expect(request).toHaveBeenCalledTimes(3);
	expect(request.mock.calls.some(([url]) => url.includes("/users/"))).toBe(
		false,
	);
	const remove = dialog.getByRole("button", { name: "Remove bookmark" });
	fireEvent.pointerMove(remove, { pointerType: "mouse" });
	expect((await screen.findByRole("tooltip")).textContent).toBe("Remove bookmark");
	fireEvent.click(remove);
	await waitFor(() =>
		expect(request).toHaveBeenCalledWith(
			expect.stringContaining("/portfolio/posts/art/bookmark"),
			expect.objectContaining({ method: "DELETE" }),
		),
	);
	await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	fireEvent.change(search, { target: { value: "" } });
	expect(await screen.findByText("No bookmarks yet")).toBeTruthy();
});

it("removes a saved post through the grid menu without opening the viewer", async () => {
	await mount();
	fireEvent.keyDown(
		await screen.findByRole("button", { name: "Post options" }),
		{ key: "Enter" },
	);
	expect(screen.queryByRole("button", { name: "Remove bookmark" })).toBeNull();
	fireEvent.click(
		await screen.findByRole("menuitem", { name: "Remove bookmark" }),
	);
	expect(await screen.findByText("No bookmarks yet")).toBeTruthy();
	expect(screen.queryByRole("dialog")).toBeNull();
	expect(request).toHaveBeenCalledWith(
		expect.stringContaining("/portfolio/posts/art/bookmark"),
		expect.objectContaining({ method: "DELETE" }),
	);
});

it.each([
	{ authorId: "artist" },
	{ authorId: "artist", userId: "viewer", artistId: "viewer" },
	{ userId: "artist" },
	{ artistId: "artist" },
	{ author: { userId: "artist" } },
])(
	"links the creator in the grid and viewer in a fresh session with %j",
	async (fields) => {
		authorFields = fields;
		await mount();
		const credit = (await screen.findByText("May Fox")).closest(
			'[data-slot="bookmark-credit"]',
		);
		expect(credit?.querySelector('[data-slot="avatar"]')).toBeTruthy();
		fireEvent.keyDown(screen.getByRole("button", { name: "Post options" }), {
			key: "Enter",
		});
		fireEvent.click(
			await screen.findByRole("menuitem", { name: "View portfolio post" }),
		);
		const dialog = within(await screen.findByRole("dialog"));
		expect(dialog.getByText("May Fox")).toBeTruthy();
		expect(dialog.getByText("@may").closest("a")?.getAttribute("href")).toBe(
			"/user/may",
		);
		expect(dialog.queryByText("Bookmarks")).toBeNull();
		expect(dialog.queryByText("Open original")).toBeNull();
		expect(dialog.queryByRole("button", { name: "More options" })).toBeNull();
	},
);
it("shares one artist lookup across pages of bookmarks by the same author", async () => {
	secondAuthorId = "artist";
	await mount();
	await screen.findByText("May Fox");
	fireEvent.click(screen.getByRole("button", { name: "Load more" }));
	await screen.findByText("Garden");
	expect(screen.getAllByText("May Fox")).toHaveLength(2);
	expect(
		request.mock.calls.filter(([url]) => url.endsWith("/users/id/artist")),
	).toHaveLength(1);
	fireEvent.click(screen.getByRole("button", { name: "Filter" }));
	fireEvent.click(await screen.findByRole("option", { name: "Creator" }));
	const creator = await screen.findByRole("option", { name: /^May Fox/ });
	expect(creator.querySelector("sup")?.textContent).toBe("2");
});
it("shows my name in the viewer but omits the credit on my own tile", async () => {
	authorFields = { authorId: "viewer" };
	await mount();
	fireEvent.click(await screen.findByText("Cloud study"));
	expect(await screen.findByText("Kiro")).toBeTruthy();
	expect(document.querySelector('[data-slot="bookmark-credit"]')).toBeNull();
});
it("never guesses an unavailable author from the viewer or past visits", async () => {
	authorFields = { authorId: null, userId: "viewer" };
	sessionStorage.setItem("familiar:bookmark-creator:viewer:art", "artist");
	client.setQueryData(
		["profile-content", "may", "artist", "portfolio", false],
		{ pages: [{ portfolioPosts: [{ id: "art" }] }] },
	);
	await mount();
	fireEvent.click(await screen.findByText("Cloud study"));
	expect(await screen.findByText("Creator unavailable")).toBeTruthy();
	expect(request.mock.calls.some(([url]) => url.includes("/users/"))).toBe(
		false,
	);
});

it.each([
	["Creator", /^May Fox/],
	["Tags", /^Clouds/],
	["Media type", /^Single image/],
	["Liked by me", /^Yes/],
] as const)(
	"filters bookmarks across loaded pages by %s",
	async (group, option) => {
		await mount();
		await screen.findByText("May Fox");
		fireEvent.click(screen.getByRole("button", { name: "Load more" }));
		await screen.findByText("Garden");
		fireEvent.click(screen.getByRole("button", { name: "Filter" }));
		fireEvent.click(await screen.findByRole("option", { name: group }));
		const item = await screen.findByRole("option", { name: option });
		if (group === "Creator") {
			expect(item.querySelector('[data-slot="avatar"]')).toBeTruthy();
			expect(item.querySelector('[data-slot="premium-avatar-crown"]')).toBeTruthy();
			expect(item.querySelector("sup")).toBeNull();
			expect(within(item).getByText("@may")).toBeTruthy();
			const search = screen.getByRole("combobox");
			fireEvent.change(search, { target: { value: "@may" } });
			await waitFor(() => expect(screen.queryByRole("option", { name: /^Kiro/ })).toBeNull());
			expect(screen.getByRole("option", { name: option })).toBe(item);
		}
		if (group === "Media type") {
			for (const name of [/^Single image/, /^Multiple images/, /^Video/]) {
				const row = screen.getByRole("option", { name });
				expect(row.querySelector("svg")).toBeTruthy();
			}
		}
		fireEvent.click(item);
		await waitFor(() => expect(screen.queryByText("Garden")).toBeNull());
		expect(screen.getByText("Cloud study")).toBeTruthy();
	},
);
it("switches between liked and unliked bookmarks without an operator or a second menu", async () => {
	await mount();
	await screen.findByText("May Fox");
	fireEvent.click(screen.getByRole("button", { name: "Load more" }));
	await screen.findByText("Garden");
	fireEvent.click(screen.getByRole("button", { name: "Filter" }));
	fireEvent.click(await screen.findByRole("option", { name: "Liked by me" }));
	const no = await screen.findByRole("option", { name: /^No/ });
	expect(screen.queryByRole("combobox")).toBeNull();
	fireEvent.click(no);
	const group = within(await screen.findByRole("radiogroup", { name: "Liked by me" }));
	expect(group.getByRole("radio", { name: "No", checked: true })).toBeTruthy();
	expect(screen.queryByRole("button", { name: "Liked by me" })).toBeNull();
	expect(screen.queryByRole("button", { name: "is" })).toBeNull();
	expect(screen.queryByText("Cloud study")).toBeNull();
	expect(screen.getByText("Garden")).toBeTruthy();

	fireEvent.click(group.getByRole("radio", { name: "Yes" }));
	expect(group.getByRole("radio", { name: "Yes", checked: true })).toBeTruthy();
	expect(screen.queryByText("Garden")).toBeNull();
	expect(screen.getByText("Cloud study")).toBeTruthy();
	fireEvent.click(screen.getByRole("button", { name: "Liked by me: Clear" }));
	expect(screen.queryByRole("radiogroup")).toBeNull();
	expect(screen.getByText("Garden")).toBeTruthy();
	expect(screen.getByText("Cloud study")).toBeTruthy();
});

it("can find saved posts by display name or handle", async () => {
	await mount();
	await screen.findByText("May Fox");
	const search = screen.getByRole("textbox", { name: "Search bookmarks..." });
	for (const text of ["@may", "MAY FOX"]) {
		fireEvent.change(search, { target: { value: text } });
		expect(screen.getByText("Cloud study")).toBeTruthy();
	}
});
