import { IconExpand } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconExpand";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
	useGetChatConversations,
	useGetChatMessages,
} from "@/hooks/chat/use-chat";
import { getLocaleParam } from "@/lib/i18n";
import { ChatPanel } from "./chat-panel";
import { ChatSidebar } from "./chat-sidebar";
import { defaultPage } from "./constants";

export default function QuickInbox({
	inbox,
	viewerId,
	onExpand,
}: {
	inbox: ReturnType<typeof useGetChatConversations>;
	viewerId: string;
	onExpand: () => void;
}) {
	const { t, i18n } = useTranslation();
	const locale = getLocaleParam(i18n.language);
	const [query, setQuery] = useState("");
	const [id, setId] = useState<string | null>(null);
	const requests = useGetChatConversations(defaultPage, viewerId, true);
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
	const selected = conversations.find((entry) => entry.id === id);
	const messages = useGetChatMessages(
		selected?.id ?? null,
		defaultPage,
		viewerId,
	);
	const unread = selected?.unreadCount ?? 0;

	const expandLabel = t("ui.open_full_chat");
	const expand = (
		<Button asChild variant="ghost" size="icon-lg">
			<Link
				{...(selected
					? {
							to: "/{-$locale}/chat/conversation/$conversationId" as const,
							params: { locale, conversationId: selected.id },
						}
					: { to: "/{-$locale}/chat" as const, params: { locale } })}
				search={{}}
				aria-label={expandLabel}
				title={expandLabel}
				onClick={onExpand}
			>
				<IconExpand aria-hidden="true" className="size-4.5" />
			</Link>
		</Button>
	);
	if (selected)
		return (
			<ChatPanel
				conversation={selected}
				key={selected.id}
				headerAction={expand}
				hasSelection
				participant={selected.otherParticipant}
				conversationId={selected.id}
				messages={messages.messagesData?.content ?? []}
				unreadCount={unread}
				isPending={messages.isLoading}
				error={messages.error}
				onRetry={() => void messages.refetch()}
				onSent={setId}
				onBack={() => setId(null)}
			/>
		);
	return (
		<ChatSidebar
			requests={requests}
			headerAction={expand}
			conversations={conversations}
			activeConversationId={null}
			searchQuery={query}
			onSearchChange={setQuery}
			onSelectConversation={setId}
			isPending={inbox.isLoading}
			error={inbox.error}
			onRetry={() => void inbox.refetch()}
			isLoadingMore={inbox.isFetchingNextPage}
			onLoadMore={
				inbox.hasNextPage ? () => void inbox.fetchNextPage() : undefined
			}
		/>
	);
}
