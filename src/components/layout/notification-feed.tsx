import { useMinuteClock } from "@/hooks/use-minute-clock";
import {
	dateFormatter,
	formatTimestamp,
	listFormatter,
} from "@/lib/formatters";
import { IconAt } from "@central-icons-react/round-filled-radius-3-stroke-2/IconAt";
import { IconBell2 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBell2";
import { IconBubble2 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBubble2";
import { IconHeart } from "@central-icons-react/round-filled-radius-3-stroke-2/IconHeart";
import { IconUserAdd } from "@central-icons-react/round-filled-radius-3-stroke-2/IconUserAdd";
import { IconArrowRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowRight";
import { IconChevronTop } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronTop";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { postPreview } from "@/api/media/preview";
import type { InboxNotification } from "@/api/notifications";
import type { PortfolioPostResponse } from "@/api/portfolio/posts/post-types";
import { SolidLogo } from "@/components/icons/assets/logo/logo";
import { Avatar, AvatarGroup } from "@/components/ui/avatar";
import { localizePath } from "@/lib/i18n";
import {
	type ActivityGroup,
	activityTime,
	groupNotifications,
} from "@/lib/notification-groups";
import { cn } from "@/lib/utils";
import type { TUserProfile } from "@/types/user";
import { PostComments } from "./modal/portfolio-post/post-comments";
import UserAvatar from "./profile/avatar";

const icons = {
	FOLLOW: [IconUserAdd, "text-blue-600 dark:text-blue-400"],
	LIKE: [IconHeart, "text-pink-600 dark:text-pink-400"],
	COMMENT: [IconBubble2, "text-violet-700 dark:text-violet-300"],
	REPLY: [IconBubble2, "text-violet-700 dark:text-violet-300"],
	MENTION: [IconAt, "text-sky-700 dark:text-sky-300"],
	COMMISSION_ALERT: [IconBell2, "text-amber-700 dark:text-amber-300"],
	NEW_MESSAGE: [IconBubble2, "text-emerald-700 dark:text-emerald-300"],
} as const;

type FeedProps = {
	notices: InboxNotification[];
	groupSimilar: boolean;
	actors: Map<string, TUserProfile | undefined>;
	posts: Map<string, PortfolioPostResponse>;
	viewer: string;
	close?: () => void;
	message: (item: InboxNotification) => string;
};
function notificationPath(
	item: InboxNotification,
	viewer: string,
	actor?: TUserProfile,
) {
	const target = encodeURIComponent(item.targetId);
	if (item.targetType === "CONVERSATION") return `/chat/conversation/${target}`;
	if (item.targetType === "USER" && actor)
		return `/user/${actor.username}/portfolio`;
	if (
		item.targetType === "POST" &&
		(item.type === "COMMENT" || item.type === "LIKE")
	)
		return `/user/${viewer}/portfolio/${target}`;
	if (item.targetType === "COMMISSION_REQUEST") {
		if (item.subtype === "COMMISSION_REQUEST_RECEIVED")
			return "/dashboard/commissions_requests";
		if (
			item.subtype === "COMMISSION_ACCEPTED" ||
			item.subtype === "COMMISSION_REJECTED"
		)
			return "/my-requests";
	}
}

function PostThumbnail({ post }: { post?: PortfolioPostResponse }) {
	if (!post || post.contentWarnings?.length) return null;
	const first = [...(post.images ?? [])].sort(
		(a, b) => (a.position ?? 0) - (b.position ?? 0),
	)[0];
	const url = postPreview(first, 256);
	return url ? (
		<img
			className="size-12 shrink-0 rounded-xl object-cover"
			loading="lazy"
			alt=""
			src={url}
		/>
	) : null;
}

type RowProps = Omit<FeedProps, "notices" | "groupSimilar"> & {
	group: ActivityGroup;
	now: Date;
	openComments: (postId: string) => void;
};

function useActivitySummary({ group, actors, posts, viewer }: RowProps) {
	const { t, i18n } = useTranslation();
	const { items, actorIds } = group;
	const item = items[0];
	const stacked = actorIds.length > 1;
	const actor = actorIds.length === 1 ? actors.get(actorIds[0]) : undefined;
	const unread = items.some((event) => !event.readAt);
	const follow = item.type === "FOLLOW";
	const like = item.type === "LIKE";
	const post =
		item.targetType === "POST" ? posts.get(item.targetId) : undefined;
	const multiplePosts =
		like && new Set(items.map((event) => event.targetId)).size > 1;
	const details = multiplePosts || stacked;
	const sentence = follow || like;
	const names = actorIds
		.slice(0, 2)
		.map(
			(id) =>
				actors.get(id)?.displayName ||
				actors.get(id)?.username ||
				t("community.someone"),
		);
	const name = names.length
		? listFormatter(i18n.language).format(names)
		: "Familiar";
	const url = notificationPath(item, viewer, actor);
	return {
		items,
		actorIds,
		item,
		stacked,
		actor,
		unread,
		follow,
		like,
		post,
		multiplePosts,
		details,
		sentence,
		name,
		url,
	};
}
type ActivitySummary = ReturnType<typeof useActivitySummary>;

function ActivityRow(props: RowProps) {
	const { close, openComments } = props;
	const { i18n } = useTranslation();
	const [expanded, setExpanded] = useState(false);
	const summary = useActivitySummary(props);
	const { item, unread, details, url } = summary;
	const body = (
		<ActivityBody {...props} summary={summary} expanded={expanded} />
	);
	const rowClass =
		"flex w-full min-w-0 items-start gap-3 rounded-[inherit] p-1.5 pe-4 text-start text-sm outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";
	const canOpenComments = item.targetType === "POST";
	return (
		<li
			data-slot="notification-row"
			className={cn(
				"rounded-xl transition-colors",
				unread
					? "bg-primary/[0.065] hover:bg-primary/10"
					: "hover:bg-surface-2/70",
			)}
		>
			{details ? (
				<button
					type="button"
					className={cn(rowClass, "cursor-pointer")}
					aria-expanded={expanded}
					onClick={() => setExpanded(!expanded)}
				>
					{body}
				</button>
			) : url ? (
				<Link
					className={rowClass}
					to={localizePath(url, i18n.language)}
					onClick={close}
				>
					{body}
				</Link>
			) : canOpenComments ? (
				<button
					type="button"
					className={cn(rowClass, "cursor-pointer")}
					onClick={() => openComments(item.targetId)}
				>
					{body}
				</button>
			) : (
				<div className={rowClass}>{body}</div>
			)}
			{details && expanded && <ActivityDetails {...props} summary={summary} />}
		</li>
	);
}

function ActivityBody({
	summary,
	expanded,
	now,
	actors,
	message,
}: RowProps & { summary: ActivitySummary; expanded: boolean }) {
	const { t, i18n } = useTranslation();
	const { item, actorIds, stacked, details, name, post } = summary;
	const time = (
		<time
			dateTime={item.createdAt}
			title={formatTimestamp(item.createdAt, i18n.language)}
			className="mt-1 block text-xs text-foreground/75"
		>
			{activityTime(item.createdAt, now, i18n.language)}
		</time>
	);
	return (
		<>
			<ActivityIcon summary={summary} />
			<span className="min-w-0 flex-1 self-center">
				{stacked && (
					<span aria-hidden="true" className="mb-1.5 flex items-center gap-1.5">
						<AvatarGroup className="-space-x-3 *:isolate *:rounded-full *:ring-2 *:ring-popover [&_[data-slot=premium-avatar-crown]]:-translate-0.5">
							{actorIds.slice(0, 4).map((id) => {
								const user = actors.get(id);
								return user ? (
									<UserAvatar
										user={user}
										key={id}
										size="sm"
										className="size-7"
									/>
								) : (
									<span key={id} className="size-7 bg-surface-2" />
								);
							})}
						</AvatarGroup>
						{actorIds.length > 4 && (
							<span className="text-xs text-foreground/75">
								+{actorIds.length - 4}
							</span>
						)}
					</span>
				)}
				<span className="block leading-5 [overflow-wrap:anywhere]">
					<strong className="font-semibold">
						{name}
						{actorIds.length > 2 && ` +${actorIds.length - 2}`}
					</strong>
					<ActivityText {...{ summary, message }} />
				</span>
				{post?.title && !post.contentWarnings?.length && (
					<span className="mt-0.5 block truncate text-xs text-foreground/75">
						{post.title}
					</span>
				)}
				{time}
				{details && (
					<span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-accent">
						{expanded ? t("community.viewLess") : t("community.viewAll")}
						{expanded ? (
							<IconChevronTop className="size-3.5" />
						) : (
							<IconArrowRight className="size-3.5" />
						)}
					</span>
				)}
			</span>
			<PostThumbnail post={post} />
		</>
	);
}

function ActivityIcon({ summary }: { summary: ActivitySummary }) {
	const { stacked, actorIds, actor, item } = summary;
	const [Icon, color] = icons[item.type] ?? icons.COMMISSION_ALERT;
	return (
		<span
			aria-hidden="true"
			className="relative flex w-12 shrink-0 justify-center"
		>
			{stacked ? (
				<Icon className={cn("mt-1 size-5", color)} />
			) : (
				<>
					{actorIds.length === 0 ? (
						<Avatar className="grid size-12 place-items-center bg-surface-2">
							<SolidLogo size={22} />
						</Avatar>
					) : (
						<UserAvatar user={actor} size="lg" className="isolate size-12" />
					)}
					<span
						data-slot="notification-badge"
						className={cn(
							"absolute bottom-0 end-0 grid size-5 place-items-center rounded-full bg-current ring-2 ring-popover",
							color,
						)}
					>
						<Icon className="size-3.5 text-background" />
					</span>
				</>
			)}
		</span>
	);
}

function ActivityText({
	summary,
	message,
}: {
	summary: ActivitySummary;
	message: RowProps["message"];
}) {
	const { t } = useTranslation();
	const { sentence, follow, stacked, multiplePosts, items, actor, item } =
		summary;
	return sentence ? (
		<span>
			{" "}
			{follow
				? t(stacked ? "community.followsEvent" : "community.followEvent")
				: multiplePosts
					? t("community.manyLikes", { count: items.length })
					: t("community.likesEvent")}
		</span>
	) : (
		<>
			{actor && (
				<span className="ms-1 text-foreground/75">@{actor.username}</span>
			)}
			<span className="block text-sm">{message(item)}</span>
		</>
	);
}

function ActivityDetails({
	actors,
	posts,
	viewer,
	close,
	summary,
}: RowProps & { summary: ActivitySummary }) {
	const { t, i18n } = useTranslation();
	const { stacked, actorIds, like, items } = summary;
	return (
		<div className="grid gap-1 pb-2 ps-16 pe-3">
			{stacked &&
				actorIds.map((id) => {
					const user = actors.get(id);
					return (
						user && (
							<Link
								className="flex min-w-0 items-center gap-2 rounded-xl p-1.5 text-sm hover:bg-primary/5"
								key={id}
								to={localizePath(
									`/user/${user.username}/portfolio`,
									i18n.language,
								)}
								onClick={close}
							>
								<UserAvatar user={user} size="sm" />
								<span className="truncate">
									{user.displayName}{" "}
									<span className="text-foreground/75">@{user.username}</span>
								</span>
							</Link>
						)
					);
				})}
			{like &&
				items.map((event) => {
					const target = posts.get(event.targetId);
					return (
						<Link
							key={event.id}
							className="flex min-w-0 items-center justify-between gap-2 rounded-xl p-2 text-sm hover:bg-primary/5"
							to={localizePath(
								`/user/${viewer}/portfolio/${event.targetId}`,
								i18n.language,
							)}
							onClick={close}
						>
							<span className="truncate">
								{(target && !target.contentWarnings?.length && target.title) ||
									t("community.openPost")}
							</span>
							<PostThumbnail post={target} />
						</Link>
					);
				})}
		</div>
	);
}

export function NotificationFeed({
	notices,
	groupSimilar,
	...props
}: FeedProps) {
	const { t, i18n } = useTranslation();
	const now = useMinuteClock();
	const [comments, setComments] = useState<string>();
	const yesterday = new Date(now);
	yesterday.setDate(yesterday.getDate() - 1);
	return (
		<div className="[contain:inline-size]">
			{groupNotifications(notices, groupSimilar).map(({ date, groups }) => {
				const day = date.toDateString();
				const title =
					day === now.toDateString()
						? t("community.today")
						: day === yesterday.toDateString()
							? t("community.yesterday")
							: dateFormatter(i18n.language, {
									month: "long",
									day: "numeric",
									year:
										date.getFullYear() === now.getFullYear()
											? undefined
											: "numeric",
								}).format(date);
				return (
					<section key={day} aria-label={title}>
						<h3 className="px-(--chat-inset) pt-3 pb-1 text-sm font-semibold">
							{title}
						</h3>
						<ul className="flex flex-col gap-1 p-(--chat-row-inset)">
							{groups.map((group) => (
								<ActivityRow
									key={group.key}
									group={group}
									now={now}
									openComments={setComments}
									{...props}
								/>
							))}
						</ul>
					</section>
				);
			})}
			{comments && (
				<PostComments
					key={comments}
					postId={comments}
					onClose={() => setComments(undefined)}
				/>
			)}
		</div>
	);
}
