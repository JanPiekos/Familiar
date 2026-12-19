import { messageComposerSchema } from "@/components/layout/chat/message-composer.schema";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { createRegisterFormData } from "@/api/auth/register-form-data";
import {
	changeUsername,
	usernameAvailability,
	setBlocked,
	setFollowing,
	listBlocks,
	getRelationship,
	saveThought,
	removeThought,
} from "@/api/users";
import {
	getChatSettings,
	getReceipt,
	getRequests,
	respondToRequest,
	updateChatSettings,
	postConversationRead,
} from "@/api/chat/chat";
import {
	getInbox,
	getNotificationPreferences,
	getUnread,
	setNotificationPreference,
	readAllNotifications,
	readNotification,
} from "@/api/notifications";
import {
	createComment,
	editComment,
	deleteComment,
	listBookmarks,
	listComments,
	setBookmark,
	setLike,
} from "@/api/portfolio/posts/engagement";
import {
	mediaPreview,
	postPreview,
	getOriginal,
	folderImage,
} from "@/api/media/preview";
import { toUserProfile } from "@/hooks/user/use-user";
import { saveProfileSettings } from "@/hooks/user/save-profile-settings";
import type { TUserResponse } from "@/types/user";
import { profileSettingsSchema } from "@/schemas/user/profile";
import { ApiFetchError } from "@/lib/fetch";
import { checkImageSize, mediaError } from "@/lib/profile-error";
import { createInstance } from "i18next";
import en from "@/i18n/en";

vi.mock("@/lib/supabase", () => ({ getAccessToken: async () => "local-test" }));
const request = vi.fn();
const profile = {
	userId: "artist",
	username: "ki",
	displayName: "Ki",
	avatarPath: null,
	coverPath: null,
	accentColor: null,
	pronouns: "He/Him",
	timeZone: "Europe/Warsaw",
	isVerified: false,
	isPremium: false,
	roles: [],
	bio: "",
	createdAt: "2026-01-10",
	links: [{ label: "Art", url: "https://example.org" }],
	paymentLinks: [
		{ label: "Tips", host: "ko-fi.com", url: "https://ko-fi.com/private-link" },
	],
	spokenLanguages: [{ locale: "cs", experience: "basic" }],
} satisfies TUserResponse;
const url = "https://local.test/api/v1/";
beforeEach(() => {
	vi.stubEnv("VITE_API_URL", "https://local.test/api/v1/");
	request
		.mockReset()
		.mockImplementation(() => Promise.resolve(Response.json({})));
	vi.stubGlobal("fetch", request);
});
afterEach(() => {
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
});
function calls() {
	return request.mock.calls.map(([path, options]) => [
		(options.method ?? "GET") + " " + path.slice(url.length),
		options.body ? JSON.parse(options.body) : null,
	]);
}
describe("community contract", () => {
	it("keeps payment addresses private and uses previews for avatar and cover", () => {
		const response = { ...profile, avatarMediaId: "a", coverMediaId: "c" };
		const visible = toUserProfile(response);
		expect(visible.paymentLinks).toEqual([
			{ label: "Tips", host: "ko-fi.com" },
		]);
		expect(JSON.stringify(visible)).not.toContain("private-link");
		expect(toUserProfile(response, true).paymentLinks).toEqual(
			profile.paymentLinks,
		);
		const direct = toUserProfile({
			...response,
			avatarPath: "/avatar.png",
			coverPath: "/cover.png",
		});
		expect(direct.avatarPath).toBe("/avatar.png");
		expect(direct.coverPath).toBe("/cover.png");
		expect(visible.avatarPath).toBe(url + "media/a/preview?size=512");
		expect(visible.coverPath).toBe(url + "media/c/preview?size=2048");
		expect(visible.spokenLanguages).toEqual(profile.spokenLanguages);
		expect(visible.links).toEqual(profile.links);
	});
	it("preserves order during registration and sends explicit clears in a single PATCH", async () => {
		const links = [
			...profile.links,
			{ label: "Sketches", url: "http://example.test/2" },
		];
		const body = createRegisterFormData({
			request: {
				links,
				email: "hello@example.test",
				password: "pass1234",
				roleKey: "CLIENT",
			},
		});
		expect(JSON.parse(String(body.get("request"))).links).toEqual(links);
		const initialValues = {
			display_name: "Ki",
			username: "ki",
			pronouns: "He/Him",
			timeZone: profile.timeZone,
			spokenLanguages: profile.spokenLanguages,
			links,
			paymentLinks: profile.links,
		};
		await saveProfileSettings({
			initialValues,
			values: {
				...initialValues,
				pronouns: "",
				timeZone: "",
				spokenLanguages: [],
				paymentLinks: [],
				links: [],
			},
		});
		expect(calls()).toEqual([
			[
				"PATCH users/me",
				{
					pronouns: "",
					timeZone: "",
					spokenLanguages: [],
					paymentLinks: [],
					links: [],
				},
			],
		]);
	});
	it("refuses invalid details before uploading anything", async () => {
		const initialValues = { display_name: "Ki", username: "ki" };
		for (const patch of [
			{ pronouns: "x".repeat(51) },
			{ timeZone: "bad/zone" },
			{
				spokenLanguages: [
					{ locale: "pl", experience: "native" },
					{ locale: "PL", experience: "basic" },
				],
			},
			{ links: Array(11).fill(profile.links[0]) },
			{
				paymentLinks: [
					profile.links[0],
					{ label: "Bad", url: "http://example.com" },
				],
			},
		]) {
			expect(
				profileSettingsSchema.safeParse({ ...initialValues, ...patch }).success,
			).toBe(false);
		}
		expect(
			profileSettingsSchema.safeParse({
				...initialValues,
				bio: "a".repeat(300),
				isPremium: true,
			}).success,
		).toBe(true);
		expect(
			profileSettingsSchema.safeParse({
				...initialValues,
				bio: "a".repeat(301),
				isPremium: true,
			}).success,
		).toBe(false);
		expect(request).not.toHaveBeenCalled();
	});
	it("uses the v1 prefix once and keeps handle and thought writes separate", async () => {
		vi.stubEnv("VITE_API_URL", "https://local.test/api");
		await usernameAvailability("New_Name");
		await changeUsername("New_Name");
		await saveThought(" hello ");
		await removeThought();
		expect(calls()).toEqual([
			["GET users/me/username-availability?username=New_Name", null],
			["PUT users/me/username", { username: "New_Name" }],
			["PUT users/me/thought", { text: "hello" }],
			["DELETE users/me/thought", null],
		]);
	});
	it("targets a stable user id and requests the private block list", async () => {
		await getRelationship("abc");
		await setFollowing("abc", true);
		await setFollowing("abc", false);
		await setBlocked("abc", true);
		await listBlocks(1);
		await setBlocked("abc", false);
		expect(calls().map(([path]) => path)).toEqual([
			"GET users/abc/relationship",
			"PUT users/abc/follow",
			"DELETE users/abc/follow",
			"PUT users/abc/block",
			"GET users/me/blocks?page=1",
			"DELETE users/abc/block",
		]);
	});
	it("supports likes, private bookmarks, one-level replies and edits", async () => {
		await setLike("p", true);
		await setLike("p", false);
		await setBookmark("p", true);
		await setBookmark("p", false);
		request.mockResolvedValueOnce(Response.json({ content: [] }));
		await listBookmarks(0);
		await listComments("p", 1, "c");
		await createComment("p", " reply ", "c");
		await editComment("r", "edited");
		await deleteComment("r");
		expect(calls()).toEqual([
			["PUT portfolio/posts/p/like", null],
			["DELETE portfolio/posts/p/like", null],
			["PUT portfolio/posts/p/bookmark", null],
			["DELETE portfolio/posts/p/bookmark", null],
			["GET portfolio/me/bookmarks?page=0", null],
			["GET portfolio/posts/p/comments/c/replies?page=1", null],
			[
				"POST portfolio/posts/p/comments",
				{ text: "reply", parentCommentId: "c" },
			],
			["PATCH portfolio/comments/r", { text: "edited" }],
			["DELETE portfolio/comments/r", null],
		]);
	});
	it("uses the supplied full-size folder cover before falling back to previews", () => {
		const thumb = { path: "/tiny.png" };
		expect(folderImage({ id: "cover", path: "/full.png" }, thumb)).toBe(
			"/full.png",
		);
		expect(folderImage({ id: "cover" }, thumb)).toBe(
			mediaPreview("cover", 1024),
		);
		expect(folderImage(undefined, thumb)).toBe("/tiny.png");
	});
	it("does not fetch an original when browsing", async () => {
		const preview = postPreview({
			id: "row",
			mediaType: "IMAGE",
			fullSize: { id: "art", path: "https://example.test/4k" },
		});
		expect(preview).toBe(mediaPreview("art", 512));
		expect(request).not.toHaveBeenCalled();
		request.mockResolvedValueOnce(
			Response.json({ url: "https://example.test/4k" }),
		);
		expect(await getOriginal("art")).toBe("https://example.test/4k");
		expect(calls()[0]).toEqual(["GET media/art/original", null]);
	});
	it("keeps requests, optional receipt sharing and unread positions distinct", async () => {
		await getChatSettings();
		await updateChatSettings({ dmPolicy: "OFF" });
		await updateChatSettings({ readReceiptsEnabled: true });
		await getRequests({ page: 0 });
		await respondToRequest("a", "accept");
		await respondToRequest("b", "decline");
		await postConversationRead("a", "seen");
		await getReceipt("a");
		expect(calls()).toEqual([
			["GET chat/settings", null],
			["PUT chat/settings", { dmPolicy: "OFF" }],
			["PUT chat/settings", { readReceiptsEnabled: true }],
			["GET chat/conversations/requests?page=0", null],
			["POST chat/conversations/a/request/accept", null],
			["POST chat/conversations/b/request/decline", null],
			["POST chat/conversations/a/read", { lastMessageId: "seen" }],
			["GET chat/conversations/a/read-receipt", null],
		]);
	});
	it("reads the delivery matrix and updates individual events and groups by channel", async () => {
		await getNotificationPreferences();
		await setNotificationPreference({
			eventType: "MESSAGE_RECEIVED",
			channel: "TELEGRAM",
			enabled: true,
		});
		await setNotificationPreference({
			group: "COMMISSION",
			channel: "EMAIL",
			enabled: false,
		});
		await setNotificationPreference({
			group: "PAYMENT",
			channel: "SMS",
			enabled: true,
		});
		expect(calls()).toEqual([
			["GET notifications/preferences", null],
			[
				"PUT notifications/preferences/MESSAGE_RECEIVED/TELEGRAM",
				{ enabled: true },
			],
			[
				"PUT notifications/preferences/groups/COMMISSION/EMAIL",
				{ enabled: false },
			],
			["PUT notifications/preferences/groups/PAYMENT/SMS", { enabled: true }],
		]);
	});
	it("marks one notification or the entire inbox read", async () => {
		await getInbox(2);
		await getUnread();
		await readNotification("n");
		await readAllNotifications();
		expect(calls().map(([path]) => path)).toEqual([
			"GET notifications/inbox?page=2",
			"GET notifications/inbox/unread-count",
			"POST notifications/inbox/n/read",
			"POST notifications/inbox/read-all",
		]);
	});
	it("allows cover proportions and checks both images before starting an upload", async () => {
		let width = 512,
			height = 128;
		vi.stubGlobal(
			"Image",
			class {
				naturalWidth = width;
				naturalHeight = height;
				async decode() {}
			},
		);
		await expect(checkImageSize("cover", true)).resolves.toBeUndefined();
		await expect(checkImageSize("avatar")).rejects.toThrow("dimensions");
		height = 512;
		width = 4096;
		await expect(checkImageSize("art")).resolves.toBeUndefined();
		width = 4097;
		await expect(checkImageSize("art")).rejects.toThrow("dimensions");
		width = 511;
		const initialValues = { display_name: "Artist", username: "artist" };
		await expect(
			saveProfileSettings({
				initialValues,
				values: { ...initialValues, avatar_url: "data:image/png;base64,QQ==" },
			}),
		).rejects.toThrow("dimensions");
		expect(request).not.toHaveBeenCalled();
	});
	it("accepts a 4,000 character DM and rejects longer messages", () => {
		expect(
			messageComposerSchema.safeParse({ body: "a".repeat(4000) }).success,
		).toBe(true);
		expect(
			messageComposerSchema.safeParse({ body: "a".repeat(4001) }).success,
		).toBe(false);
	});
	it("explains the failed edge without showing unrelated size limits", async () => {
		const i18n = createInstance();
		await i18n.init({ lng: "en", resources: { en: { translation: en } } });
		const message = (detected?: object, limits?: object) =>
			mediaError(
				new ApiFetchError(
					new Response(null, { status: 422 }),
					JSON.stringify({ errorCode: "MEDIA_DIMENSIONS_OUT_OF_RANGE", detected, limits }),
				),
				i18n.t.bind(i18n),
			);
		expect(message({ widthPx: 1500, heightPx: 500 })).toBe(
			"Increase height by 12 px. 1500 × 500 px · Minimum height 512 px",
		);
		expect(message({ width: 511, height: 900 })).toContain("Increase width by 1 px");
		expect(message({ width: 4097, height: 820 })).toContain("Reduce width by 1 px");
		expect(message({ width: 840, height: 4100 })).toContain("Reduce height by 4 px");
		expect(message({ width: 740, height: 600 }, { minShortEdgePx: 640 })).toContain(
			"Increase height by 40 px",
		);
		expect(message({ width: 4800, height: 5100 })).toContain("Maximum 4096 × 4096");
		expect(message({ width: 4400, height: 320 })).toContain("512 × 512");
		expect(message()).toContain("4096 × 4096");
		expect(message({ width: "bad", height: 320 })).not.toContain("bad");
	});
	it("reports actual image dimensions and distinguishes animated media restrictions", async () => {
		const i18n = createInstance();
		await i18n.init({ lng: "en", resources: { en: { translation: en } } });
		const message = (code: string) =>
			mediaError(
				new ApiFetchError(
					new Response(null, { status: 422 }),
					JSON.stringify({
						code,
						context: "COVER",
						detected: { width: 200, height: 100 },
					}),
				),
				i18n.t.bind(i18n),
			);
		expect(message("MEDIA_DIMENSIONS_OUT_OF_RANGE")).toContain("200 × 100");
		expect(message("MEDIA_DIMENSIONS_OUT_OF_RANGE")).toContain("512 × 128");
		expect(message("ANIMATED_MEDIA_NOT_AVAILABLE")).toContain("yet");
		expect(message("ANIMATED_MEDIA_REQUIRES_PLUS")).toContain("Familiar +");
	});
});
