import { IconArrowDown } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowDown";
import { IconBubble2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBubble2";
import { IconExclamationCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconExclamationCircle";
import { IconInboxChecked } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconInboxChecked";
import { IconMagnifyingGlass } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMagnifyingGlass";
import { IconRotate360Left } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconRotate360Left";
import type { TFunction } from "i18next";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { IconComponent } from "@/components/icons/icons-props";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { InboxEmptyState, InboxHeader } from "../inbox-header";
import { ChatSidebarList } from "./chat-sidebar-list";
import { ChatListSkeleton } from "./chat-skeletons";
import type { ChatSidebarProps } from "./types";

type ChatSidebarTab = "direct" | "requests";
type ChatSidebarConversation = ChatSidebarProps["conversations"][number];

function isRequestConversation(conversation: ChatSidebarConversation) {
	return conversation.messageRequest === "RECEIVED";
}

function getConversationTab(
	conversation: ChatSidebarConversation | undefined,
): ChatSidebarTab {
	return conversation && isRequestConversation(conversation)
		? "requests"
		: "direct";
}

function filterConversations(
	conversations: ChatSidebarConversation[],
	searchQuery: string,
) {
	const query = searchQuery.trim().toLowerCase();

	if (!query) {
		return conversations;
	}

	return conversations.filter((conversation) => {
		const title = conversation.otherParticipant.displayName.toLowerCase();
		const username = conversation.otherParticipant.username.toLowerCase();
		const lastMessage = (conversation.lastMessagePreview ?? "").toLowerCase();

		return (
			title.includes(query) ||
			username.includes(query) ||
			lastMessage.includes(query)
		);
	});
}

function getEmptyState(tab: ChatSidebarTab, searchQuery: string, t: TFunction) {
	const hasSearch = searchQuery.trim().length > 0;
	if (hasSearch) {
		return {
			title: t("ui.no_conversations_found", "No matching conversations"),
			description: t("ui.try_a_different_search", "Try a different search."),
		};
	}

	if (tab === "requests") {
		return {
			title: t("community.noneRequests"),
			description: t("community.requestHint"),
		};
	}

	return {
		title: t("ui.no_direct_messages_found", "No conversations yet"),
		description: t(
			"ui.start_a_new_conversation",
			"Start a conversation from someone’s profile.",
		),
	};
}

function SidebarConversationScroller({
	activeConversationId,
	conversations,
	emptyDescription,
	emptyTitle,
	emptyIcon,
	error,
	isPending,
	onSelectConversation,
}: {
	activeConversationId: string | null;
	conversations: ChatSidebarConversation[];
	emptyDescription: string;
	emptyTitle: string;
	emptyIcon: IconComponent;
	error: Error | null;
	isPending: boolean;
	onSelectConversation: (conversationId: string) => void;
}) {
	const { t } = useTranslation();
	return (
		<ScrollArea className="h-full min-h-0">
			{conversations.length > 0 ? (
				<div className="flex flex-col gap-1 p-(--chat-row-inset) [contain:inline-size]">
					<ChatSidebarList
						conversations={conversations}
						activeConversationId={activeConversationId}
						onSelectConversation={onSelectConversation}
					/>
				</div>
			) : isPending && !error ? (
				<ChatListSkeleton />
			) : (
				<InboxEmptyState
					title={
						error
							? t(
									"ui.could_not_load_conversations",
									"Could not load conversations.",
								)
							: emptyTitle
					}
					icon={error ? IconExclamationCircle : emptyIcon}
					description={error ? t("ui.chat_retry_hint") : emptyDescription}
				/>
			)}
		</ScrollArea>
	);
}

export function ChatSidebar({
	headerAction,
	conversations,
	activeConversationId,
	requests,
	isThreadOpen = Boolean(activeConversationId),
	onLoadMore,
	isLoadingMore,
	onRetry,
	searchQuery,
	isPending,
	error,
	onSearchChange,
	onSelectConversation,
}: ChatSidebarProps) {
	const { t } = useTranslation();
	const [activeTab, setActiveTab] = useState<ChatSidebarTab>("direct");

	const requestTab = activeTab === "requests" && requests;
	const activeConversation = useMemo(() => {
		return conversations.find(
			(conversation) => conversation.id === activeConversationId,
		);
	}, [activeConversationId, conversations]);

	useEffect(() => {
		if (!activeConversation) return;

		setActiveTab(getConversationTab(activeConversation));
	}, [activeConversation]);

	const directConversations = useMemo(() => {
		return conversations.filter(
			(conversation) =>
				!isRequestConversation(conversation) &&
				Boolean(
					conversation.commissionRequestId ||
						conversation.lastMessageAt ||
						conversation.lastMessagePreview ||
						conversation.unreadCount,
				),
		);
	}, [conversations]);

	const requestConversations = useMemo(() => {
		return conversations.filter(isRequestConversation);
	}, [conversations]);

	const filteredDirectConversations = useMemo(() => {
		return filterConversations(directConversations, searchQuery);
	}, [directConversations, searchQuery]);

	const filteredRequestConversations = useMemo(() => {
		return filterConversations(requestConversations, searchQuery);
	}, [requestConversations, searchQuery]);

	const directEmptyState = getEmptyState("direct", searchQuery, t);
	const requestEmptyState = getEmptyState("requests", searchQuery, t);

	return (
		<aside
			data-quick-inbox={headerAction ? "" : undefined}
			className={cn(
				"chat-surface flex min-h-0 w-full flex-col overflow-hidden [--chat-row-inset:--spacing(1.5)]",
				headerAction
					? "flex-1"
					: "shrink-0 bg-surface md:w-72 md:rounded-(--chat-radius) md:border lg:w-80 xl:w-[22rem]",
				isThreadOpen ? "hidden md:flex" : "flex",
			)}
		>
			<Tabs
				value={activeTab}
				onValueChange={(value) => setActiveTab(value as ChatSidebarTab)}
				className="min-h-0 flex-1 gap-0"
			>
				<InboxHeader
					title={t("ui.chat_inbox")}
					page={!headerAction}
					headerAction={headerAction}
					searchLabel={t("ui.search_messages")}
					searchQuery={searchQuery}
					onSearchChange={onSearchChange}
					activeTab={activeTab}
					tabs={[
						{
							value: "direct",
							label: t("ui.dms", "DMs"),
							title: t("ui.direct_messages", "Direct messages"),
							count: conversationCount(isPending, directConversations.length),
						},
						{
							value: "requests",
							label: t("ui.requests", "Requests"),
							count: conversationCount(isPending, requestConversations.length),
						},
					]}
				/>
				<TabsContent
					value="direct"
					className="min-h-0 flex-1 overflow-hidden data-[state=inactive]:hidden"
				>
					<SidebarConversationScroller
						activeConversationId={activeConversationId}
						conversations={filteredDirectConversations}
						emptyTitle={directEmptyState.title}
						emptyIcon={searchQuery.trim() ? IconMagnifyingGlass : IconBubble2}
						emptyDescription={directEmptyState.description}
						error={error}
						isPending={isPending}
						onSelectConversation={onSelectConversation}
					/>
				</TabsContent>

				<TabsContent
					value="requests"
					className="min-h-0 flex-1 overflow-hidden data-[state=inactive]:hidden"
				>
					<SidebarConversationScroller
						activeConversationId={activeConversationId}
						conversations={filteredRequestConversations}
						emptyTitle={requestEmptyState.title}
						emptyIcon={
							searchQuery.trim() ? IconMagnifyingGlass : IconInboxChecked
						}
						emptyDescription={requestEmptyState.description}
						error={requests?.error ?? null}
						isPending={requests?.isLoading ?? false}
						onSelectConversation={onSelectConversation}
					/>
				</TabsContent>
			</Tabs>
			<InboxPagination
				requests={requestTab || undefined}
				error={error}
				onRetry={onRetry}
				onLoadMore={onLoadMore}
				isLoadingMore={isLoadingMore}
			/>
		</aside>
	);
}

function conversationCount(pending: boolean, count: number) {
	return pending && !count ? undefined : count;
}

function InboxPagination({
	requests,
	error,
	onRetry,
	onLoadMore,
	isLoadingMore,
}: Pick<
	ChatSidebarProps,
	"requests" | "error" | "onRetry" | "onLoadMore" | "isLoadingMore"
>) {
	const { t } = useTranslation();
	if (requests)
		return requests.error ? (
			<Button variant="outline" onClick={() => void requests.refetch()}>
				{t("community.retry")}
			</Button>
		) : (
			requests.hasNextPage && (
				<Button
					variant="ghost"
					disabled={requests.isFetchingNextPage}
					onClick={() => void requests.fetchNextPage()}
				>
					{t("community.load")}
				</Button>
			)
		);
	return error && onRetry ? (
		<Button variant="outline" className="m-3" onClick={onRetry}>
			<IconRotate360Left aria-hidden="true" />
			{t("error_pages.retry")}
		</Button>
	) : (
		onLoadMore && (
			<Button
				variant="ghost"
				className="m-2"
				disabled={isLoadingMore}
				onClick={onLoadMore}
			>
				<IconArrowDown aria-hidden="true" />
				{t("ui.chat_older")}
			</Button>
		)
	);
}
