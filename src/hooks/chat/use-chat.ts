import {
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";

import {
	getChatConversations,
	getRequests,
	getChatMessages,
	getChatMessagesSince,
	postChatMessage,
	postConversationDirect,
	postConversationRead,
	postOpenConversationForRequest,
} from "@/api/chat/chat";
import type {
	TChatConversation,
	TChatMessage,
	TChatMessagePage,
	TSendChatMessageVariables,
} from "@/api/chat/chat-types";
import { uploadMediaAndGetJobIds } from "@/api/media/media";
import type { TPaginationQuery } from "@/types/pagination";

export const chatQueryKeys = {
	all: ["chat"] as const,
	conversationsRoot: () => ["chat", "conversations"] as const,
	conversations: (params: TPaginationQuery) =>
		["chat", "conversations", params] as const,
	messagesRoot: (conversationId: string) =>
		["chat", "messages", conversationId] as const,
	messages: (conversationId: string, params: TPaginationQuery) =>
		["chat", "messages", conversationId, params] as const,
	messagesSince: (conversationId: string, after: Date) =>
		["chat", "messages", conversationId, "since", after.toISOString()] as const,
};

export function useGetChatConversations(
	params: TPaginationQuery,
	viewerId: string | undefined,
	requests = false,
) {
	return useInfiniteQuery({
		queryKey: [...chatQueryKeys.conversations(params), viewerId, requests],
		initialPageParam: 0,
		queryFn: ({ pageParam }) =>
			(requests ? getRequests : getChatConversations)({
				...params,
				page: pageParam,
			}),
		// Navigation and the open inbox share the same regular conversation list.
		staleTime: requests ? 0 : 15_000,
		refetchInterval: 30_000,
		getNextPageParam: (last, _pages, page) =>
			!last.last && last.content.length && page + 1 < last.totalPages
				? page + 1
				: undefined,
		enabled: Boolean(viewerId),
	});
}

export function useGetChatMessages(
	conversationId: string | null | undefined,
	params: TPaginationQuery,
	viewerId: string | undefined,
) {
	const query = useQuery<TChatMessagePage, Error>({
		queryKey: [
			...chatQueryKeys.messages(conversationId ?? "", params),
			viewerId,
		],
		gcTime: 0,
		refetchInterval: 10000,
		queryFn: () => {
			if (!conversationId) {
				throw new Error("conversationId is required");
			}
			return getChatMessages(conversationId, params);
		},
		enabled: Boolean(viewerId && conversationId),
	});

	return {
		messagesData: query.data,
		isMessagesPending: query.isPending,
		messagesError: query.error,
		...query,
	};
}

export function useGetChatMessagesSince(
	conversationId: string | null | undefined,
	after: Date | null | undefined,
	viewerId: string | undefined,
) {
	const query = useQuery<TChatMessage[], Error>({
		queryKey: [
			...chatQueryKeys.messagesSince(
				conversationId ?? "",
				after ?? new Date(0),
			),
			viewerId,
		],
		gcTime: 0,
		queryFn: () => {
			if (!conversationId || !after) {
				throw new Error("conversationId and after date are required");
			}
			return getChatMessagesSince(conversationId, after);
		},
		enabled: Boolean(viewerId && conversationId && after),
	});

	return {
		messagesData: query.data,
		isMessagesPending: query.isPending,
		messagesError: query.error,
		...query,
	};
}

export function usePostChatMessage(
	conversationId: string | null,
	recipientId?: string,
) {
	const queryClient = useQueryClient();

	return useMutation<TChatMessage, Error, TSendChatMessageVariables>({
		mutationFn: async ({ files = [], jobIds = [], body }) => {
			const uploadedJobIds = await uploadMediaAndGetJobIds(files);
			const nextJobIds = [...jobIds, ...uploadedJobIds];

			const id =
				conversationId ??
				(recipientId && (await postConversationDirect(recipientId)).id);
			if (!id) throw new Error("Missing message recipient");
			return postChatMessage(id, {
				body: body.trim(),
				...(nextJobIds.length ? { jobIds: nextJobIds } : null),
			});
		},
		onSuccess: async (message) => {
			await Promise.all([
				queryClient.invalidateQueries({
					queryKey: chatQueryKeys.conversationsRoot(),
				}),
				queryClient.invalidateQueries({
					queryKey: chatQueryKeys.messagesRoot(message.conversationId),
				}),
			]);
		},
	});
}

export function usePostConversationRead() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({
			conversationId,
			lastMessageId,
		}: {
			conversationId: string;
			lastMessageId: string;
		}) => postConversationRead(conversationId, lastMessageId),
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: chatQueryKeys.conversationsRoot(),
			});
		},
	});
}

export function usePostOpenConversationForRequest() {
	const queryClient = useQueryClient();

	return useMutation<TChatConversation, Error, string>({
		mutationFn: (commissionRequestId) =>
			postOpenConversationForRequest(commissionRequestId),
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: chatQueryKeys.conversationsRoot(),
			});
		},
	});
}
