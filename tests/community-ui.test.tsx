import { useImageSource } from "@/hooks/use-image-source";
import { ImageZoom } from "@/components/ui/image-zoom";
import { act, within } from "@testing-library/react";
import type { ReactNode } from "react";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, it, expect, vi } from "vitest";
import { MessagePrivacy } from "@/components/layout/modal/profile/settings/message-privacy";
import { useRelationshipActions } from "@/components/layout/profile/relationship-confirmation";
import { ConfirmAction } from "@/components/layout/confirm-dialog";
import { ProfileFollowButton } from "@/components/layout/profile/follow-button";
import { ProfileFollowStats } from "@/components/layout/profile/profile-actions";
import { ConversationControls } from "@/components/layout/chat/conversation-controls";
import { VisibleMessage } from "@/components/layout/chat/message-visibility";
import { MessageList } from "@/components/layout/chat/message-list";
import { ProfileAccountSections } from "@/components/layout/modal/profile/settings/account-identity";
import { SettingsProfileEditor } from "@/components/layout/profile/settings-profile-editor";
import type { TChatConversation } from "@/api/chat/chat-types";
import en from "@/i18n/en";
vi.mock("@/providers/auth", () => ({
	useAuth: () => ({ user: { userId: "me", username: "viewer" } }),
}));
vi.mock("@/lib/supabase", () => ({ getAccessToken: async () => "local-test" }));
const artist = {
	userId: "artist",
	username: "artist",
	displayName: "Artist",
	avatarPath: null,
	coverPath: null,
	accentColor: null,
	pronouns: null,
	isVerified: false,
	isPremium: false,
	roles: [],
	bio: null,
	createdAt: "2026-01-10",
};
const conversation: TChatConversation = {
	id: "thread",
	otherParticipant: artist,
	commissionRequestId: null,
	createdAt: "2026-01-01",
	lastMessageAt: null,
	lastMessagePreview: null,
	unreadCount: 1,
};
const request = vi.fn();
const i18n = createInstance();
let client: QueryClient;
beforeEach(async () => {
	await i18n.init({ lng: "en", resources: { en: { translation: en } } });
	vi.stubEnv("VITE_API_URL", "https://local.test/api/v1");
	vi.stubGlobal("fetch", request);
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	);
	request.mockReset().mockImplementation(async () => Response.json({}));
	client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});
afterEach(() => {
	cleanup();
	client.clear();
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
});
function show(content: ReactNode) {
	return render(
		<I18nextProvider i18n={i18n}>
			<QueryClientProvider client={client}>{content}</QueryClientProvider>
		</I18nextProvider>,
	);
}
// Ignore the animated strip, which contains every digit even when at rest.
const readableCount = { ignore: '[aria-hidden="true"] *' };

it("keeps unknown counts hidden and shows confirmed zeroes in compact profiles", async () => {
	request.mockResolvedValueOnce(
		Response.json({ userId: "artist", followerCount: 0, followingCount: 3 }),
	);
	show(<ProfileFollowStats user={{ ...artist, followingCount: 2 }} compact />);
	const [following, followers] = screen.getAllByRole("definition");
	expect(within(following).getByText("2", readableCount)).toBeTruthy();
	expect(within(followers).queryByText("—")).toBeNull();
	expect(within(followers).queryByText("0", readableCount)).toBeNull();
	await within(followers).findByText("0", readableCount);
	expect(within(following).getByText("3", readableCount)).toBeTruthy();
});

it("reserves the follow action while loading and keeps Following during refresh", async () => {
	const relationship = { userId: "artist", following: true };
	request.mockImplementation(async () => Response.json(relationship));
	const { container } = show(
		<ProfileFollowButton userId="artist" size="xl" className="flex-1" />,
	);
	expect(screen.queryByRole("button")).toBeNull();
	expect(container.querySelector('[data-slot="skeleton"]')).toBeTruthy();
	const button = await screen.findByRole("button", { name: "Unfollow" });
	expect(within(button).getByText("Following")).toBeTruthy();

	await act(async () => {
		const refresh = client.refetchQueries({ queryKey: ["relationship"] });
		expect(screen.getByRole("button", { name: "Unfollow" })).toBe(button);
		await refresh;
	});
	expect(screen.getByRole("button", { name: "Unfollow" })).toBe(button);
});

it("retries a failed relationship lookup without offering to follow", async () => {
	request
		.mockResolvedValueOnce(Response.json({}, { status: 500 }))
		.mockResolvedValueOnce(Response.json({ userId: "artist", following: true }));
	show(<ProfileFollowButton userId="artist" />);
	const retry = await screen.findByRole("button", { name: "Try again" });
	expect(screen.queryByText("Follow")).toBeNull();
	fireEvent.click(retry);
	await screen.findByRole("button", { name: "Unfollow" });
	expect(request.mock.calls.map(([url]) => url)).toEqual([
		"https://local.test/api/v1/users/artist/relationship",
		"https://local.test/api/v1/users/artist/relationship",
	]);
});

it("updates profile actions and counts together from the server follow state", async () => {
	request
		.mockResolvedValueOnce(
			Response.json({
				userId: "artist",
				following: false,
				followerCount: 6,
				followingCount: 3,
			}),
		)
		.mockResolvedValueOnce(
			Response.json({ following: true, followerCount: 7, followingCount: 3 }),
		)
		.mockResolvedValueOnce(
			Response.json({ following: false, followerCount: 6, followingCount: 3 }),
		);
	show(
		<>
			<ProfileFollowStats user={artist} />
			<ProfileFollowButton userId="artist" username="artist" />
		</>,
	);
	await screen.findByText("6", readableCount);
	fireEvent.click(screen.getByRole("button", { name: "Follow" }));
	const following = await screen.findByRole("button", { name: "Unfollow" });
	expect(within(following).getByText("Following")).toBeTruthy();
	expect(screen.getByText("7", readableCount)).toBeTruthy();
	expect(request.mock.calls[1][1].method).toBe("PUT");
	fireEvent.click(following);
	const prompt = screen.getByRole("alertdialog", { name: "Unfollow @artist?" });
	expect(request).toHaveBeenCalledTimes(2);
	fireEvent.click(within(prompt).getByRole("button", { name: "Cancel" }));
	expect(screen.queryByRole("alertdialog")).toBeNull();
	expect(request).toHaveBeenCalledTimes(2);
	fireEvent.click(following);
	fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Unfollow" }));
	await screen.findByRole("button", { name: "Follow" });
	expect(screen.getByText("6", readableCount)).toBeTruthy();
	expect(request.mock.calls[2][1].method).toBe("DELETE");
});
it.each([
	["block", "Block", "PUT"],
	["unblock", "Unblock", "DELETE"],
] as const)("only sends %s after confirmation", async (action, label, method) => {
	function RelationshipAction() {
		const update = useRelationshipActions("artist", "artist");
		return (
			<>
				<button type="button" onClick={() => update.request(action)}>{label}</button>
				{update.dialog}
			</>
		);
	}
	show(<RelationshipAction />);
	const trigger = screen.getByRole("button", { name: label });
	fireEvent.click(trigger);
	expect(screen.getByRole("alertdialog", { name: label + " @artist?" })).toBeTruthy();
	fireEvent.keyDown(document, { key: "Escape" });
	expect(screen.queryByRole("alertdialog")).toBeNull();
	expect(request).not.toHaveBeenCalled();
	fireEvent.click(trigger);
	const dialog = screen.getByRole("alertdialog");
	fireEvent.click(within(dialog).getByRole("button", { name: label }));
	await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
	expect(request).toHaveBeenCalledOnce();
	expect(request.mock.calls[0][0]).toMatch(/users\/artist\/block$/);
	expect(request.mock.calls[0][1].method).toBe(method);
});

it("saves only a changed DM policy and restores the previous choice on failure", async ({ onTestFinished }) => {
	const scrollIntoView = HTMLElement.prototype.scrollIntoView;
	HTMLElement.prototype.scrollIntoView = vi.fn();
	onTestFinished(() => {
		HTMLElement.prototype.scrollIntoView = scrollIntoView;
	});
	const saved = { dmPolicy: "MESSAGE_REQUESTS", readReceiptsEnabled: true };
	client.setQueryData(["chat", "settings", "me"], saved);
	let finish!: (response: Response) => void;
	request.mockImplementation((url: string) => {
		if (url.endsWith("/chat/settings"))
			return new Promise<Response>((resolve) => {
				finish = resolve;
			});
		return Response.json({ content: [], last: true });
	});
	show(<MessagePrivacy />);
	await screen.findByText("No blocked accounts.");
	request.mockClear();

	const trigger = screen.getByRole("combobox", { name: "Direct messages" });
	const receipts = screen.getByRole("switch", { name: "Read receipts" });
	const hint = () => document.getElementById(trigger.getAttribute("aria-describedby")!)?.textContent;
	expect(hint()).toBe(en.community.policyHint.MESSAGE_REQUESTS);
	fireEvent.keyDown(trigger, { key: "ArrowDown" });
	expect(screen.getAllByRole("option")).toHaveLength(3);
	fireEvent.click(screen.getByRole("option", { name: "Message requests", current: true }));
	expect(request).not.toHaveBeenCalled();

	fireEvent.click(trigger);
	fireEvent.click(screen.getByRole("option", { name: "Off" }));
	await waitFor(() => expect(request).toHaveBeenCalledOnce());
	expect(request.mock.calls[0][0]).toMatch(/\/chat\/settings$/);
	expect(request.mock.calls[0][1].method).toBe("PUT");
	expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({ dmPolicy: "OFF" });
	expect(trigger.getAttribute("aria-disabled")).toBe("true");
	fireEvent.click(trigger);
	fireEvent.keyDown(trigger, { key: "ArrowUp" });
	expect(screen.queryByRole("option")).toBeNull();
	expect(receipts).toHaveProperty("disabled", true);
	expect(hint()).toBe(en.community.policyHint.OFF);
	finish(Response.json({ ...saved, dmPolicy: "OFF" }));
	await waitFor(() => expect(trigger.hasAttribute("aria-disabled")).toBe(false));
	expect(trigger.textContent).toBe("Off");
	expect(receipts.getAttribute("aria-checked")).toBe("true");

	fireEvent.click(trigger);
	fireEvent.click(screen.getByRole("option", { name: "Everyone" }));
	await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
	expect(hint()).toBe(en.community.policyHint.EVERYONE);
	finish(new Response(null, { status: 500 }));
	await waitFor(() => expect(trigger.textContent).toBe("Off"));
	expect(hint()).toBe(en.community.policyHint.OFF);
	expect(receipts).toHaveProperty("disabled", false);
});

it("keeps a blocked account in settings until Unblock is confirmed", async () => {
	client.setQueryData(["chat", "settings", "me"], { dmPolicy: "MESSAGE_REQUESTS" });
	client.setQueryData(["users", "id", "artist"], artist);
	const blockedAt = "2026-03-15T12:00:00Z";
	let blocked = true;
	request.mockImplementation(async (url: string, init?: RequestInit) => {
		if (url.endsWith("/users/artist/block") && init?.method === "DELETE") {
			blocked = false;
			return new Response(null, { status: 204 });
		}
		return Response.json({
			content: blocked ? [{ userId: "artist", blockedAt }] : [],
			last: true,
		});
	});
	show(<MessagePrivacy />);
	const trigger = await screen.findByRole("button", { name: "Unblock" });
	const row = screen.getByRole("listitem");
	expect(row.querySelector('[data-slot="avatar"]')).toBeTruthy();
	expect(within(row).getByText("Artist")).toBeTruthy();
	expect(within(row).getByText("@artist")).toBeTruthy();
	const date = row.querySelector("time");
	expect(date?.dateTime).toBe(blockedAt);
	expect(date?.textContent).toBe(i18n.t("community.blockedOn", {
		date: new Date(blockedAt).toLocaleDateString("en", { dateStyle: "medium" }),
	}));
	expect(trigger.dataset.variant).toBe("destructive");
	expect(trigger.dataset.size).toBe("responsive-xl");
	expect(document.getElementById(trigger.getAttribute("aria-describedby")!)?.textContent).toContain("@artist");
	fireEvent.click(trigger);
	const prompt = screen.getByRole("alertdialog", { name: "Unblock @artist?" });
	fireEvent.click(within(prompt).getByRole("button", { name: "Cancel" }));
	expect(blocked).toBe(true);
	await waitFor(() => expect(document.activeElement).toBe(trigger));
	fireEvent.click(trigger);
	fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Unblock" }));
	expect(await screen.findByText("No blocked accounts.")).toBeTruthy();
	expect(blocked).toBe(false);
});

it("keeps unavailable profiles identifiable and lets the user unblock them", async () => {
	client.setQueryData(["chat", "settings", "me"], { dmPolicy: "MESSAGE_REQUESTS" });
	request.mockImplementation(async (url: string) => {
		if (url.endsWith("/users/id/missing")) return new Response(null, { status: 404 });
		return Response.json({ content: [{ userId: "missing" }], last: true });
	});
	show(<MessagePrivacy />);
	expect(await screen.findByText("Account unavailable")).toBeTruthy();
	const row = screen.getByRole("listitem");
	expect(within(row).getByText("missing")).toBeTruthy();
	expect(row.querySelector("time")).toBeNull();
	fireEvent.click(within(row).getByRole("button", { name: "Unblock" }));
	expect(screen.getByRole("alertdialog", { name: "Unblock this account?" })).toBeTruthy();
	expect(request.mock.calls.some(([, init]) => init.method === "DELETE")).toBe(false);
});

it("cancels a destructive form action without submitting, then runs it once", () => {
	const remove = vi.fn();
	const submit = vi.fn((event) => event.preventDefault());
	show(
		<form onSubmit={submit}>
			<ConfirmAction title="Remove image?" description="Remove this image." confirmText="Remove" onConfirm={remove}>
				<button type="button">Remove image</button>
			</ConfirmAction>
		</form>,
	);
	const trigger = screen.getByRole("button", { name: "Remove image" });
	fireEvent.click(trigger);
	fireEvent.click(screen.getByRole("button", { name: "Close" }));
	expect(remove).not.toHaveBeenCalled();
	fireEvent.click(trigger);
	fireEvent.click(screen.getByRole("button", { name: "Remove" }));
	expect(remove).toHaveBeenCalledOnce();
	expect(submit).not.toHaveBeenCalled();
	expect(screen.queryByRole("alertdialog")).toBeNull();
});

it("requires approval to continue a request and goes back when declined", async () => {
	const back = vi.fn();
	client.setQueryData(["chat", "settings", "me"], {
		dmPolicy: "MESSAGE_REQUESTS",
	});
	client.setQueryData(["relationship", "me", "artist"], { blocking: false });
	show(
		<ConversationControls
			conversation={{ ...conversation, messageRequest: "RECEIVED" }}
			participantId="artist"
			onBack={back}
		>
			Composer
		</ConversationControls>,
	);
	expect(screen.queryByText("Composer")).toBeNull();
	fireEvent.click(screen.getByRole("button", { name: "Decline" }));
	const prompt = screen.getByRole("alertdialog", { name: "Decline message request?" });
	expect(back).not.toHaveBeenCalled();
	expect(request).not.toHaveBeenCalled();
	fireEvent.click(within(prompt).getByRole("button", { name: "Decline" }));
	await waitFor(() => expect(back).toHaveBeenCalledOnce());
	expect(request.mock.calls[0][0]).toMatch(/thread\/request\/decline$/);
});
it.each([
	[false, null, false],
	[false, "commission", true],
	[true, "commission", false],
] as const)(
	"applies DM off and blocks to the right chats (block %s, commission %s)",
	(blocking, commissionRequestId, canSend) => {
		client.setQueryData(["chat", "settings", "me"], { dmPolicy: "OFF" });
		client.setQueryData(["relationship", "me", "artist"], { blocking });
		show(
			<ConversationControls
				conversation={{ ...conversation, commissionRequestId }}
				participantId="artist"
				onBack={vi.fn()}
			>
				Composer
			</ConversationControls>,
		);
		expect(Boolean(screen.queryByText("Composer"))).toBe(canSend);
	},
);
const outgoing = {
	id: "outgoing",
	conversationId: "thread",
	senderId: "me",
	isMine: true,
	body: "Sent message",
	createdAt: "2026-01-02T10:00:00Z",
};

it("shows inline checks only on outgoing bubbles through the other participant's receipt", async () => {
	client.setQueryData(["chat", "settings", "me"], { readReceiptsEnabled: true });
	request.mockResolvedValueOnce(Response.json({ lastReadMessageCreatedAt: outgoing.createdAt }));
	const attachment = {
		position: 0,
		fullSizeId: "full",
		thumbnailUrl: "",
		fullSizeUrl: "/image.jpg",
	};
	const { container } = show(
		<MessageList messages={[
			{ ...outgoing, id: "new", createdAt: "2026-01-02T10:01:00Z", body: "New" },
			outgoing,
			{ ...outgoing, id: "other", isMine: false, senderId: "artist", body: "Hello" },
			{ ...outgoing, id: "file", createdAt: "2026-01-02T09:59:00Z", body: "", attachments: [attachment] },
		]} />,
	);
	await waitFor(() => expect(container.querySelectorAll('time [aria-label="Seen"]')).toHaveLength(2));
	const statuses = () => Array.from(container.querySelectorAll("time"), (time) =>
		time.querySelector('[role="img"]')?.getAttribute("aria-label"),
	);
	expect(statuses()).toEqual(["Seen", undefined, "Seen", "Sent"]);
	expect(screen.queryByText("Seen")).toBeNull();
	act(() => {
		client.setQueryData(["chat", "receipt", "me", "thread"], {
			lastReadMessageCreatedAt: "2026-01-02T10:01:00Z",
		});
	});
	await waitFor(() => expect(statuses()).toEqual(["Seen", undefined, "Seen", "Seen"]));
	act(() => { client.setQueryData(["chat", "receipt", "me", "thread"], {}); });
	await waitFor(() => expect(statuses()).toEqual(["Sent", undefined, "Sent", "Sent"]));
});

it("keeps a sent check without looking up receipts when sharing is off", () => {
	client.setQueryData(["chat", "settings", "me"], { readReceiptsEnabled: false });
	client.setQueryData(["chat", "receipt", "me", "thread"], {
		lastReadMessageCreatedAt: outgoing.createdAt,
	});
	show(<MessageList messages={[outgoing]} />);
	expect(screen.getByRole("img", { name: "Sent" }).closest("time")).toBeTruthy();
	expect(request).not.toHaveBeenCalled();
});

it("only advances the read position for a visible message", async () => {
	let intersect: (value: boolean) => void = () => {};
	vi.stubGlobal(
		"IntersectionObserver",
		class {
			constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
				intersect = (value) => cb([{ isIntersecting: value }]);
			}
			observe() {}
			disconnect() {}
		},
	);
	show(
		<VisibleMessage
			message={{
				id: "message",
				conversationId: "thread",
				isMine: false,
				body: "Hello",
				senderId: "artist",
				createdAt: "2026-01-02",
			}}
		/>,
	);
	intersect(false);
	expect(request).not.toHaveBeenCalled();
	intersect(true);
	intersect(true);
	await waitFor(() => expect(request).toHaveBeenCalledOnce());
	expect(request.mock.calls[0][0]).toMatch(/thread\/read$/);
	expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({
		lastMessageId: "message",
	});
});
it("disables a rename for the duration of a server cooldown", async () => {
	request.mockResolvedValueOnce(
		Response.json({
			username: "newname",
			available: true,
			nextAllowedAt: new Date(Date.now() + 60000).toISOString(),
		}),
	);
	const submit = vi.fn();
	show(
		<SettingsProfileEditor
			badgeUser={{ ...artist, userId: "me", username: "viewer" }}
			initialValues={{ username: "viewer", display_name: "Artist", bio: "" }}
			onSubmit={submit}
		/>,
	);
	fireEvent.change(screen.getByDisplayValue("viewer"), {
		target: { value: "newname" },
	});
	await screen.findByText(
		/You can change your username after/,
		{},
		{ timeout: 3000 },
	);
	fireEvent.submit(document.getElementById("profile-settings-form")!);
	await waitFor(() =>
		expect(
			screen.getByDisplayValue("newname").getAttribute("aria-invalid"),
		).toBe("true"),
	);
	expect(submit).not.toHaveBeenCalled();
	expect(request).toHaveBeenCalledOnce();
});

it("saves a profile thought independently of profile and password edits", async () => {
	let finish!: (value: Response) => void;
	request.mockReturnValueOnce(new Promise<Response>((resolve) => {
		finish = resolve;
	}));
	show(<ProfileAccountSections email="me@example.com" />);
	const field = screen.getByRole("textbox", { name: "Profile thought" });
	const save = screen.getByRole("button", { name: "Save thought" });
	expect(field.getAttribute("maxlength")).toBe("500");
	expect(save).toHaveProperty("disabled", true);
	fireEvent.change(field, { target: { value: "A new thought" } });
	expect(screen.getByText("13 / 500")).toBeTruthy();
	fireEvent.click(save);
	expect(await screen.findByRole("button", { name: "Saving…" })).toBe(save);
	expect(save).toHaveProperty("disabled", true);
	expect(field).toHaveProperty("disabled", true);
	finish(Response.json({ text: "A new thought" }));
	await waitFor(() => expect(field).toHaveProperty("disabled", false));
	expect(request).toHaveBeenCalledOnce();
	expect(request.mock.calls[0][0]).toMatch(/users\/me\/thought$/);
	expect(request.mock.calls[0][1].method).toBe("PUT");
	expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({
		text: "A new thought",
	});
});

function TestPreview({ src }: { src: string }) {
	const image = useImageSource(src);
	return <img alt="Cover" {...image} />;
}
it("keeps a temporary preview visible until the large image is ready", async () => {
	vi.useFakeTimers();
	try {
		let probe: HTMLImageElement | undefined;
		vi.stubGlobal("Image", function () {
			probe = document.createElement("img");
			return probe;
		});
		const src = "/api/v1/media/cover/preview?size=2048";
		show(<TestPreview src={src} />);
		const image = screen.getByRole("img");
		Object.defineProperty(image, "naturalWidth", { value: 128 });
		fireEvent.load(image);
		await act(async () => vi.advanceTimersByTimeAsync(1000).then(() => {}));
		expect(image.getAttribute("src")).toBe(src);
		if (!probe) throw new Error("Missing preview retry");
		Object.defineProperty(probe, "naturalWidth", { value: 2048 });
		fireEvent.load(probe);
		expect(image.getAttribute("src")).toContain("size=2048&retry=1");
	} finally {
		vi.useRealTimers();
	}
});
it("gets the original only when the viewer opens the zoom dialog", async () => {
	const original = "https://local.test/artwork.png";
	request.mockResolvedValueOnce(Response.json({ url: original }));
	vi.stubGlobal("Image", function () {
		const img = document.createElement("img");
		queueMicrotask(() => fireEvent.load(img));
		return img;
	});
	show(
		<ImageZoom src="/small.png" originalId="art" alt="Artwork">
			<img src="/small.png" alt="Artwork" />
		</ImageZoom>,
	);
	expect(request).not.toHaveBeenCalled();
	fireEvent.click(screen.getByRole("button"));
	const dialog = await screen.findByRole("dialog");
	await waitFor(() =>
		expect(within(dialog).getByRole("img").getAttribute("src")).toBe(original),
	);
	expect(request.mock.calls[0][0]).toMatch(/media\/art\/original$/);
});

it("cancels the retry when navigating away from a small preview", async () => {
	vi.useFakeTimers();
	try {
		const probe = vi.fn(function () {
			return document.createElement("img");
		});
		vi.stubGlobal("Image", probe);
		const { unmount } = show(
			<TestPreview src="/api/v1/media/a/preview?size=2048" />,
		);
		fireEvent.load(screen.getByRole("img"));
		unmount();
		await vi.advanceTimersByTimeAsync(1500);
		expect(probe).not.toHaveBeenCalled();
	} finally {
		vi.useRealTimers();
	}
});
