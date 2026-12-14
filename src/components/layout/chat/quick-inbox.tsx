import { IconExpand } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconExpand";
import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
	useGetChatConversations,
	useGetChatMessages,
	usePostConversationRead,
} from "@/hooks/chat/use-chat";
import { getLocaleParam } from "@/lib/i18n";
import { ChatPanel } from "./chat-panel";
import { ChatSidebar } from "./chat-sidebar";
import { defaultPage } from "./constants";

export default function QuickInbox({
	viewerId,
	onExpand,
}: {
	viewerId: string;
	onExpand: () => void;
}) {
	const { t, i18n } = useTranslation();
	const locale = getLocaleParam(i18n.language);
	const [query, setQuery] = useState("");
	const [id, setId] = useState<string | null>(null);
	const inbox = useGetChatConversations(defaultPage, viewerId);
	const conversations = useMemo(
		() => inbox.data?.pages.flatMap((page) => page.content) ?? [],
		[inbox.data],
	);
	const selected = conversations.find((entry) => entry.id === id);
	const messages = useGetChatMessages(selected?.id ?? null, defaultPage);
	const { mutate: markRead } = usePostConversationRead();
	const unread = selected?.unreadCount ?? 0;
	useEffect(() => {
		if (id && unread > 0) markRead(id);
	}, [id, unread, markRead]);

	const expand = (
		<Button
			asChild
			variant="secondary"
			size="xl"
			className="h-11 max-w-full gap-2 px-3"
		>
			<Link
				{...(selected
					? {
							to: "/{-$locale}/chat/conversation/$conversationId" as const,
							params: { locale, conversationId: selected.id },
						}
					: { to: "/{-$locale}/chat" as const, params: { locale } })}
				search={{}}
				onClick={onExpand}
			>
				<IconExpand aria-hidden="true" />
				{t("ui.open_full_chat")}
			</Link>
		</Button>
	);
	if (selected)
		return (
			<ChatPanel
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
