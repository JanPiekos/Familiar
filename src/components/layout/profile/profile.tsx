import { KI_PROFILE_ID } from "@/lib/profile-preview";
import { Typography } from "@heroui/react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { IconChevronRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronRight";
import { IconDotGrid1x3Horizontal } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconDotGrid1x3Horizontal";
import { IconFlag1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFlag1";
import { IconShareOs } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconShareOs";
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
import { usePostConversationDirect } from "@/hooks/chat/use-chat";
import { useAvailableFeeds } from "@/hooks/feed/use-available-feeds";
import { useIsTablet } from "@/hooks/ui/use-mobile";
import { useShareProfile } from "@/hooks/user/use-share-profile";
import { createStaticList } from "@/lib/utils";
import { useAuth } from "@/providers/auth";
import type { TUserProfile } from "@/types/user";
import { TRoles } from "@/types/user/roles";
import UserAvatar from "./avatar";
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
	isMe = false,
	hasQueue = false,
	hasBio = true,
	linkCount = 2,
}: {
	isMe?: boolean;
	hasQueue?: boolean;
	hasBio?: boolean;
	linkCount?: number;
}) {
	return (
		<aside
			aria-hidden="true"
			className="-mt-12 h-fit flex flex-col gap-3 max-lg:px-4 lg:sticky lg:top-20 lg:-mt-16 lg:pb-10 lg:pl-4"
		>
			<div className="relative z-10 flex">
				<Skeleton className="size-24 rounded-full ring-6 ring-background md:size-32" />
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
				<div className="flex flex-col gap-2">
					<div className="flex gap-2">
						<Skeleton className="h-11 flex-1 rounded-full lg:h-10" />
						{isMe && <Skeleton className="h-11 flex-1 rounded-full lg:h-10" />}
						{!isMe && <Skeleton className="h-11 flex-1 rounded-full lg:h-10" />}
					</div>
					{hasQueue && (
						<Skeleton className="h-11 w-full rounded-full lg:h-10" />
					)}
				</div>
				<div className="flex h-4 items-center gap-2">
					<Skeleton className="h-3 w-20" />
					<Skeleton className="h-3 w-20" />
				</div>
				{hasBio && (
					<div className="text-sm whitespace-pre-wrap prose-p:m-0 prose prose-sm dark:prose-invert max-w-none">
						<p>
							<SkeletonText className="w-full" />
							<SkeletonText className="w-4/5" />
						</p>
					</div>
				)}
				<div className="link h-auto w-fit self-start text-left text-xs">
					<SkeletonText className="w-20" />
				</div>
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
							isMe={isMe}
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
				<div className="relative z-10 flex flex-row items-start justify-between gap-4 lg:flex-col lg:justify-start">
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

					{/* Mobile actions */}
					{/* <div className="flex w-fit max-w-full shrink-0 gap-2 self-end sm:hidden">
						{!isMe ? (
							<>
								<FollowButton
									isFollowing={false}
									loading={false}
									canFollow={false}
									onToggle={() => { }}
									showText
								/>

								{user.roles.includes(
									TRoles.Artist,
								) &&
									user.isVerified && (
										<Button
											type="button"
											variant="secondary"
											size="icon-xl"
										>
											<OutlineListBoxes />
										</Button>
									)}

								<Button
									type="button"
									variant="secondary"
									disabled
									size="icon-xl"
								>
									<OutlineChat />
								</Button>

								<Button
									type="button"
									variant="ghost"
									size="icon-xl"
								>
									<OutlineMore />
								</Button>
							</>
						) : (
							<>
								<Button
									type="button"
									className="flex-1"
									size={actionButtonSize}
									variant="secondary"
									onClick={
										handleOpenSettings
									}
								>
									{t(
										"components.profile.actions.edit_profile",
										"Edit profile",
									)}
								</Button>

								{user.roles.includes(
									TRoles.Artist,
								) &&
									user.isVerified && (
										<Button
											type="button"
											variant="secondary"
											size="icon-2xl"
										>
											<OutlineListBoxes />
										</Button>
									)}
							</>
						)}
					</div> */}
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

					{/* Desktop actions */}
					<div className="flex flex-col gap-2">
						{isMe ? (
							<div className="flex flex-wrap gap-2">
								<Button
									type="button"
									className="min-w-0 flex-1 px-2.5 text-sm"
									variant={"outline"}
									size={actionButtonSize}
									onClick={handleOpenSettings}
								>
									{t("components.profile.actions.edit_profile", "Edit profile")}
								</Button>
								<Button
									type="button"
									variant="outline"
									size={actionButtonSize}
									className="min-w-0 flex-1 px-2.5 text-sm"
									aria-busy={isSharing}
									disabled={isSharing}
									onClick={() => {
										void shareProfile();
									}}
								>
									{t(
										"components.profile.actions.share_profile",
										"Share Profile",
									)}
								</Button>

								{user.roles.includes(TRoles.Artist) && user.isVerified && (
									<Button
										disabled
										type="button"
										variant="secondary"
										size={actionButtonSize}
										className="w-full"
									>
										{t("components.profile.actions.queue", "Queue")}
										{/* <OutlineListBoxes /> */}
									</Button>
								)}
							</div>
						) : (
							<div className="flex flex-col gap-2">
								<div className="flex w-full gap-2">
									<FollowButton
										isFollowing={false}
										loading={false}
										canFollow={false}
										onToggle={handleFollow}
										showText
										size={actionButtonSize}
										className="flex-1"
									/>

									<Button
										type="button"
										variant="secondary"
										className="flex-1"
										disabled={createDirectConversation.isPending}
										size={actionButtonSize}
										onClick={handleMessage}
									>
										{t("components.profile.actions.message", "Message")}
										{/* <OutlineChat /> */}
									</Button>
								</div>

								{user.roles.includes(TRoles.Artist) && user.isVerified && (
									<Button
										disabled
										type="button"
										variant="secondary"
										size={actionButtonSize}
										className="w-full"
									>
										{t("components.profile.actions.queue", "Queue")}
										{/* <OutlineListBoxes /> */}
									</Button>
								)}
							</div>
						)}
					</div>

					{/* Follow statistics */}
					<div className="flex gap-2 text-xs text-muted-foreground">
						<div className="flex items-center gap-2">
							<span className="flex items-center gap-2">
								<Typography.Root type={"body-xs"} className="font-semibold">
									0
								</Typography.Root>

								{t("components.profile.actions.following", "following")}
							</span>
						</div>

						<div className="flex items-center gap-2">
							<span className="flex items-center gap-2">
								<Typography.Root type={"body-xs"} className="font-semibold">
									0
								</Typography.Root>

								{t("components.profile.actions.followers", "followers")}
							</span>
						</div>
					</div>

					{/* Biography */}
					{!isSuspended ? (
						<ProfileBio user={user} isShort />
					) : (
						!isMe && (
							<p className="text-sm text-muted-foreground">
								{t(
									"components.profile.info.suspended",
									"This account is suspended.",
								)}
							</p>
						)
					)}

					{/* About dialog */}
					<Dialog>
						<DialogTrigger asChild>
							<Button
								type="button"
								variant="link"
								size="sm"
								className="link h-auto w-fit self-start justify-start text-left text-xs text-muted-foreground hover:text-foreground"
							>
								{t("components.profile.info.about_me", "About me")}

								<IconChevronRight />
							</Button>
						</DialogTrigger>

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
