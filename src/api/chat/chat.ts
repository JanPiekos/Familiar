import { ApiFetchError, apiFetch } from "@/lib/fetch";
import type { TPaginationQuery } from "@/types/pagination";

import type {
	ChatSettings,
	ReadReceipt,
	TChatConversation,
	TChatConversationPage,
	TChatMessage,
	TChatMessagePage,
	TSendChatMessageRequest,
} from "./chat-types";

export async function getChatConversations(
	params: TPaginationQuery,
	signal?: AbortSignal,
) {
	return apiFetch<TChatConversationPage>("chat/conversations", {
		params,
		signal,
	});
}

export async function getChatMessages(
	conversationId: string,
	params: TPaginationQuery,
) {
	return apiFetch<TChatMessagePage>(
		`chat/conversations/${conversationId}/messages`,
		{
			params,
		},
	);
}

export function postChatMessage(
	conversationId: string,
	data: TSendChatMessageRequest,
) {
	return apiFetch<TChatMessage>(
		`chat/conversations/${conversationId}/messages`,
		{
			method: "POST",
			body: JSON.stringify({
				body: data.body,
				...(data.jobIds?.length ? { jobIds: data.jobIds } : null),
			}),
		},
	);
}

export async function getChatMessagesSince(
	conversationId: string,
	after: Date,
) {
	return apiFetch<TChatMessage[]>(
		`chat/conversations/${conversationId}/messages/since`,
		{
			params: {
				after: after.toISOString(),
			},
		},
	);
}

export function postConversationRead(
	conversationId: string,
	lastMessageId?: string,
) {
	return apiFetch<void>(`chat/conversations/${conversationId}/read`, {
		method: "POST",
		body: lastMessageId ? JSON.stringify({ lastMessageId }) : undefined,
	});
}
export const getChatSettings = () => apiFetch<ChatSettings>("chat/settings");
export const updateChatSettings = (patch: Partial<ChatSettings>) =>
	apiFetch<ChatSettings>("chat/settings", {
		method: "PUT",
		body: JSON.stringify(patch),
	});
export const getReceipt = (id: string) =>
	apiFetch<ReadReceipt>(
		`chat/conversations/${encodeURIComponent(id)}/read-receipt`,
	);
export const getRequests = (params: TPaginationQuery) =>
	apiFetch<TChatConversationPage>("chat/conversations/requests", { params });
export const respondToRequest = (id: string, action: "accept" | "decline") =>
	apiFetch<TChatConversation | void>(
		`chat/conversations/${encodeURIComponent(id)}/request/${action}`,
		{ method: "POST" },
	);

export async function findChatConversation(
	matches: (conversation: TChatConversation) => boolean,
	startPage = 0,
	size = 100,
	list = getChatConversations,
) {
	for (let page = startPage; ; page += 1) {
		const conversations = await list({ page, size });
		const match = conversations.content.find(matches);
		if (match) return match;
		if (
			conversations.last ||
			conversations.content.length === 0 ||
			page + 1 >= conversations.totalPages
		)
			return null;
	}
}

function findDirectConversation(recipientId: string) {
	return findChatConversation(
		(chat) =>
			Boolean(chat.id) &&
			chat.commissionRequestId == null &&
			chat.otherParticipant.userId.toLowerCase() === recipientId,
	);
}

export async function postConversationDirect(otherUserId: string) {
	const recipientId = otherUserId?.trim().toLowerCase();
	if (
		!recipientId ||
		!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
			recipientId,
		)
	) {
		throw new Error(
			"A valid recipient user ID is required to start a conversation.",
		);
	}

	// Opening an existing chat does not require the third-party create endpoint.
	try {
		const existing = await findDirectConversation(recipientId);
		if (existing) return existing;
	} catch (error) {
		if (
			error instanceof ApiFetchError &&
			(error.status === 401 || error.status === 403)
		)
			throw error;
		// A failed list request must not prevent the normal create request.
	}

	try {
		return await apiFetch<TChatConversation>("chat/conversations/direct", {
			method: "POST",
			body: JSON.stringify({ otherUserId: recipientId }),
		});
	} catch (error) {
		if (error instanceof ApiFetchError && error.status >= 500) {
			// Creation may have committed before response serialization failed. Read back
			// once, without retrying the POST and risking a duplicate conversation.
			const created = await findDirectConversation(recipientId).catch(
				() => null,
			);
			if (created) return created;
		}
		throw error;
	}
}

export async function postOpenConversationForRequest(
	commissionRequestId: string,
) {
	return apiFetch<TChatConversation>(
		`chat/conversations/for-request/${commissionRequestId}`,
		{
			method: "POST",
		},
	);
}
