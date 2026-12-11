import { KI_PROFILE_ID, KI_THOUGHT_PREVIEW } from "@/lib/profile-preview";
import { Typography } from "@heroui/react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { IconChevronRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronRight";
import { IconDotGrid1x3Horizontal } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconDotGrid1x3Horizontal";
import { IconFlag1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFlag1";
import { IconPencil } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPencil";
import { IconShareOs } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconShareOs";
import { IconTasks } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTasks";
import { IconUser } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUser";
import { IconUserKey } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUserKey";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { EmptyPage } from "@/components/layout/empty-page";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ImageZoom } from "@/components/ui/image-zoom";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { usePostConversationDirect } from "@/hooks/chat/use-chat";
import { useAvailableFeeds } from "@/hooks/feed/use-available-feeds";
import { useIsTablet } from "@/hooks/ui/use-mobile";
import { useShareProfile } from "@/hooks/user/use-share-profile";
import { createStaticList } from "@/lib/utils";
import { useAuth } from "@/providers/auth";
import type { TUserProfile } from "@/types/user";
import { TRoles } from "@/types/user/roles";
import UserAvatar from "./avatar";
import { ProfileThought } from "./profile-thought";
import { ProfileBadge } from "./badge";
import { ProfileBio } from "./bio";
import { ProfileCover, ProfileCoverSkeleton } from "./cover";
import { PortfolioContentSkeleton } from "@/components/layout/profile/feed/portfolio-skeleton";
import { ProfileDetailsContent } from "./profile-details";
import {
	ProfileLanguageSummary,
	ProfileLocalTimeSummary,
	ProfilePronounsSummary,
} from "./profile-language-preview";
import { ProfileSocials } from "./socials";
import { ProfilePaymentMethods } from "./payment-methods";

const CHARACTER_SKELETON_ITEMS = createStaticList("character-skeleton", 10);
const COMMISSION_SKELETON_ITEMS = createStaticList("commission-skeleton", 2);
const PROFILE_COLUMNS_CLASS_NAME = "flex flex-1 flex-col gap-4 lg:flex-row";
const PROFILE_SIDEBAR_COLUMN_CLASS_NAME =
	"min-w-0 shrink-0 lg:w-72 xl:w-80";

// Temporary stubs for missing components
const FollowButton = ({
	isFollowing,
	loading,
	canFollow,
	onToggle,
	className,
	size = "xl",
}: any) => {
	const { t } = useTranslation();
	return (
		<Button
			className={className}
			disabled={!canFollow || loading}
			onClick={onToggle}
			size={size}
		>
			{isFollowing
				? t("components.profile.actions.unfollow")
				: t("components.profile.actions.follow")}
		</Button>
	);
};

export function UserInfoSkeleton({
	hasQueue = false,
	hasBio = true,
	linkCount = 2,
}: {
	hasQueue?: boolean;
	hasBio?: boolean;
	linkCount?: number;
}) {
	return (
		<aside
			aria-hidden="true"
			className="-mt-12 h-fit flex flex-col gap-3 max-lg:px-4 lg:sticky lg:top-20 lg:-mt-16 lg:pb-10 lg:pl-4"
		>
			<div className="relative z-10 flex items-end justify-between gap-2">
				<Skeleton className="size-24 rounded-full ring-6 ring-background md:size-32" />
				<div className="flex items-end gap-3 pb-1 lg:max-xl:flex-col lg:max-xl:gap-1">
					{["following", "followers"].map((stat) => (
						<div key={stat} className="flex flex-col items-center gap-1 lg:max-xl:flex-row">
							<Skeleton className="h-4 w-4" />
							<Skeleton className="h-3 w-12" />
						</div>
					))}
				</div>
			</div>
			<div className="flex flex-col gap-4">
				<div>
					<Typography.Heading
						level={3}
						className="inline-flex w-full items-center gap-2 font-semibold text-foreground!"
					>
						<SkeletonText className="w-36" />
					</Typography.Heading>
					<Typography.Paragraph size="base" className="text-muted-foreground!">
						<SkeletonText className="w-24" />
					</Typography.Paragraph>
				</div>
				<div className="flex items-center gap-2">
					<Skeleton className="h-11 flex-1 rounded-full lg:h-10" />
					<Skeleton className="h-11 flex-1 rounded-full lg:h-10" />
					{hasQueue && (
						<Skeleton className="size-11 shrink-0 rounded-full lg:size-10" />
					)}
				</div>
				{hasBio && (
					<div className="flex flex-col gap-2 py-1">
						<Skeleton className="h-3 w-full" />
						<Skeleton className="h-3 w-4/5" />
					</div>
				)}
				{linkCount > 0 && (
					<div className="flex flex-wrap gap-1.5">
						{Array.from({ length: linkCount }, (_, index) => (
							<Skeleton
								key={`profile-link-${index}`}
								className="h-8 w-24 rounded-full"
							/>
						))}
					</div>
				)}
			</div>
		</aside>
	);
}
export function CommissionsContentSkeleton() {
	return (
		<div className="flex flex-col gap-4">
			<Skeleton className="h-6 w-32 rounded-md" />
			<div className="grid gap-4">
				{COMMISSION_SKELETON_ITEMS.map((item) => (
					<div
						key={item.id}
						className="flex h-[320px] flex-col rounded-3xl border border-border/50 p-2 sm:h-[200px] sm:flex-row"
					>
						<Skeleton className="h-[180px] w-full rounded-2xl sm:h-full sm:w-2/5" />
						<div className="flex flex-1 flex-col justify-between gap-4 p-3 sm:pl-6">
							<div className="flex flex-col gap-3">
								<div className="flex justify-between">
									<Skeleton className="h-6 w-3/4" />
									<Skeleton className="size-9 rounded-full" />
								</div>
								<div className="flex flex-col gap-2">
									<Skeleton className="h-4 w-1/4" />
									<Skeleton className="h-4 w-full" />
									<Skeleton className="h-4 w-2/3" />
								</div>
							</div>
							<div className="flex gap-2">
								<Skeleton className="h-9 flex-1 rounded-full" />
								<Skeleton className="size-9 rounded-full" />
							</div>
						</div>
					</div>
				))}
			</div>
		</div>
	);
}

export function CharactersContentSkeleton() {
	return (
		<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
			{Array.from({ length: 10 }).map((_, i) => (
				<div
					key={CHARACTER_SKELETON_ITEMS[i].id}
					className="flex flex-col gap-2"
				>
					<Skeleton className="aspect-3/4 w-full rounded-xl" />
					<Skeleton className="h-4 w-3/4" />
				</div>
			))}
		</div>
	);
}

export function TabContentSkeleton({
	tab = "portfolio",
	folder = false,
	isOwner = false,
}: {
	tab?: string;
	folder?: boolean;
	isOwner?: boolean;
}) {
	if (tab === "portfolio")
		return (
			<PortfolioContentSkeleton
				variant={folder ? "folder" : "portfolio"}
				isOwner={isOwner}
			/>
		);
	if (tab === "characters") return <CharactersContentSkeleton />;
	return <CommissionsContentSkeleton />;
}

export function UserFeedsSkeleton({
	tab = "portfolio",
	folder = false,
	isOwner = false,
}: {
	tab?: string;
	folder?: boolean;
	isOwner?: boolean;
} = {}) {
	return (
		<div className="mt-2 flex min-h-0 lg:mt-6 w-full flex-1 flex-col pb-4 lg:pb-6">
			<TabContentSkeleton tab={tab} folder={folder} isOwner={isOwner} />
		</div>
	);
}

export function UserProfileSkeleton({ user }: { user?: TUserProfile } = {}) {
	const { user: viewer } = useAuth();
	const { username, tab, folderSlug } = useParams({ strict: false }) as {
		username?: string;
		tab?: string;
		folderSlug?: string;
	};
	const isMe = Boolean(
		viewer &&
			viewer.username.toLowerCase() ===
				(user?.username ?? username)?.toLowerCase(),
	);
	const knownUser = user ?? (isMe ? viewer : undefined);
	const hasQueue = Boolean(
		knownUser?.isVerified && knownUser.roles?.includes(TRoles.Artist),
	);
	return (
		<div aria-hidden="true" className="flex flex-1 flex-col">
			<div className="relative">
				<ProfileCoverSkeleton />
				{!isMe && (
					<Skeleton className="absolute top-2 right-2 size-10 rounded-full" />
				)}
			</div>
			<div className="flex min-h-0 flex-1 flex-col">
				<div className={PROFILE_COLUMNS_CLASS_NAME}>
					<div className={PROFILE_SIDEBAR_COLUMN_CLASS_NAME}>
						<UserInfoSkeleton
							hasQueue={hasQueue}
							hasBio={user ? Boolean(user.bio?.trim()) : true}
							linkCount={user?.socials.length ?? 2}
						/>
					</div>
					<div className="flex min-h-0 min-w-0 flex-1 flex-col pt-0">
						<UserFeedsSkeleton
							tab={tab}
							folder={Boolean(folderSlug)}
							isOwner={isMe}
						/>
					</div>
				</div>
			</div>
		</div>
	);
}

function UserProfileMoreMenu({ user }: { user: TUserProfile }) {
	const { t } = useTranslation();
	const { locale } = useParams({ strict: false }) as { locale?: string };
	const { shareProfile, isSharing } = useShareProfile({
		username: user.username,
		displayName: user.displayName,
		locale,
	});

	const handleReportUser = () => {
		// TODO: open the report flow when the reporting API is available
		toast.info(`Report user: @${user.username}`);
	};

	const handleBlockUser = () => {
		// TODO: block the user when the blocking API is available
		toast.info(`Block user: @${user.username}`);
	};

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild className="absolute top-2 right-2">
				<Button
					type="button"
					variant="secondary"
					size="icon-xl"
					className="bg-background/80 backdrop-blur-sm hover:bg-background"
					aria-label={t("components.profile.actions.more", "More actions")}
				>
					<IconDotGrid1x3Horizontal />
				</Button>
			</DropdownMenuTrigger>

			<DropdownMenuContent align="end" className="w-48">
				<DropdownMenuItem
					disabled={isSharing}
					onSelect={() => {
						void shareProfile();
					}}
				>
					<IconShareOs />
					{t("components.profile.actions.share_profile", "Share Profile")}
				</DropdownMenuItem>
				<DropdownMenuSeparator />
				<DropdownMenuItem
					disabled
					onClick={handleReportUser}
					variant="destructive"
				>
					<IconFlag1 />
					{t("components.profile.actions.report_user", "Report")}
				</DropdownMenuItem>
				<DropdownMenuItem
					disabled
					variant="destructive"
					onClick={handleBlockUser}
				>
					<IconUserKey />
					{t("components.profile.actions.block_user", "Block user")}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

export default function UserProfile({
	user,
	children,
	activeTab,
	onTabChange,
}: {
	user: TUserProfile;
	children?: React.ReactNode;
	activeTab?: string;
	onTabChange?: (tab: string) => void;
}) {
	const { user: me, isPending } = useAuth();
	const isMe = me?.username === user.username;

	if (isPending) return <UserProfileSkeleton user={user} />;

	return (
		<div className="flex flex-1 flex-col">
			<div className="relative">
				<ProfileCover user={user} />
				{!isMe && <UserProfileMoreMenu user={user} />}
			</div>
			<div className="flex min-h-0 flex-1 flex-col">
				<div className={PROFILE_COLUMNS_CLASS_NAME}>
					<div className={PROFILE_SIDEBAR_COLUMN_CLASS_NAME}>
						<UserProfileSidebar user={user} isMe={isMe} isSuspended={false} />
					</div>

					<div className="flex min-w-0 flex-1 flex-col">
						<UserProfileMainContent
							isSuspended={false}
							isMe={isMe}
							activeTab={activeTab}
							onTabChange={onTabChange}
						>
							{children}
						</UserProfileMainContent>
					</div>
				</div>
			</div>
		</div>
	);
}

export function UserProfileSidebar({
	user,
	isMe,
	isSuspended,
}: {
	user: TUserProfile;
	isMe: boolean;
	isSuspended: boolean;
}) {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const { user: currentUser } = useAuth();
	const isTablet = useIsTablet();
	const createDirectConversation = usePostConversationDirect();
	const actionButtonSize = isTablet ? "2xl" : "xl";
	const aboutTrigger = (
		<DialogTrigger asChild>
			<Button
				type="button"
				variant="link"
				size="sm"
				className="link h-5 w-fit gap-0.5 border-0 text-sm leading-5 focus-visible:ring-inset"
			>
				{t("components.profile.info.about_me", "About me")}
				<IconChevronRight aria-hidden="true" />
			</Button>
		</DialogTrigger>
	);

	const { locale } = useParams({ strict: false }) as { locale?: string };
	const { shareProfile, isSharing } = useShareProfile({
		username: user.username,
		displayName: user.displayName,
		locale,
	});

	const handleOpenSettings = () => {
		void navigate({
			to: ".",
			search: (previous) => ({
				...previous,
				settings: "profile",
			}),

			// Show the standalone settings URL in the adress bar.
			mask: {
				to: "/{-$locale}/settings/profile",
				params: { locale },
				unmaskOnReload: true,
			},
		});
	};

	const requireAuthentication = (action: "follow" | "message") => {
		if (currentUser) return true;

		toast.info(
			action === "follow"
				? t(
						"components.profile.actions.sign_in_to_follow",
						"Please sign in to follow this user.",
					)
				: t(
						"components.profile.actions.sign_in_to_message",
						"Please sign in to message this user.",
					),
		);

		return false;
	};

	const handleFollow = () => {
		if (!requireAuthentication("follow")) return;

		// TODO: replace this toast with the follow-user mutation
		toast.info(`Follow user: @${user.username}`);
	};

	const handleMessage = () => {
		if (!requireAuthentication("message")) return;

		createDirectConversation.mutate(user.userId, {
			onSuccess: (conversation) => {
				if (!conversation.id) {
					toast.error(
						t(
							"components.profile.actions.message_failed",
							"Could not start the conversation. Please try again.",
						),
					);
					return;
				}

				void navigate({
					to: "/{-$locale}/chat/conversation/$conversationId",
					params: {
						locale,
						conversationId: conversation.id,
					},
				});
			},
			onError: () => {
				toast.error(
					t(
						"components.profile.actions.message_failed",
						"Could not start the conversation. Please try again.",
					),
				);
			},
		});
	};

	return (
		<>
			<aside className="pointer-events-none -mt-12 h-fit flex flex-col gap-3 max-lg:px-4 lg:sticky lg:top-20 lg:-mt-16 lg:pb-10 lg:pl-4">
				<div className="relative z-10 flex items-end justify-between gap-2">
					<ImageZoom
						src={user.avatarPath}
						alt={t("ui.image_zoom.avatar", {
							name: user.displayName || user.username,
						})}
						circle
						className="pointer-events-auto self-start"
					>
						<UserAvatar user={user} isHuge hasOutline />
					</ImageZoom>

					<div className="relative flex min-w-0 flex-1 flex-col items-end justify-end self-stretch">
						{!isSuspended && user.userId === KI_PROFILE_ID && <ProfileThought user={user} text={KI_THOUGHT_PREVIEW} />}
						<dl className="flex min-w-0 flex-wrap justify-end gap-x-3 gap-y-1 pb-1 text-center lg:max-xl:flex-col lg:max-xl:items-end">
							{[
								t("components.profile.actions.following"),
								t("components.profile.actions.followers"),
							].map((label) => (
								<div key={label} className="flex flex-col-reverse lg:max-xl:flex-row-reverse lg:max-xl:items-baseline lg:max-xl:gap-1.5">
									<dt className="text-xs leading-4 text-muted-foreground">{label}</dt>
									<dd className="text-sm leading-5 font-semibold tabular-nums">0</dd>
								</div>
							))}
						</dl>
					</div>
				</div>

				<div className="pointer-events-auto flex flex-col gap-4">
					{/* User identity */}
					<div>
						<Typography.Heading
							level={3}
							className="inline-flex w-full items-center gap-2 font-semibold text-foreground!"
						>
							<span className="truncate">{user.displayName}</span>

							<ProfileBadge user={user} />
						</Typography.Heading>

						<Typography.Paragraph
							size={"base"}
							className="text-muted-foreground!"
						>
							@{user.username}
						</Typography.Paragraph>
					</div>

					<div className="flex items-center gap-2">
						{isMe ? (
							<>
								<Button
									type="button"
									className="min-w-0 flex-1 px-2.5 text-sm"
									variant={"outline"}
									size={actionButtonSize}
									aria-label={t("components.profile.actions.edit_profile", "Edit profile")}
									onClick={handleOpenSettings}
								>
									<IconPencil aria-hidden="true" />
									{t("ui.edit", "Edit")}
								</Button>
								<Button
									type="button"
									variant="outline"
									size={actionButtonSize}
									className="min-w-0 flex-1 px-2.5 text-sm"
									aria-busy={isSharing}
									aria-label={t("components.profile.actions.share_profile", "Share profile")}
									disabled={isSharing}
									onClick={() => {
										void shareProfile();
									}}
								>
									<IconShareOs aria-hidden="true" />
									{t("ui.share", "Share")}
								</Button>
							</>
						) : (
							<>
								<FollowButton
									isFollowing={false}
									loading={false}
									canFollow={false}
									onToggle={handleFollow}
									showText
									size={actionButtonSize}
									className="min-w-0 flex-1 px-2.5"
								/>
								<Button
									type="button"
									variant="secondary"
									className="min-w-0 flex-1 px-2.5"
									disabled={createDirectConversation.isPending}
									size={actionButtonSize}
									onClick={handleMessage}
								>
									{t("components.profile.actions.message", "Message")}
								</Button>
							</>
						)}
						{user.roles.includes(TRoles.Artist) && user.isVerified && (
							<Tooltip delayDuration={150}>
								<TooltipTrigger asChild>
									<span className="inline-flex shrink-0 cursor-not-allowed rounded-full">
										<Button
											disabled
											type="button"
											variant="secondary"
											size={actionButtonSize}
											className="aspect-square px-0"
											aria-label={t("components.profile.actions.queue")}
										>
											<IconTasks aria-hidden="true" className="size-[18px]" />
										</Button>
									</span>
								</TooltipTrigger>
								<TooltipContent variant="popover">
									{t("components.profile.actions.queue")}
								</TooltipContent>
							</Tooltip>
						)}
					</div>

					<Dialog>
						{isSuspended ? (
							<div className="flex flex-col items-start">
								{!isMe && (
									<p className="text-sm text-muted-foreground">
										{t("components.profile.info.suspended", "This account is suspended.")}
									</p>
								)}
								{aboutTrigger}
							</div>
						) : (
							<ProfileBio user={user} previewAction={aboutTrigger} />
						)}
						<ProfileDetailsContent user={user} />
					</Dialog>

					{!isSuspended && user.userId === KI_PROFILE_ID && (
						<div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
							<ProfilePronounsSummary user={user} />
							<ProfileLocalTimeSummary />
							<ProfileLanguageSummary />
						</div>
					)}

					{/* Public profile links */}
					<ProfileSocials socials={user.socials} />
					{!isSuspended && <ProfilePaymentMethods profileId={user.userId} />}
				</div>
			</aside>
		</>
	);
}

function UserFeeds({
	isMe,
	children,
}: {
	isMe: boolean;
	children?: React.ReactNode;
	activeTab?: string;
	onTabChange?: (tab: string) => void;
}) {
	const { t } = useTranslation();
	const availableFeeds = useAvailableFeeds(isMe);

	if (availableFeeds.length === 0) {
		return (
			<div className="flex h-full min-h-0 flex-1 flex-col items-center justify-center">
				<EmptyPage
					icon={IconUser}
					title={t("components.profile.feeds.empty.title")}
					description={t("components.profile.feeds.empty.description")}
				/>
			</div>
		);
	}

	return (
		<div className="flex min-h-0 flex-1 flex-col">
			{/* TODO: TABS DISABLED TILL WE WILL NOT TAKE CARE OF COMMMISSIONS AND OTHER STUFF */}
			{/* <div className="mb-6 shrink-0 justify-start pb-0 pt-2 transition-all">
				<ScrollShadow
					orientation="horizontal"
					className="h-full w-full"
					hideScrollBar
				>
					<div className="w-full border-b">
						<ProfileFeedTabs
							items={availableFeeds}
							value={currentFeed}
							onValueChange={handleTabChange}
							size="lg"
						/>
					</div>
				</ScrollShadow>
			</div> */}

			<div className="mt-2 flex min-h-0 lg:mt-6 flex-1 flex-col pb-4 lg:pb-6">
				{children}
			</div>
		</div>
	);
}

function UserProfileMainContent({
	isMe,
	isSuspended,
	children,
	activeTab,
	onTabChange,
}: {
	isMe: boolean;
	isSuspended: boolean;
	children?: React.ReactNode;
	activeTab?: string;
	onTabChange?: (tab: string) => void;
}) {
	return (
		<main className="flex min-h-0 min-w-0 flex-1 flex-col pt-0">
			{!isSuspended && (
				<UserFeeds
					isMe={isMe}
					activeTab={activeTab}
					onTabChange={onTabChange}
				>
					{children}
				</UserFeeds>
			)}
		</main>
	);
}
