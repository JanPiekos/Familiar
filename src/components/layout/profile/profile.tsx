import { IconDotGrid1x3Horizontal } from "@central-icons-react/round-filled-radius-3-stroke-2/IconDotGrid1x3Horizontal";
import { IconChevronRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronRight";
import { IconCircleBanSign } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCircleBanSign";
import { IconFlag1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFlag1";
import { IconLock } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLock";
import { IconPencil } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPencil";
import { IconShareOs } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconShareOs";
import { IconUnblock } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUnblock";
import { Typography } from "@heroui/react";
import { useHydrated, useNavigate, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
	PortfolioContentSkeleton,
	PortfolioGridSkeleton,
} from "@/components/layout/profile/feed/portfolio-skeleton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ImageZoom as StandardImageZoom } from "@/components/ui/image-zoom";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAvailableFeeds } from "@/hooks/feed/use-available-feeds";
import { useIsTablet } from "@/hooks/ui/use-mobile";
import { useRelationship } from "@/hooks/user/use-relationship";
import { useShareProfile } from "@/hooks/user/use-share-profile";
import { KI_PROFILE_ID } from "@/lib/profile-preview";
import { createStaticList } from "@/lib/utils";
import { useAuth } from "@/providers/auth";
import type { TUserProfile } from "@/types/user";
import { TRoles } from "@/types/user/roles";
import UserAvatar from "./avatar";
import { ProfileBadge } from "./badge";
import { ProfileBio } from "./bio";
import { ProfileCover, ProfileCoverSkeleton } from "./cover";
import { ProfileFollowButton } from "./follow-button";
import { ProfilePaymentMethods } from "./payment-methods";
import {
	ProfileFollowStats,
	ProfileMessageButton,
	ProfileQueueButton,
} from "./profile-actions";
import { ProfileDetailsContent } from "./profile-details";
import {
	ProfileLanguageSummary,
	ProfileLocalTimeSummary,
	ProfilePronounsSummary,
} from "./profile-language-preview";
import { MusicAvatarZoom } from "./profile-music-player";
import { ProfileThought } from "./profile-thought";
import { useRelationshipActions } from "./relationship-confirmation";
import { ProfileSocials } from "./socials";

const CHARACTER_SKELETON_ITEMS = createStaticList("character-skeleton", 10);
const COMMISSION_SKELETON_ITEMS = createStaticList("commission-skeleton", 2);
const PROFILE_LINK_SKELETONS = createStaticList("profile-link", 3);
const PROFILE_COLUMNS_CLASS_NAME = "flex flex-1 flex-col gap-4 lg:flex-row";
const PROFILE_SIDEBAR_COLUMN_CLASS_NAME = "min-w-0 shrink-0 lg:w-72 xl:w-80";
const PROFILE_ACTION_CLASS_NAME =
	"min-w-0 flex-1 px-2.5 @max-[21rem]/actions:text-sm @max-[19rem]/actions:text-xs @max-[19rem]/actions:[&_svg]:size-4!";

export function UserInfoSkeleton({
	hasQueue = false,
	hasBio = true,
}: {
	hasQueue?: boolean;
	hasBio?: boolean;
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
						<div
							key={stat}
							className="flex flex-col items-center gap-1 lg:max-xl:flex-row"
						>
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
				{/* Keep the row stable while the route and sign-in state load separately. */}
				<div data-slot="profile-links-skeleton" className="flex min-w-0 gap-1.5">
					{PROFILE_LINK_SKELETONS.map(({ id }) => (
						<Skeleton key={id} className="h-8 w-24 min-w-0 rounded-full" />
					))}
				</div>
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
	if (tab === "bookmarks") return <PortfolioGridSkeleton />;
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
	const hydrated = useHydrated();
	const { username, tab, folderSlug } = useParams({ strict: false }) as {
		username?: string;
		tab?: string;
		folderSlug?: string;
	};
	const isMe = Boolean(
		hydrated &&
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

	const { user: viewer } = useAuth();
	const { data } = useRelationship(user.userId);
	const update = useRelationshipActions(user.userId, user.username);
	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger
					ref={update.triggerRef}
					asChild
					className="absolute top-2 right-2"
				>
					<Button
						type="button"
						variant="secondary"
						size="icon-xl"
						className="bg-background/80 backdrop-blur-sm hover:bg-background"
						aria-label={t("components.profile.actions.more", "More actions")}
					>
						<IconDotGrid1x3Horizontal
							aria-hidden="true"
							mode="raw"
							className="size-4.5"
						/>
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
					{viewer && (
						<DropdownMenuItem
							disabled={update.isPending || !data}
							variant="destructive"
							aria-haspopup="dialog"
							onSelect={() =>
								update.request(data?.blocking ? "unblock" : "block")
							}
						>
							{data?.blocking ? (
								<IconUnblock aria-hidden="true" mode="raw" />
							) : (
								<IconCircleBanSign aria-hidden="true" mode="raw" />
							)}
							{t(data?.blocking ? "community.unblock" : "community.block")}
						</DropdownMenuItem>
					)}
				</DropdownMenuContent>
			</DropdownMenu>
			{update.dialog}
		</>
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
	const isMe = Boolean(me?.userId && me.userId === user.userId);

	if (isPending) return <UserProfileSkeleton user={user} />;

	return (
		<div className="flex flex-1 flex-col">
			<div className="relative">
				<ProfileCover user={user} signedIn={!!me} />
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

	const isTablet = useIsTablet();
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

	return (
		<>
			<aside className="pointer-events-none -mt-12 h-fit flex flex-col gap-3 max-lg:px-4 lg:sticky lg:top-20 lg:-mt-16 lg:pb-10 lg:pl-4">
				<ProfilePortrait user={user} isSuspended={isSuspended} />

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

					<div className="@container/actions flex items-center gap-2">
						{isMe ? (
							<>
								<Button
									type="button"
									className="min-w-0 flex-1 px-2.5 text-sm"
									variant={"outline"}
									size={actionButtonSize}
									aria-label={t(
										"components.profile.actions.edit_profile",
										"Edit profile",
									)}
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
									aria-label={t(
										"components.profile.actions.share_profile",
										"Share profile",
									)}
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
								<ProfileFollowButton
									userId={user.userId}
									username={user.username}
									size={actionButtonSize}
									className={PROFILE_ACTION_CLASS_NAME}
								/>
								<ProfileMessageButton
									userId={user.userId}
									size={actionButtonSize}
									className={PROFILE_ACTION_CLASS_NAME}
								/>
							</>
						)}
						<ProfileQueueButton
							user={user}
							size="icon-xl"
							className={isTablet ? "size-11" : undefined}
						/>
					</div>

					<Dialog>
						{isSuspended ? (
							<div className="flex flex-col items-start">
								{!isMe && (
									<p className="text-sm text-muted-foreground">
										{t(
											"components.profile.info.suspended",
											"This account is suspended.",
										)}
									</p>
								)}
								{aboutTrigger}
							</div>
						) : (
							<ProfileBio user={user} previewAction={aboutTrigger} />
						)}
						<ProfileDetailsContent user={user} />
					</Dialog>

					{!isSuspended &&
						Boolean(
							user.pronouns || user.timeZone || user.spokenLanguages?.length,
						) && (
							<div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
								<ProfilePronounsSummary user={user} />
								<ProfileLocalTimeSummary timeZone={user.timeZone} />
								<ProfileLanguageSummary languages={user.spokenLanguages} />
							</div>
						)}

					{/* Public profile links */}
					<ProfileSocials links={user.links} socials={user.socials} />
					{!isSuspended && (
						<ProfilePaymentMethods methods={user.paymentLinks} />
					)}
				</div>
			</aside>
		</>
	);
}

function UserFeeds({
	isMe,
	children,
	activeTab = "portfolio",
	onTabChange,
}: {
	isMe: boolean;
	children?: React.ReactNode;
	activeTab?: string;
	onTabChange?: (tab: string) => void;
}) {
	const { t } = useTranslation();
	const feeds = useAvailableFeeds(isMe);
	const current = activeTab === "saved" ? "bookmarks" : activeTab;
	if (!isMe)
		return (
			<div className="mt-2 flex min-h-0 flex-1 flex-col pb-4 lg:mt-6 lg:pb-6">
				{children}
			</div>
		);
	return (
		<Tabs
			value={current}
			onValueChange={onTabChange}
			className="mt-2 min-h-0 flex-1 gap-4 pb-4 lg:mt-3 lg:pb-6"
		>
			<div className="flex items-center gap-2 border-b max-lg:px-4">
				<TabsList
					aria-label={t("community.profileTabs")}
					variant="line"
					className="h-12 min-w-0 flex-1 justify-start gap-1 rounded-none bg-transparent p-0"
				>
					{feeds.map(({ id, label, icon, activeIcon }) => {
						const Icon = id === current ? activeIcon : icon;
						return (
							<TabsTrigger
								key={id}
								value={id}
								className="h-full gap-2 rounded-xl px-4 max-[380px]:gap-1.5 max-[380px]:px-2 font-medium group-data-[orientation=horizontal]/tabs:after:-bottom-px! group-data-[orientation=horizontal]/tabs:after:h-0.5! sm:flex-none"
							>
								<Icon aria-hidden="true" className="size-5.5" />
								{label}
							</TabsTrigger>
						);
					})}
				</TabsList>
				{current === "bookmarks" && (
					<span
						className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground"
						title={t("community.privateBookmarks")}
					>
						<IconLock aria-hidden="true" className="size-4" />
						<span className="max-sm:sr-only">
							{t("community.privateBookmarks")}
						</span>
					</span>
				)}
			</div>
			<TabsContent
				value={current}
				className="flex min-h-0 min-w-0 flex-col text-base"
			>
				{children}
			</TabsContent>
		</Tabs>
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
				<UserFeeds isMe={isMe} activeTab={activeTab} onTabChange={onTabChange}>
					{children}
				</UserFeeds>
			)}
		</main>
	);
}

function ProfilePortrait({user, isSuspended}: {user:TUserProfile;isSuspended:boolean}) {
	const {t} = useTranslation();
	const { user: viewer } = useAuth();
	const showKiPreview = !isSuspended && user.userId === KI_PROFILE_ID;
	const ImageZoom = showKiPreview ? MusicAvatarZoom : StandardImageZoom;
	return (
				<div className="relative z-10 flex items-end justify-between gap-2">
					<ImageZoom
						src={user.avatarPath}
						originalId={viewer ? user.avatarMediaId : undefined}
						alt={t("ui.image_zoom.avatar", {
							name: user.displayName || user.username,
						})}
						circle
						className="pointer-events-auto self-start"
					>
						<UserAvatar
							user={user}
							mediaId={user.avatarMediaId}
							isHuge
							hasOutline
						/>
					</ImageZoom>

					<div className="relative flex min-w-0 flex-1 flex-col items-end justify-end self-stretch">
						{!isSuspended && user.thought?.text && (
							<ProfileThought
								user={user}
								text={user.thought.text}
								createdAt={user.thought.createdAt}
								updatedAt={user.thought.updatedAt}
							/>
						)}
						<ProfileFollowStats user={user} />
					</div>
				</div>
	);
}
