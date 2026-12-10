import { IconArrowDown } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowDown";
import { IconRotate360Left } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconRotate360Left";
import { Button } from "@/components/ui/button";
import type { TFunction } from "i18next";
import type { IconComponent } from "@/components/icons/icons-props";
import { IconBubble2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBubble2";
import { IconExclamationCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconExclamationCircle";
import { IconInboxChecked } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconInboxChecked";
import { IconMagnifyingGlass } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMagnifyingGlass";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyPage } from "@/components/layout/empty-page";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "@/components/ui/input-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { ChatSidebarList } from "./chat-sidebar-list";
import { ChatListSkeleton } from "./chat-skeletons";
import type { ChatSidebarProps } from "./types";

type ChatSidebarTab = "direct" | "requests";
type ChatSidebarConversation = ChatSidebarProps["conversations"][number];

function isRequestConversation(conversation: ChatSidebarConversation) {
	return Boolean(conversation.commissionRequestId);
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
			title: t("ui.no_request_chats_found", "No inquiries yet"),
			description: t(
				"ui.request_conversations_will_show_up_here",
				"Request conversations will show up here.",
			),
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
				<div className="flex flex-col gap-1 p-1.5">
					<ChatSidebarList
						conversations={conversations}
						activeConversationId={activeConversationId}
						onSelectConversation={onSelectConversation}
					/>
				</div>
			) : isPending && !error ? (
				<ChatListSkeleton />
			) : (
				<EmptyPage
					className="px-(--chat-inset) py-8"
					iconContainerClassName="size-12 rounded-full"
					titleClassName="text-base! leading-snug!"
					descriptionClassName="text-sm! leading-relaxed!"
					title={error ? t("ui.could_not_load_conversations", "Could not load conversations.") : emptyTitle}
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

	const chatSidebarTabs = [
		{
			value: "direct",
			label: t("ui.dms", "DMs"),
			title: t("ui.direct_messages", "Direct messages"),
		},
		{
			value: "requests",
			label: t("ui.requests", "Requests"),
			title: t("ui.requests", "Requests"),
		},
	] satisfies { value: ChatSidebarTab; label: string; title: string }[];
	const directEmptyState = getEmptyState("direct", searchQuery, t);
	const requestEmptyState = getEmptyState("requests", searchQuery, t);

	return (
		<aside
			className={cn(
				"chat-surface flex min-h-0 w-full flex-col overflow-hidden",
				headerAction ? "flex-1" : "shrink-0 bg-surface md:w-72 md:rounded-(--chat-radius) md:border lg:w-80 xl:w-[22rem]",
				isThreadOpen ? "hidden md:flex" : "flex",
			)}
		>
			<Tabs
				value={activeTab}
				onValueChange={(value) => setActiveTab(value as ChatSidebarTab)}
				className="min-h-0 flex-1 gap-0"
			>
				<div className="flex shrink-0 flex-col gap-2 border-b px-(--chat-inset) pt-(--chat-inset)">
					<div className="flex min-h-11 items-center justify-between gap-2">
						{headerAction ? <h2 className="text-lg font-semibold">{t("ui.chat_inbox")}</h2> : <h1 className="text-2xl font-semibold tracking-tight">{t("ui.chat_inbox")}</h1>}
						{headerAction}
					</div>
					<InputGroup className="h-10 rounded-full bg-surface-2">
						<InputGroupAddon align="inline-start">
							<IconMagnifyingGlass />
						</InputGroupAddon>

						<InputGroupInput
							value={searchQuery}
							aria-label={t("ui.search_messages")}
							onChange={(event) => onSearchChange(event.target.value)}
							placeholder={t("ui.search_messages", "Search messages...")}
						/>
					</InputGroup>

					<TabsList
						variant="line"
						aria-label={t("ui.chat_inbox")}
						className="relative grid h-10 w-full grid-cols-2 gap-0 rounded-none bg-transparent p-0"
					>
						<span
							aria-hidden="true"
							className={cn(
								"pointer-events-none absolute inset-y-0 start-0 flex w-1/2 items-end justify-center transition-transform duration-150 ease-out after:h-0.5 after:w-6 after:rounded-full after:bg-foreground motion-reduce:transition-none",
								activeTab === "requests" && "translate-x-full rtl:-translate-x-full",
							)}
						/>
						{chatSidebarTabs.map((tab) => {
							const count =
								tab.value === "requests"
									? requestConversations.length
									: directConversations.length;

							return (
								<TabsTrigger
									key={tab.value}
									value={tab.value}
									title={tab.title}
									aria-label={isPending && !count ? tab.title : `${tab.title} (${count})`}
									className="h-full min-w-0 gap-1.5 rounded-lg px-2 text-sm whitespace-nowrap after:hidden"
								>
									<span className="min-w-0 truncate">{tab.label}</span>
									{count > 0 && (
										<span aria-hidden="true" className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
											{count}
										</span>
									)}
								</TabsTrigger>
							);
						})}
					</TabsList>
				</div>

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
						error={error}
						isPending={isPending}
						onSelectConversation={onSelectConversation}
					/>
				</TabsContent>
			</Tabs>
			{error && onRetry ? (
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
			)}
		</aside>
	);
}
