import { apiFetch } from "@/lib/fetch";
import type { TPagination } from "@/types/pagination";
export type InboxNotification = {
	id: string;
	type:
		| "FOLLOW"
		| "LIKE"
		| "COMMENT"
		| "REPLY"
		| "MENTION"
		| "COMMISSION_ALERT"
		| "NEW_MESSAGE";
	subtype?: string;
	actorUserIds: string[];
	targetType: "USER" | "POST" | "CONVERSATION" | "COMMISSION_REQUEST";
	targetId: string;
	createdAt: string;
	readAt?: string | null;
};
export const getInbox = (page: number) =>
	apiFetch<TPagination<InboxNotification>>("notifications/inbox", {
		params: { page },
	});
export const getUnread = () =>
	apiFetch<{ unreadCount: number }>("notifications/inbox/unread-count");
export const readNotification = (id: string) =>
	apiFetch<void>("notifications/inbox/" + encodeURIComponent(id) + "/read", {
		method: "POST",
	});
export const readAllNotifications = () =>
	apiFetch<void>("notifications/inbox/read-all", { method: "POST" });

export const notificationChannels = ["EMAIL", "SMS", "TELEGRAM"] as const;
export type NotificationChannel = (typeof notificationChannels)[number];

export const notificationGroups = {
	COMMISSION: [
		"COMMISSION_REQUEST_RECEIVED",
		"COMMISSION_ACCEPTED",
		"COMMISSION_REJECTED",
	],
	PAYMENT: ["PAYMENT_CONFIRMED", "PAYMENT_FAILED"],
	MESSAGING: ["MESSAGE_RECEIVED"],
} as const;
export type NotificationGroup = keyof typeof notificationGroups;
export type NotificationEvent =
	(typeof notificationGroups)[NotificationGroup][number];

export type NotificationPreference = {
	channel: NotificationChannel;
	eventType: NotificationEvent;
	enabled: boolean;
};

export type NotificationPreferenceChange =
	| NotificationPreference
	| {
			channel: NotificationChannel;
			group: NotificationGroup;
			enabled: boolean;
	  };

export function getNotificationPreferences(signal?: AbortSignal) {
	return apiFetch<NotificationPreference[]>("notifications/preferences", {
		signal,
	});
}

export function setNotificationPreference(
	change: NotificationPreferenceChange,
) {
	const target =
		"group" in change ? `groups/${change.group}` : change.eventType;
	return apiFetch<void>(
		`notifications/preferences/${target}/${change.channel}`,
		{
			method: "PUT",
			body: JSON.stringify({ enabled: change.enabled }),
		},
	);
}
