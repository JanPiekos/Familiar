import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Outlet, useParams } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { findChatConversation, getRequests } from "@/api/chat/chat";
import { ChatPanel } from "@/components/layout/chat/chat-panel";
import { ChatSidebar } from "@/components/layout/chat/chat-sidebar";
import { defaultPage } from "@/components/layout/chat/constants";
import {
	chatQueryKeys,
	useGetChatConversations,
	useGetChatMessages,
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
	const requests = useGetChatConversations(defaultPage, user?.userId, true);
	const conversations = useMemo(
		() => [
			...new Map(
				[...(inbox.data?.pages ?? []), ...(requests.data?.pages ?? [])]
					.flatMap((page) => page.content)
					.map((row) => [row.id, row]),
			).values(),
		],
		[inbox.data, requests.data],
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
		queryFn: async () => {
			const [regular, request] = await Promise.all([
				inbox.hasNextPage
					? findChatConversation(
							matches,
							inbox.data?.pages.length,
							defaultPage.size,
						)
					: null,
				requests.hasNextPage
					? findChatConversation(
							matches,
							requests.data?.pages.length,
							defaultPage.size,
							getRequests,
						)
					: null,
			]);
			return regular ?? request;
		},
		enabled:
			selected &&
			!listed &&
			!inbox.isLoading &&
			!requests.isLoading &&
			Boolean(inbox.hasNextPage || requests.hasNextPage),
	});
	const conversation = listed ?? older.data;
	const recipient = useUserById(
		recipientId ?? "",
		Boolean(recipientId && !conversation),
	);
	const participant =
		conversation?.otherParticipant ?? recipient.user ?? undefined;
	const id = conversation?.id ?? conversationId ?? null;
	const messages = useGetChatMessages(id, defaultPage, user?.userId);
	const unread = conversation?.unreadCount ?? 0;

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
			requests.isLoading ||
			older.isFetching ||
			Boolean(recipientId && recipient.isLoading));
	const lookupError =
		!conversation &&
		(inbox.error ?? requests.error ?? older.error ?? recipient.error);
	return (
		<div className="flex h-full min-h-0 min-w-0 flex-1 md:gap-3">
			<ChatSidebar
				requests={requests}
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
				conversation={conversation}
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
						if (requests.error) void requests.refetch();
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
