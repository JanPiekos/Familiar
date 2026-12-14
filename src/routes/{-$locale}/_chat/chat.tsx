import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Outlet, useParams } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { findChatConversation } from "@/api/chat/chat";
import { ChatPanel } from "@/components/layout/chat/chat-panel";
import { ChatSidebar } from "@/components/layout/chat/chat-sidebar";
import { defaultPage } from "@/components/layout/chat/constants";
import {
	chatQueryKeys,
	useGetChatConversations,
	useGetChatMessages,
	usePostConversationRead,
} from "@/hooks/chat/use-chat";
import { useUserById } from "@/hooks/user/use-user";
import { useAuth } from "@/providers/auth";

export const Route = createFileRoute("/{-$locale}/_chat/chat")({
	validateSearch: (search): { to?: string } =>
		typeof search.to === "string" &&
		/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(search.to)
			? { to: search.to.toLowerCase() }
			: {},
	component: ChatRoute,
});

function ChatRoute() {
	const navigate = Route.useNavigate();
	const { locale, conversationId } = useParams({ strict: false });
	const { to } = Route.useSearch();
	const { user, isPending: authPending } = useAuth();
	const recipientId =
		!conversationId && user && to !== user.userId ? to : undefined;
	const selected = Boolean(conversationId || recipientId);
	const [searchQuery, setSearchQuery] = useState("");
	const inbox = useGetChatConversations(defaultPage, user?.userId);
	const conversations = useMemo(
		() => inbox.data?.pages.flatMap((page) => page.content) ?? [],
		[inbox.data],
	);
	const matches = (chat: (typeof conversations)[number]) =>
		conversationId
			? chat.id === conversationId
			: !chat.commissionRequestId &&
				chat.otherParticipant.userId.toLowerCase() === recipientId;
	const listed = selected ? conversations.find(matches) : undefined;
	// A profile link can point to a conversation older than the loaded inbox pages.
	const older = useQuery({
		queryKey: [
			...chatQueryKeys.conversationsRoot(),
			"lookup",
			user?.userId,
			conversationId,
			recipientId,
		],
		queryFn: () =>
			findChatConversation(matches, inbox.data?.pages.length, defaultPage.size),
		enabled: selected && !listed && Boolean(inbox.hasNextPage),
	});
	const conversation = listed ?? older.data;
	const recipient = useUserById(
		recipientId ?? "",
		Boolean(recipientId && !conversation),
	);
	const participant =
		conversation?.otherParticipant ?? recipient.user ?? undefined;
	const id = conversation?.id ?? conversationId ?? null;
	const messages = useGetChatMessages(id, defaultPage);
	const { mutate: markRead } = usePostConversationRead();
	const unread = conversation?.unreadCount ?? 0;
	useEffect(() => {
		if (id && unread > 0) markRead(id);
	}, [id, unread, markRead]);

	function openConversation(nextId: string, replace = false) {
		void navigate({
			to: "/{-$locale}/chat/conversation/$conversationId",
			params: { locale, conversationId: nextId },
			search: {},
			replace,
		});
	}
	function back() {
		void navigate({ to: "/{-$locale}/chat", params: { locale }, search: {} });
	}

	const resolving =
		!conversation &&
		(authPending ||
			inbox.isLoading ||
			older.isFetching ||
			Boolean(recipientId && recipient.isLoading));
	const lookupError =
		!conversation && (inbox.error ?? older.error ?? recipient.error);
	return (
		<div className="flex h-full min-h-0 min-w-0 flex-1 md:gap-3">
			<ChatSidebar
				conversations={conversations}
				activeConversationId={id}
				isThreadOpen={selected}
				searchQuery={searchQuery}
				isPending={authPending || inbox.isLoading}
				error={inbox.error}
				onRetry={() => void inbox.refetch()}
				onLoadMore={
					inbox.hasNextPage ? () => void inbox.fetchNextPage() : undefined
				}
				isLoadingMore={inbox.isFetchingNextPage}
				onSearchChange={setSearchQuery}
				onSelectConversation={openConversation}
			/>
			<ChatPanel
				key={recipientId ?? conversationId ?? "inbox"}
				hasSelection={selected}
				participant={participant}
				recipientId={recipientId}
				conversationId={id}
				messages={messages.messagesData?.content ?? []}
				unreadCount={unread}
				isPending={resolving || Boolean(id && messages.isLoading)}
				error={lookupError || messages.error}
				onRetry={() => {
					if (lookupError) {
						if (inbox.error) void inbox.refetch();
						if (older.error) void older.refetch();
						if (recipient.error) void recipient.refetch();
					} else if (id) void messages.refetch();
				}}
				onBack={back}
				onSent={(sentId) => {
					if (recipientId) openConversation(sentId, true);
				}}
			/>
			<Outlet />
		</div>
	);
}
