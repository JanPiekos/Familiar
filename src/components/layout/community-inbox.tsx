import { IconBell2 as FilledIconBell2 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBell2";
import { IconArrowDown } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowDown";
import { IconArrowRotateClockwise } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowRotateClockwise";
import { IconBell2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBell2";
import { IconExclamationCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconExclamationCircle";
import { IconExpand } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconExpand";
import { IconInboxChecked } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconInboxChecked";
import { IconMagnifyingGlass } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMagnifyingGlass";
import { IconSettingsGear2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconSettingsGear2";
import {
	useInfiniteQuery,
	useMutation,
	useQueries,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
	getInbox,
	getUnread,
	type InboxNotification,
	readAllNotifications,
} from "@/api/notifications";
import { getMyPortfolioPosts } from "@/api/portfolio/posts/post";
import { Button } from "@/components/ui/button";
import { HorizontalScrollShadow } from "@/components/ui/drag-scroll";
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useInboxPreference } from "@/hooks/user/use-inbox-preference";
import { relationshipQueryOptions } from "@/hooks/user/use-relationship";
import { userByIdQueryOptions } from "@/hooks/user/use-user";
import { localizePath } from "@/lib/i18n";
import type { TUserProfile } from "@/types/user";
import { TRoles } from "@/types/user/roles";
import { ChatListSkeleton } from "./chat/chat-skeletons";
import { InboxEmptyState, InboxHeader } from "./inbox-header";
import { InboxBadge, InboxPopover } from "./inbox-popover";
import { NotificationFeed } from "./notification-feed";

type Viewer = Pick<TUserProfile, "userId" | "username"> &
	Partial<Pick<TUserProfile, "roles">>;
const filters = [
	"all",
	"followingFilter",
	"replyFilter",
	"followFilter",
	"postFilter",
] as const;
type Filter = (typeof filters)[number];

function useUnreadCount(id: string, poll = false) {
	const { data } = useQuery({
		queryKey: ["notifications", id, "unread"],
		queryFn: getUnread,
		staleTime: 60_000,
		refetchInterval: poll ? 60_000 : false,
		retry: false,
	});
	return data?.unreadCount ?? 0;
}

export function CommunityInbox({
	viewer,
	active = false,
}: {
	viewer: Viewer;
	active?: boolean;
}) {
	const { t, i18n } = useTranslation();
	const [open, setOpen] = useState(false);
	const unread = useUnreadCount(viewer.userId, true);
	const triggerLabel = `${t("community.inbox")} (${unread})`;
	if (active) {
		return (
			<Button variant="default" size="icon-xl" className="relative" asChild>
				<Link
					to={localizePath("/notifications", i18n.language)}
					aria-label={triggerLabel}
					aria-current="page"
				>
					<FilledIconBell2 aria-hidden="true" />
					<InboxBadge count={unread} />
				</Link>
			</Button>
		);
	}
	return (
		<InboxPopover
			open={open}
			onOpenChange={setOpen}
			label={t("community.inbox")}
			triggerLabel={triggerLabel}
			unread={unread}
			icon={<IconBell2 aria-hidden="true" />}
		>
			<NotificationPanel
				key={viewer.userId}
				viewer={viewer}
				popover={{ open, close: () => setOpen(false) }}
			/>
		</InboxPopover>
	);
}

export function NotificationPanel({
	viewer,
	popover,
}: {
	viewer: Viewer;
	popover?: {
		open: boolean;
		close: () => void;
	};
}) {
	const { t, i18n } = useTranslation();
	const id = viewer.userId;
	const open = popover?.open ?? true;

	const [filter, setFilter] = useState<Filter>("all");
	const [search, setSearch] = useState("");
	const [onlyUnread, setOnlyUnread] = useState(false);
	const [grouped, setGrouped] = useInboxPreference(id, "grouped");
	const [showPreviews, setShowPreviews] = useInboxPreference(id, "previews");
	const view = useInboxResults({
		viewer,
		open,
		filter,
		search,
		onlyUnread,
		showPreviews,
	});
	const { inbox, markingRead, failed, retry } = view;
	return (
		<div
			data-quick-inbox={popover ? "" : undefined}
			className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
		>
			<InboxHeader
				page={!popover}
				title={t("community.inbox")}
				headerAction={
					<div className="flex shrink-0 items-center gap-1">
						{popover ? (
							<Button asChild variant="ghost" size="icon-lg">
								<Link
									to={localizePath("/notifications", i18n.language)}
									aria-label={t("community.openNotifications")}
									title={t("community.openNotifications")}
									onClick={popover.close}
								>
									<IconExpand aria-hidden="true" className="size-4.5" />
								</Link>
							</Button>
						) : (
							<Button
								type="button"
								size="icon-lg"
								variant="ghost"
								aria-label={t("community.refreshNotifications")}
								title={t("community.refreshNotifications")}
								disabled={inbox.isFetching || markingRead}
								onClick={view.refresh}
							>
								<IconArrowRotateClockwise
									aria-hidden="true"
									data-refreshing={inbox.isRefetching}
									className="size-4.5 motion-safe:data-[refreshing=true]:animate-spin"
								/>
							</Button>
						)}
						<DropdownMenu modal={false}>
							<DropdownMenuTrigger asChild>
								<Button
									type="button"
									size="icon-lg"
									variant="ghost"
									aria-label={t("community.preferences")}
									title={t("community.preferences")}
								>
									<IconSettingsGear2 aria-hidden="true" className="size-4.5" />
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent
								align="end"
								sideOffset={6}
								collisionPadding={8}
							>
								<DropdownMenuLabel>
									{t("community.inboxView")}
								</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuCheckboxItem
									checked={onlyUnread}
									onCheckedChange={setOnlyUnread}
								>
									{t("community.onlyUnread")}
								</DropdownMenuCheckboxItem>
								<DropdownMenuCheckboxItem
									checked={grouped}
									onCheckedChange={setGrouped}
								>
									{t("community.groupActivity")}
								</DropdownMenuCheckboxItem>
								<DropdownMenuCheckboxItem
									checked={showPreviews}
									onCheckedChange={setShowPreviews}
								>
									{t("community.previews")}
								</DropdownMenuCheckboxItem>
								<DropdownMenuSeparator />
								<DropdownMenuItem asChild>
									<Link
										to="."
										search={(previous) => ({
											...previous,
											settings: "notifications",
										})}
										onClick={popover?.close}
									>
										<IconBell2 aria-hidden="true" />
										{t("settings.notifications.preferences.title")}
									</Link>
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				}
				searchLabel={t("community.searchNotifications")}
				searchQuery={search}
				onSearchChange={setSearch}
			>
				<HorizontalScrollShadow
					hideScrollBar
					size={24}
					className="flex min-h-10 min-w-0 items-center gap-1.5 pb-2"
					aria-label={t("community.filters")}
				>
					{filters.map((value) => (
						<Button
							type="button"
							key={value}
							size="default"
							className="px-3 text-xs font-medium focus-visible:ring-inset"
							variant={filter === value ? "default" : "outline"}
							aria-pressed={filter === value}
							onClick={(event) => {
								setFilter(value);
								event.currentTarget.scrollIntoView?.({
									block: "nearest",
									inline: "nearest",
								});
							}}
						>
							{t(`community.${value}`)}
						</Button>
					))}
				</HorizontalScrollShadow>
			</InboxHeader>
			{onlyUnread && (
				<Button
					type="button"
					size="sm"
					variant="secondary"
					className="mx-3 mt-2 self-start"
					onClick={() => setOnlyUnread(false)}
				>
					{t("community.onlyUnread")} ×
				</Button>
			)}
			<div
				data-slot="notification-list"
				className="min-h-0 flex-1 overflow-hidden"
			>
				<ScrollArea key={filter} className="h-full min-h-0">
					<InboxResults
						{...{
							view,
							viewer,
							grouped,
							filter,
							onlyUnread,
							close: popover?.close,
						}}
					/>
				</ScrollArea>
			</div>
			{inbox.isError || failed.length ? (
				<Button type="button" className="m-3" variant="outline" onClick={retry}>
					<IconArrowRotateClockwise />
					{t("community.retry")}
				</Button>
			) : (
				inbox.hasNextPage && (
					<Button
						type="button"
						variant="ghost"
						className="m-2"
						disabled={inbox.isFetchingNextPage}
						onClick={() => void inbox.fetchNextPage()}
					>
						<IconArrowDown />
						{t("community.load")}
					</Button>
				)
			)}
		</div>
	);
}

function useInboxResults({
	viewer,
	open,
	filter,
	search,
	onlyUnread,
	showPreviews,
}: {
	viewer: Viewer;
	open: boolean;
	filter: Filter;
	search: string;
	onlyUnread: boolean;
	showPreviews: boolean;
}) {
	const { t } = useTranslation();
	const id = viewer.userId;
	const unread = useUnreadCount(id);
	const client = useQueryClient();
	const inbox = useInfiniteQuery({
		queryKey: ["notifications", id, "inbox"],
		queryFn: ({ pageParam }) => getInbox(pageParam),
		initialPageParam: 0,
		getNextPageParam: (page) => (page.last ? undefined : page.number + 1),
		enabled: open,
		// Keep the initial highlights and unread filter until the panel closes.
		gcTime: 0,
		staleTime: 0,
		refetchOnWindowFocus: false,
		retry: false,
	});
	const { mutate: markRead, isPending: markingRead } = useMutation({
		mutationFn: readAllNotifications,
		onSuccess: async () => {
			const queryKey = ["notifications", id, "unread"];
			await client.cancelQueries({ queryKey });
			client.setQueryData(queryKey, { unreadCount: 0 });
		},
		onError: () => toast.error(t("community.failed")),
	});
	const handledOpen = useRef(false);
	// A refresh can complete in one render with structurally identical rows.
	const loadedAt =
		inbox.isSuccess && !inbox.isFetching ? inbox.dataUpdatedAt : null;
	useEffect(() => {
		if (!open) {
			handledOpen.current = false;
			return;
		}
		if (handledOpen.current || loadedAt === null || !inbox.data) return;
		// Later count polls and page loads must not clear newly arrived notifications.
		handledOpen.current = true;
		if (unread || inbox.data.pages[0].content.some((item) => !item.readAt)) {
			markRead();
		}
	}, [open, loadedAt, inbox.data, unread, markRead]);
	const notices = (inbox.data?.pages ?? [])
		.flatMap((page) => page.content)
		.filter((item) => {
			if (onlyUnread && item.readAt) return false;
			switch (filter) {
				case "replyFilter":
					return item.type === "REPLY" || item.type === "COMMENT";
				case "followFilter":
					return item.type === "FOLLOW";
				case "postFilter":
					return item.targetType === "POST";
				default:
					return true;
			}
		});
	const ids = Array.from(new Set(notices.flatMap((item) => item.actorUserIds)));
	const actors = useQueries({ queries: ids.map(userByIdQueryOptions) });
	const byId = new Map(ids.map((id, index) => [id, actors[index].data]));
	const relationships = useQueries({
		queries:
			filter === "followingFilter"
				? ids.map((actor) => relationshipQueryOptions(id, actor))
				: [],
	});
	const following = new Set(
		ids.filter((_, index) => relationships[index]?.data?.following),
	);
	const eligible =
		filter !== "followingFilter"
			? notices
			: notices.flatMap((item) => {
					const actorUserIds = item.actorUserIds.filter((actor) =>
						following.has(actor),
					);
					return actorUserIds.length ? [{ ...item, actorUserIds }] : [];
				});

	const posts = usePostPreviews(viewer, eligible, showPreviews);
	const query = search.trim().toLowerCase();
	const message = (item: InboxNotification) =>
		item.type === "COMMISSION_ALERT" && item.subtype
			? t(`community.${item.subtype}`, {
					defaultValue: t("community.COMMISSION_ALERT"),
				})
			: t(`community.${item.type}`);
	const results = eligible.filter((item) => {
		if (!query) return true;
		const post = posts.get(item.targetId);
		return [
			message(item),
			item.actorUserIds.length ? null : "Familiar",
			post?.contentWarnings?.length ? null : post?.title,
			...item.actorUserIds.flatMap((actorId) => {
				const actor = byId.get(actorId);
				return actor ? [actor.displayName, `@${actor.username}`] : [];
			}),
		].some((text) => text?.toLowerCase().includes(query));
	});
	const loading =
		inbox.isPending ||
		relationships.some((entry) => entry.isPending) ||
		(!!query && actors.some((entry) => entry.isPending));
	const failed = relationships.filter((entry) => entry.isError);
	const retry = () => {
		if (inbox.isError)
			void (inbox.isFetchNextPageError
				? inbox.fetchNextPage()
				: inbox.refetch());
		for (const entry of failed) void entry.refetch();
	};
	const refresh = () => {
		handledOpen.current = false;
		void inbox.refetch();
	};
	return {
		refresh,
		inbox,
		markingRead,
		failed,
		retry,
		results,
		byId,
		posts,
		message,
		loading,
		query,
	};
}

function usePostPreviews(
	viewer: Viewer,
	eligible: InboxNotification[],
	showPreviews: boolean,
) {
	const id = viewer.userId;
	// Only the owner's post list reliably identifies their work. Do not fetch a post per notification.
	const previews = useQuery({
		queryKey: ["portfolio", "notification-previews", id],
		queryFn: () => getMyPortfolioPosts({ page: 0, size: 100 }),
		enabled:
			showPreviews &&
			!!viewer.roles?.includes(TRoles.Artist) &&
			eligible.some((item) => item.targetType === "POST"),
		staleTime: 60000,
		gcTime: 0,
		retry: false,
	});
	const posts = new Map(
		(showPreviews ? (previews.data?.content ?? []) : []).flatMap((post) =>
			post.id ? [[post.id, post] as const] : [],
		),
	);
	return posts;
}

function InboxResults({
	view,
	viewer,
	grouped,
	filter,
	onlyUnread,
	close,
}: {
	view: ReturnType<typeof useInboxResults>;
	viewer: Viewer;
	grouped: boolean;
	filter: Filter;
	onlyUnread: boolean;
	close?: () => void;
}) {
	const { t } = useTranslation();
	const { results, byId, posts, message, loading, inbox, failed, query } = view;
	if (results.length)
		return (
			<NotificationFeed
				notices={results}
				groupSimilar={grouped}
				actors={byId}
				posts={posts}
				viewer={viewer.username}
				message={message}
				close={close}
			/>
		);
	if (loading) return <ChatListSkeleton />;
	if (inbox.isError || failed.length)
		return (
			<InboxEmptyState
				icon={IconExclamationCircle}
				title={t("community.inboxError")}
				description={t("ui.chat_retry_hint")}
			/>
		);
	if (query)
		return (
			<InboxEmptyState
				icon={IconMagnifyingGlass}
				title={t("ui.no_results_found")}
				description={t("ui.try_a_different_search")}
			/>
		);
	if (filter !== "all" || onlyUnread)
		return (
			<InboxEmptyState
				icon={IconInboxChecked}
				title={t("community.emptyFilter")}
				description={t("community.filterHint")}
			/>
		);
	return (
		<InboxEmptyState
			icon={IconInboxChecked}
			title={t("community.noNotices")}
			description={t("community.notificationHint")}
		/>
	);
}
