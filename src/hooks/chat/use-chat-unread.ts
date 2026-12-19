import { useQuery } from "@tanstack/react-query";
import { getChatConversations } from "@/api/chat/chat";
import type { TChatConversation } from "@/api/chat/chat-types";
import { chatQueryKeys, type useGetChatConversations } from "./use-chat";

function countUnread(rows: TChatConversation[], seen: Set<string>) {
	let count = 0;
	for (const row of rows) {
		if (seen.has(row.id) || row.messageRequest === "RECEIVED") continue;
		seen.add(row.id);
		if (row.unreadCount > 0) count += row.unreadCount;
	}
	return count;
}

export function useChatUnread(
	viewerId: string,
	inbox: Pick<
		ReturnType<typeof useGetChatConversations>,
		"data" | "hasNextPage"
	>,
	size: number,
) {
	const pages = inbox.data?.pages ?? [];
	const seen = new Set<string>();
	let unread = 0;
	for (const page of pages) unread += countUnread(page.content, seen);

	// Chat has no total-unread endpoint. Cache just the remaining count, so
	// opening the inbox still loads its normal pages on demand.
	const needsOlder = Boolean(viewerId && inbox.hasNextPage && unread <= 99);
	const boundary = pages.at(-1)?.content.at(-1)?.id;
	const older = useQuery({
		queryKey: [
			...chatQueryKeys.conversationsRoot(),
			"unread",
			viewerId,
			size,
			pages.length,
			boundary,
		],
		enabled: needsOlder,
		queryFn: async ({ signal }) => {
			const counted = new Set(seen);
			let count = 0;
			for (let page = pages.length; ; page++) {
				const result = await getChatConversations({ page, size }, signal);
				count += countUnread(result.content, counted);
				if (
					count > 99 ||
					result.last ||
					!result.content.length ||
					!(page + 1 < result.totalPages)
				)
					return count;
			}
		},
		staleTime: 60_000,
		refetchInterval: 5 * 60_000,
		retry: false,
	});
	return unread + (needsOlder ? (older.data ?? 0) : 0);
}
