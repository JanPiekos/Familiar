import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PortfolioPostPage } from "@/components/layout/modal/portfolio-post";
import { PostComments } from "@/components/layout/modal/portfolio-post/post-comments";
import en from "@/i18n/en";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/lib/fetch", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/fetch")>()),
	apiFetch: api,
}));
const auth = vi.hoisted(() => ({
	user: { userId: "me", username: "ki", displayName: "Kiro" } as null | {
		userId: string;
		username: string;
		displayName: string;
	},
}));
vi.mock("@/providers/auth", () => ({ useAuth: () => auth }));
vi.mock("@tanstack/react-router", async (importOriginal) => ({
	...(await importOriginal<typeof import("@tanstack/react-router")>()),
	Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
		<a href={to}>{children}</a>
	),
}));

const client = new QueryClient({
	defaultOptions: { queries: { retry: false } },
});
const artist = { userId: "artist", username: "may", displayName: "May Fox" };
const post = {
	id: "art",
	title: "Cloud study",
	description: "A little rain",
	tags: ["Clouds"],
	likedByCurrentUser: false,
	likeCount: 7,
	commentCount: 2,
};
const comment = {
	id: "one",
	postId: "art",
	authorId: "visitor",
	text: "What colors did you use?",
	createdAt: "2026-10-12T10:00:00Z",
	replyCount: 1,
};
const reply = {
	...comment,
	id: "two",
	authorId: "me",
	parentCommentId: "one",
	text: "I love this too.",
	replyCount: 0,
};
const like = vi.fn();
const i18n = createInstance();

beforeEach(async () => {
	await i18n.init({ lng: "en", resources: { en: { translation: en } } });
	auth.user = { userId: "me", username: "ki", displayName: "Kiro" };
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
	vi.stubGlobal("scrollTo", vi.fn());
	like.mockReset();
	api
		.mockReset()
		.mockImplementation(async (path: string, options?: RequestInit) => {
			if (path.startsWith("portfolio/artists/may/posts?"))
				return { content: [post], last: true };
			if (path === "portfolio/artists/may/posts/art") return post;
			if (path === "/users/may") return artist;
			if (path === "/users/id/visitor")
				return {
					userId: "visitor",
					username: "luna",
					displayName: "Luna Grey",
					avatarPath: "/luna.jpg",
				};
			if (path === "portfolio/posts/art/like") return like(options?.method);
			if (path === "portfolio/posts/art/comments" && options?.method === "POST")
				return reply;
			if (path === "portfolio/posts/art/comments")
				return { content: [comment], last: true };
			if (path === "portfolio/posts/art/comments/one/replies")
				return { content: [reply], last: true };
			if (path === "portfolio/comments/two") return reply;
			throw new Error("Unexpected request " + path);
		});
});
afterEach(() => {
	cleanup();
	client.clear();
	vi.unstubAllGlobals();
});

function mount(
	children: React.ReactNode = <PortfolioPostPage username="may" postId="art" />,
) {
	return render(
		<I18nextProvider i18n={i18n}>
			<QueryClientProvider client={client}>{children}</QueryClientProvider>
		</I18nextProvider>,
	);
}

it("labels post actions on hover and keyboard focus, including after a like", async () => {
	vi.stubGlobal("navigator", {
		userAgent: navigator.userAgent,
		platform: navigator.platform,
		share: vi.fn(),
	});
	like.mockResolvedValueOnce({ liked: true, likeCount: 12345 });
	mount();
	const heart = await screen.findByRole("button", { name: "Like" });
	expect(heart.hasAttribute("title")).toBe(false);
	fireEvent.pointerMove(heart, { pointerType: "mouse" });
	expect((await screen.findByRole("tooltip")).textContent).toBe("Like");
	fireEvent.click(heart);
	await within(heart).findByText("12,345 likes");
	fireEvent.focus(heart);
	expect((await screen.findByRole("tooltip")).textContent).toBe(
		"Unlike · 12,345 likes",
	);
	fireEvent.blur(heart);
	for (const name of ["Comment", "Share", "Bookmark"]) {
		const button = await screen.findByRole("button", { name });
		fireEvent.focus(button);
		const tooltip = await screen.findByRole("tooltip");
		expect(tooltip.textContent).toBe(name);
		expect(
			tooltip.closest('[data-slot="tooltip-content"][data-variant="popover"]'),
		).toBeTruthy();
		fireEvent.blur(button);
	}
});

it("shows a like immediately, accepts the server count, and rolls back a failed unlike", async () => {
	const saved = ["bookmarks", "me"];
	const others = ["bookmarks", "someone-else"];
	const grid = ["profile-content", "may", "artist", "portfolio", false];
	const myGrid = [...grid, "me"];
	const otherGrid = [...grid, "someone-else"];
	for (const key of [saved, others])
		client.setQueryData(key, { pages: [{ content: [post] }] });
	for (const key of [grid, myGrid, otherGrid])
		client.setQueryData(key, { pages: [{ portfolioPosts: [post] }] });
	let finish!: (value: unknown) => void;
	let fail!: (reason: Error) => void;
	like
		.mockImplementationOnce(
			() =>
				new Promise((resolve) => {
					finish = resolve;
				}),
		)
		.mockImplementationOnce(
			() =>
				new Promise((_, reject) => {
					fail = reject;
				}),
		);
	mount();
	const heart = await screen.findByRole("button", { name: "Like" });
	fireEvent.click(heart);
	await waitFor(() => expect(heart.getAttribute("aria-pressed")).toBe("true"));
	expect(within(heart).getByText("8 likes")).toBeTruthy();
	fireEvent.click(heart);
	expect(like).toHaveBeenCalledTimes(1);
	expect(like).toHaveBeenCalledWith("PUT");
	finish({ liked: true, likeCount: 16 });
	await within(heart).findByText("16 likes");
	expect(client.getQueryData(saved)).toMatchObject({
		pages: [{ content: [{ likeCount: 16, likedByCurrentUser: true }] }],
	});
	expect(client.getQueryData(others)).toMatchObject({
		pages: [{ content: [post] }],
	});
	expect(client.getQueryData(myGrid)).toMatchObject({
		pages: [{ portfolioPosts: [{ likeCount: 16, likedByCurrentUser: true }] }],
	});
	for (const key of [grid, otherGrid])
		expect(client.getQueryData(key)).toMatchObject({
			pages: [{ portfolioPosts: [{ likeCount: 16, likedByCurrentUser: false }] }],
		});
	fireEvent.click(heart);
	await within(heart).findByText("15 likes");
	expect(heart.getAttribute("aria-pressed")).toBe("false");
	expect(like).toHaveBeenCalledWith("DELETE");
	fail(new Error("network"));
	await within(heart).findByText("16 likes");
	expect(heart.getAttribute("aria-pressed")).toBe("true");
});

it("accepts a corrected server state and never sends likes as a guest", async () => {
	like.mockResolvedValueOnce({ liked: false, likeCount: 3 });
	const page = mount();
	fireEvent.click(await screen.findByRole("button", { name: "Like" }));
	await screen.findByText("3 likes");
	expect(
		screen.getByRole("button", { name: "Like" }).getAttribute("aria-pressed"),
	).toBe("false");
	page.unmount();
	auth.user = null;
	mount();
	fireEvent.click(await screen.findByRole("button", { name: "Like" }));
	expect(like).toHaveBeenCalledTimes(1);
	expect(await screen.findByText(comment.text)).toBeTruthy();
	expect(screen.queryByRole("textbox")).toBeNull();
	expect(screen.queryByText("Reply")).toBeNull();
});

it("shows comments after tags with a linked avatar, display name and handle, and focuses the footer composer", async () => {
	mount();
	const text = await screen.findByText(comment.text);
	expect(
		screen.getByText("#Clouds").compareDocumentPosition(text) &
			Node.DOCUMENT_POSITION_FOLLOWING,
	).toBeTruthy();
	const link = (await screen.findByText("@luna")).closest("a")!;
	expect(link.getAttribute("href")).toBe("/user/luna");
	expect(link.querySelector("[data-slot=avatar]")).toBeTruthy();
	expect(within(link).getByText("Luna Grey")).toBeTruthy();
	expect(screen.queryByRole("dialog")).toBeNull();
	const input = screen.getByRole("textbox", { name: "Write a comment…" });
	const footer = input.closest("footer")!;
	expect(footer).toBeTruthy();
	expect(footer.querySelector("form")).toBe(input.closest("form"));
	expect(
		footer
			.querySelector("form")!
			.compareDocumentPosition(
				within(footer).getByRole("button", { name: "Like" }),
			) & Node.DOCUMENT_POSITION_FOLLOWING,
	).toBeTruthy();
	expect(text.closest('[data-slot="scroll-shadow"]')).toBeTruthy();
	expect(input.closest('[data-slot="scroll-shadow"]')).toBeNull();
	fireEvent.click(screen.getByRole("button", { name: "Comment" }));
	expect(document.activeElement).toBe(input);
	fireEvent.click(screen.getByRole("button", { name: "Reply" }));
	expect(await screen.findByText(reply.text)).toBeTruthy();
	expect(within(footer).getByText(/Reply ·/)).toBeTruthy();
	expect(document.activeElement).toBe(input);
	fireEvent.change(input, { target: { value: "  More please!  " } });
	fireEvent.click(screen.getByRole("button", { name: "Send" }));
	await waitFor(() =>
		expect(api).toHaveBeenCalledWith(
			"portfolio/posts/art/comments",
			expect.objectContaining({
				method: "POST",
				body: JSON.stringify({ text: "More please!", parentCommentId: "one" }),
			}),
		),
	);
});

it("keeps the notification dialog and lets me edit or confirm deleting my own reply", async () => {
	mount(<PostComments postId="art" onClose={vi.fn()} />);
	const dialog = within(
		await screen.findByRole("dialog", { name: "Comments" }),
	);
	fireEvent.click(await dialog.findByText("Replies (1)"));
	await dialog.findByText(reply.text);
	const menu = () =>
		fireEvent.keyDown(dialog.getByRole("button", { name: "Comment options" }), {
			key: "Enter",
		});
	menu();
	fireEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
	const input = dialog.getByRole("textbox") as HTMLTextAreaElement;
	expect(input.value).toBe(reply.text);
	fireEvent.change(input, { target: { value: "Updated" } });
	fireEvent.click(dialog.getByRole("button", { name: "Send" }));
	await waitFor(() =>
		expect(api).toHaveBeenCalledWith(
			"portfolio/comments/two",
			expect.objectContaining({
				method: "PATCH",
				body: JSON.stringify({ text: "Updated" }),
			}),
		),
	);
	await waitFor(() => expect(input.disabled).toBe(false));
	menu();
	fireEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
	const confirm = within(await screen.findByRole("alertdialog"));
	expect(api).not.toHaveBeenCalledWith(
		"portfolio/comments/two",
		expect.objectContaining({ method: "DELETE" }),
	);
	fireEvent.click(confirm.getByRole("button", { name: "Delete" }));
	await waitFor(() =>
		expect(api).toHaveBeenCalledWith(
			"portfolio/comments/two",
			expect.objectContaining({ method: "DELETE" }),
		),
	);
});
