import { dateFormatter } from "@/lib/formatters";
import { IconHeart as FilledIconHeart } from "@central-icons-react/round-filled-radius-3-stroke-2/IconHeart";
import { IconArrowLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowLeft";
import { IconBubble2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBubble2";
import { IconChevronLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronLeft";
import { IconChevronRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronRight";
import { IconDotGrid1x3Horizontal } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconDotGrid1x3Horizontal";
import { IconFlag1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFlag1";
import { IconHeart } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconHeart";
import { IconPencil } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPencil";
import { IconSend } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconSend";
import { IconShieldCrossed } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconShieldCrossed";
import { IconSquareBehindSquare1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconSquareBehindSquare1";
import { IconTrashCan } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTrashCan";
import { ScrollShadow, Typography } from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
	type ComponentProps,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { postPreview } from "@/api/media/preview";
import type { PortfolioPostResponse } from "@/api/portfolio/posts/post-types";
import { getBookmarkActionIcon } from "@/components/icons/bookmark-action-icon";
import { EmptyPage } from "@/components/layout/empty-page";
import { AlertDialog } from "@/components/ui/alert-dialog";
import { AnimatedCount } from "@/components/ui/animated-count";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ImageZoom } from "@/components/ui/image-zoom";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { Spinner } from "@/components/ui/spinner";
import {
	useArtistPortfolioPost,
	useDeletePortfolioPost,
} from "@/hooks/portfolio/use-portfolio";
import {
	usePostBookmark,
	usePostLike,
} from "@/hooks/portfolio/use-post-engagement";
import { useImageSource } from "@/hooks/use-image-source";
import { useProfileBadges } from "@/hooks/user/use-profile-badges";
import { useUserByUsername } from "@/hooks/user/use-user";
import { localizePath } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth";
import type { TUserProfile } from "@/types/user";
import { ContentWarningOverlay } from "../../content-warning-overlay";
import { BadgeNameMarks } from "../../profile/badge-showcase";
import { UserIdentityContent } from "../../profile/user";
import { usePostComments } from "./post-comments";
import { PostConfirmationContent } from "./post-confirmation-content";
import { PostManagementDialog } from "./post-management-dialog";
import { PostViewerLayout } from "./post-viewer-layout";
import { PostWarningsDialog } from "./post-warnings-dialog";

type BookmarkPost = PortfolioPostResponse & { creator?: TUserProfile | null };

interface PortfolioPostModalProps {
	bookmark?: BookmarkPost;
	postId: string;
	username?: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

interface PortfolioPostPageProps {
	postId: string;
	username?: string;
	onBack?: () => void;
	onDeleted?: () => void;
}

type PostRequest = {
	bookmark?: BookmarkPost;
	postId: string;
	username?: string;
	onDeleted?: () => void;
};

function usePostData({ bookmark, postId, username }: PostRequest) {
	const { user: currentUser, isPending: isAuthPending } = useAuth();
	// A bookmark belongs to the viewer, but the artwork can belong to anyone.
	const requestedUsername = bookmark
		? ""
		: username || currentUser?.username || "";

	const {
		data: fetchedPost,
		isPending: isPostPending,
		isError: isPostError,
	} = useArtistPortfolioPost(requestedUsername, postId, {
		viewer: currentUser,
		enabled: !isAuthPending && !bookmark,
	});
	const post = bookmark ?? fetchedPost;
	const { user: artist, isPending: isUserPending } = useUserByUsername(
		post ? requestedUsername : "",
	);

	if (bookmark) {
		return {
			post: bookmark,
			profileUser: bookmark.creator,
			currentUser,
			requestedUsername,
			isError: false,
			isPending: isAuthPending,
		};
	}
	const profileUser = artist;
	const isError = !isAuthPending && (isPostError || !requestedUsername);
	const isPending =
		!isError &&
		(isAuthPending || isPostPending || Boolean(post && isUserPending));
	return {
		isError,
		isPending,
		requestedUsername,
		currentUser,
		post,
		profileUser,
	};
}

function usePortfolioPostController(request: PostRequest) {
	const { bookmark, postId, onDeleted } = request;
	const { t, i18n } = useTranslation();
	const queryClient = useQueryClient();
	const {
		isError,
		isPending,
		requestedUsername,
		currentUser,
		post,
		profileUser,
	} = usePostData(request);

	const deletePostMutation = useDeletePortfolioPost();

	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const [editDialogOpen, setEditDialogOpen] = useState(false);
	const deleteRequest = useRef<{
		active: boolean;
		onExited?: () => void;
	} | null>(null);
	// biome-ignore lint/correctness/useExhaustiveDependencies: Changing posts or profiles cancels completion of the old view's deletion.
	useEffect(
		() => () => {
			const pending = deleteRequest.current;
			if (pending) {
				pending.active = false;
				pending.onExited?.();
			}
		},
		[postId, requestedUsername],
	);
	const [warningsDialogOpen, setWarningsDialogOpen] = useState(false);
	const commentsRef = useRef<HTMLElement>(null);
	const comments = usePostComments(postId);
	const like = usePostLike(currentUser?.userId ?? "", postId, post);
	const toggleBookmark = usePostBookmark(currentUser?.userId ?? "", postId);
	const bookmarked = !!bookmark || !!post?.bookmarkedByCurrentUser;
	const signedIn = !!currentUser;

	const gallery = usePostGallery(post);

	const { displayTitle, postPath, createdAt, sharePost } = usePostSharing(
		post,
		profileUser?.username,
	);
	const canManagePost = Boolean(
		!bookmark &&
			post &&
			!isError &&
			currentUser?.userId &&
			currentUser.userId === profileUser?.userId,
	);

	const handleDelete = async () => {
		if (
			deleteRequest.current ||
			!deleteDialogOpen ||
			deletePostMutation.isPending
		)
			return;
		const pending: { active: boolean; onExited?: () => void } = {
			active: true,
		};
		deleteRequest.current = pending;
		try {
			await deletePostMutation.mutateAsync(postId);
			if (!pending.active) return;

			toast.success(
				t(
					"components.portfolio.post.delete.success",
					"Post deleted successfully",
				),
			);

			await new Promise<void>((resolve) => {
				pending.onExited = resolve;
				setDeleteDialogOpen(false);
			});

			await Promise.all([
				queryClient.invalidateQueries({
					queryKey: ["portfolio"],
				}),
				queryClient.invalidateQueries({
					queryKey: ["profile-content"],
				}),
			]);

			if (pending.active) onDeleted?.();
		} catch {
			if (pending.active)
				toast.error(
					t("components.portfolio.post.delete.error", "Failed to delete post"),
				);
		} finally {
			if (deleteRequest.current === pending) deleteRequest.current = null;
		}
	};

	return {
		t,
		i18n,
		post,
		isPending,
		isError,
		profileUser,
		deletePostMutation,
		deleteDialogOpen,
		setDeleteDialogOpen,
		editDialogOpen,
		setEditDialogOpen,
		warningsDialogOpen,
		setWarningsDialogOpen,
		...gallery,
		like,
		signedIn,
		commentsRef,
		comments,
		postPath,
		sharePost,
		bookmarked,
		bookmark: toggleBookmark,
		displayTitle,
		createdAt,
		canManagePost,
		handleDelete,
		finishDeleteExit: () => deleteRequest.current?.onExited?.(),
	};
}

type Controller = ReturnType<typeof usePortfolioPostController>;

function PostHeader({
	controller,
	linkToCreator = false,
}: {
	controller: Controller;
	linkToCreator?: boolean;
}) {
	const { profileUser, t, i18n } = controller;
	const { selected } = useProfileBadges(profileUser);
	if (linkToCreator && profileUser === null) {
		return <Spinner />;
	}
	if (!profileUser?.username) {
		return (
			<span className="text-sm text-muted-foreground">
				{t("community.creatorUnavailable")}
			</span>
		);
	}

	const identity = (
		<UserIdentityContent
			avatarSize="md"
			user={profileUser}
			nameAdornment={<BadgeNameMarks ids={selected} compact />}
		/>
	);
	const className = "flex w-fit min-w-0 max-w-full items-center gap-3";
	return linkToCreator ? (
		<Link
			to={localizePath(
				`/user/${encodeURIComponent(profileUser.username)}`,
				i18n.language,
			)}
			preload={false}
			className={cn(className, "group/author rounded-xl focus-visible:ring-2")}
		>
			{identity}
		</Link>
	) : (
		<div className={className}>{identity}</div>
	);
}

function PostMoreMenuItems({ controller }: { controller: Controller }) {
	const {
		t,
		canManagePost,
		setDeleteDialogOpen,
		setEditDialogOpen,
		setWarningsDialogOpen,
		postPath,
		sharePost,
	} = controller;

	if (canManagePost) {
		return (
			<>
				<DropdownMenuItem onSelect={() => setEditDialogOpen(true)}>
					<IconPencil className="size-4" />
					{t("components.portfolio.post.manage.edit", "Edit post")}
				</DropdownMenuItem>

				<DropdownMenuItem onSelect={() => setWarningsDialogOpen(true)}>
					<IconShieldCrossed className="size-4" />
					{t("components.portfolio.post.warnings.title")}
				</DropdownMenuItem>
				<DropdownMenuSeparator />

				<DropdownMenuItem
					variant="destructive"
					onSelect={() => {
						setDeleteDialogOpen(true);
					}}
				>
					<IconTrashCan className="size-4" />
					{t("components.portfolio.post.manage.delete", "Delete post")}
				</DropdownMenuItem>
			</>
		);
	}

	return (
		<>
			<DropdownMenuItem disabled={!postPath} onSelect={() => void sharePost()}>
				<IconSquareBehindSquare1 className="size-4" />
				{t("components.portfolio.post.manage.copy_link", "Copy link")}
			</DropdownMenuItem>
			<DropdownMenuSeparator />
			<DropdownMenuItem
				disabled
				variant={"destructive"}
				onSelect={() => {
					toast.info(
						t(
							"components.portfolio.post.report_coming_soon",
							"Report feature coming soon!",
						),
					);
				}}
			>
				<IconFlag1 className="size-4" />
				{t("components.portfolio.post.manage.report", "Report post")}
			</DropdownMenuItem>
		</>
	);
}

function PostMedia({
	controller,
	preview = false,
}: {
	controller: Controller;
	preview?: boolean;
}) {
	const {
		t,
		post,
		images,
		activeMediaIndex,
		setActiveMediaIndex,
		goToPreviousMedia,
		goToNextMedia,
	} = controller;
	if (!post) return null;
	return (
		<ContentWarningOverlay
			key={post.id}
			warnings={post.contentWarnings}
			variant={preview ? "compact" : "default"}
			hideButtonClassName={cn(
				preview && "right-3 size-10",
				images.length > 1 ? "top-9" : preview && "top-3",
			)}
			className="size-full"
		>
			<div
				className={cn(
					"relative flex size-full min-h-0 items-center justify-center overflow-hidden",
					preview ? "bg-muted/30" : "bg-black",
				)}
			>
				<CurrentMedia controller={controller} />

				{images.length > 1 && (
					<>
						<div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-between px-4">
							<Button
								type="button"
								variant="secondary"
								size="icon-xl"
								aria-label={t(
									"components.portfolio.post.previous_media",
									"Previous image",
								)}
								className="pointer-events-auto active:translate-y-0!"
								onClick={goToPreviousMedia}
							>
								<IconChevronLeft aria-hidden="true" />
							</Button>

							<Button
								type="button"
								variant="secondary"
								size="icon-xl"
								aria-label={t(
									"components.portfolio.post.next_media",
									"Next image",
								)}
								className="pointer-events-auto active:translate-y-0!"
								onClick={goToNextMedia}
							>
								<IconChevronRight aria-hidden="true" />
							</Button>
						</div>

						<div
							aria-hidden="true"
							className="pointer-events-none absolute inset-x-0 top-0 z-10 h-16 bg-linear-to-b from-black/45 to-transparent"
						/>
						<div className="absolute left-1/2 top-0 z-10 flex w-3/4 -translate-x-1/2 gap-1">
							{images.map((image, index) => (
								<button
									key={image.id || image.fullSize?.id || image.thumbnail?.id}
									type="button"
									aria-current={index === activeMediaIndex ? "true" : undefined}
									aria-label={t("ui.show_image_value0", {
										defaultValue: "Show image {{value0}}",
										value0: index + 1,
									})}
									className="group/indicator flex h-8 min-w-0 flex-1 cursor-pointer items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-white"
									onClick={() => setActiveMediaIndex(index)}
								>
									<span
										aria-hidden="true"
										className={cn(
											"h-0.75 w-full rounded-full bg-white/35 transition-colors group-hover/indicator:bg-white/70 motion-reduce:transition-none",
											index === activeMediaIndex &&
												"bg-white group-hover/indicator:bg-white",
										)}
									/>
								</button>
							))}
						</div>
					</>
				)}
			</div>
		</ContentWarningOverlay>
	);
}

function PostDetails({ controller }: { controller: Controller }) {
	const { post, displayTitle, createdAt } = controller;
	if (!post) return null;
	return (
		<article className="space-y-4 p-5 sm:p-6">
			<div className="space-y-2">
				<h2 className="wrap-break-word text-xl font-semibold leading-snug text-foreground">
					{displayTitle}
				</h2>
				{createdAt && (
					<p className="text-xs text-muted-foreground">{createdAt}</p>
				)}
			</div>
			{post.description && (
				<Typography.Paragraph
					size="sm"
					className="whitespace-pre-wrap wrap-break-word text-foreground leading-relaxed"
				>
					{post.description}
				</Typography.Paragraph>
			)}
			{post.tags && post.tags.length > 0 && (
				<div className="flex flex-wrap gap-x-2 gap-y-1 text-sm">
					{post.tags.map((tag) => (
						<span key={tag} className="wrap-break-word text-primary">
							#{tag.replace(/^#/, "")}
						</span>
					))}
				</div>
			)}
			<section
				ref={controller.commentsRef}
				aria-label={controller.t("community.comments")}
				tabIndex={-1}
				className="scroll-mt-4 border-t pt-4 outline-none"
			>
				<h3 className="text-sm font-semibold">
					{controller.t("community.comments")}
				</h3>
				{controller.comments.list}
			</section>
		</article>
	);
}

function PostFooter({ controller }: { controller: Controller }) {
	return (
		<>
			{controller.signedIn && (
				<div className="px-4 pt-3">{controller.comments.composer}</div>
			)}
			<PostActions controller={controller} />
		</>
	);
}

function PostActionButton({
	label,
	detail,
	...props
}: ComponentProps<typeof Button> & { label: string; detail?: string }) {
	return (
		<Tooltip delayDuration={150}>
			<TooltipTrigger asChild>
				<Button type="button" variant="ghost" aria-label={label} {...props} />
			</TooltipTrigger>
			<TooltipContent variant="popover" side="top" collisionPadding={8}>
				{label}
				{detail && ` · ${detail}`}
			</TooltipContent>
		</Tooltip>
	);
}

const compactCountThreshold = 10_000;
const compactCount = { notation: "compact", maximumFractionDigits: 1 } as const;
const wholeCompactCount = {
	notation: "compact",
	maximumFractionDigits: 0,
} as const;

function PostActions({ controller }: { controller: Controller }) {
	const {
		t,
		i18n,
		like,
		signedIn,
		commentsRef,
		bookmarked,
		bookmark,
		post,
		postPath,
		sharePost,
	} = controller;
	const needsLogin = () => toast.info(t("community.signIn"));
	// A 4px border leaves a 36px pill. Center the 22px icon in its first 36px.
	const countButton =
		"h-11 w-fit min-w-11 max-w-full justify-self-start justify-start gap-1 border-4 px-0 ps-[7px] text-[13px] transition-colors active:translate-y-0!";
	const HeartIcon = like.liked ? FilledIconHeart : IconHeart;
	const BookmarkIcon = getBookmarkActionIcon(bookmarked);
	function renderCount(value: number) {
		const format =
			value >= 100000
				? wholeCompactCount
				: value >= compactCountThreshold
					? compactCount
					: undefined;
		const label = value.toLocaleString(i18n.language, format);
		return (
			<span
				className={cn(
					"flex min-w-0 items-center",
					value === 0 && "w-0",
					value > 0 &&
						(label.length > 5 ? "me-1 text-xs tracking-tight" : "me-3"),
				)}
			>
				<AnimatedCount value={value} format={format} />
			</span>
		);
	}
	const commentCount = post?.commentCount ?? 0;
	const likes = t(
		"components.portfolio.post.likes",
		`${like.likeCount.toLocaleString(i18n.language)} ${like.likeCount === 1 ? "like" : "likes"}`,
		{
			count: like.likeCount,
			formattedCount: like.likeCount.toLocaleString(i18n.language),
		},
	);
	function focusComments() {
		const section = commentsRef.current;
		if (!section) return;
		section.scrollIntoView?.({ block: "start" });
		if (signedIn) controller.comments.focus();
		else section.focus({ preventScroll: true });
	}

	return (
		<div className="grid grid-cols-[minmax(0,5.75rem)_minmax(0,5.75rem)_2.75rem_minmax(2.75rem,1fr)] items-center bg-background px-3 py-2 tabular-nums max-[380px]:px-1.5">
			<PostActionButton
				aria-pressed={like.liked}
				aria-disabled={like.isPending}
				size="xl"
				label={
					like.liked
						? t("components.portfolio.post.unlike", "Unlike")
						: t("components.portfolio.post.like", "Like")
				}
				detail={like.likeCount >= compactCountThreshold ? likes : undefined}
				className={cn(
					countButton,
					"hover:bg-rose-500/10 hover:text-rose-500",
					like.liked && "text-rose-500 focus-visible:text-rose-500",
				)}
				onClick={() => (signedIn ? like.toggle() : needsLogin())}
			>
				<HeartIcon aria-hidden="true" className="size-5.5" />
				{renderCount(like.likeCount)}
				<span className="sr-only" aria-live="polite">
					{like.likeCount ? likes : null}
				</span>
			</PostActionButton>
			<PostActionButton
				size="xl"
				onClick={focusComments}
				label={t("components.portfolio.post.comment", "Comment")}
				detail={
					commentCount >= compactCountThreshold
						? commentCount.toLocaleString(i18n.language)
						: undefined
				}
				className={countButton}
			>
				<IconBubble2 aria-hidden="true" className="size-5.5" />
				{renderCount(commentCount)}
			</PostActionButton>
			{postPath && (
				<PostActionButton
					size="icon-xl"
					label={t("components.portfolio.post.share", "Share")}
					className="size-11 transition-colors active:translate-y-0!"
					disabled={
						typeof navigator === "undefined" ||
						(!navigator.share && !navigator.clipboard?.writeText)
					}
					onClick={() => void sharePost(true)}
				>
					<IconSend aria-hidden="true" className="size-5.5" />
				</PostActionButton>
			)}
			<PostActionButton
				aria-pressed={bookmarked}
				disabled={bookmark.isPending}
				size="icon-xl"
				label={
					bookmarked
						? t("components.portfolio.post.remove_bookmark", "Remove bookmark")
						: t("components.portfolio.post.bookmark", "Bookmark")
				}
				className="col-start-4 size-11 justify-self-end transition-colors active:translate-y-0!"
				onClick={() =>
					signedIn ? bookmark.setBookmarked(!bookmarked) : needsLogin()
				}
			>
				<BookmarkIcon aria-hidden="true" className="size-5.5" />
			</PostActionButton>
		</div>
	);
}

function EditPostDialog({ controller }: { controller: Controller }) {
	const { post, canManagePost, editDialogOpen, setEditDialogOpen } = controller;
	if (!post || !canManagePost || !editDialogOpen) return null;
	return (
		<PostManagementDialog
			key={post.id}
			post={post}
			action="edit"
			folders={[]}
			onClose={() => setEditDialogOpen(false)}
		/>
	);
}

function DeletePostDialog({ controller }: { controller: Controller }) {
	const {
		t,
		deleteDialogOpen,
		setDeleteDialogOpen,
		deletePostMutation,
		handleDelete,
		finishDeleteExit,
		post,
	} = controller;

	return (
		<AlertDialog
			open={deleteDialogOpen}
			onOpenChange={(open) => {
				if (!deletePostMutation.isPending) setDeleteDialogOpen(open);
			}}
		>
			<PostConfirmationContent
				title={t("components.portfolio.post.delete.title", "Delete post?")}
				description={t(
					"components.portfolio.post.delete.description",
					"Are you sure you want to delete this post? This action cannot be undone.",
				)}
				postTitle={post?.title}
				icon={<IconTrashCan className="size-5" />}
				disabled={deletePostMutation.isPending || !deleteDialogOpen}
				confirmText={
					deletePostMutation.isPending
						? t("components.portfolio.post.delete.deleting", "Deleting...")
						: t("components.portfolio.post.delete.confirm", "Delete")
				}
				onConfirm={() => {
					void handleDelete();
				}}
				onCloseAutoFocus={finishDeleteExit}
			/>
		</AlertDialog>
	);
}

export function PortfolioPostModal(props: PortfolioPostModalProps) {
	return <PortfolioPostModalContent key={props.postId} {...props} />;
}

function PortfolioPostModalContent({
	bookmark,
	postId,
	username,
	open,
	onOpenChange,
}: PortfolioPostModalProps) {
	const controller = usePortfolioPostController({
		bookmark,
		postId,
		username,
		onDeleted: () => onOpenChange(false),
	});

	const { t, isPending, isError, post, displayTitle } = controller;

	if (isPending) {
		return (
			<>
				<PostViewerLayout
					key={postId}
					open={open}
					onOpenChange={onOpenChange}
					title={t("components.portfolio.post.loading", "Loading post...")}
					mediaContent={
						<div className="flex size-full min-h-0 items-center justify-center text-foreground">
							<Spinner />
						</div>
					}
					detailsHeaderContent={
						<div className="flex items-center gap-3">
							<div className="size-10 animate-pulse rounded-full bg-muted" />
							<div className="space-y-2">
								<div className="h-3 w-28 animate-pulse rounded bg-muted" />
								<div className="h-2.5 w-20 animate-pulse rounded bg-muted" />
							</div>
						</div>
					}
					detailsContent={
						<div className="flex h-full min-h-75 items-center justify-center">
							<Spinner />
						</div>
					}
				/>
			</>
		);
	}

	if (isError || !post) {
		return (
			<>
				<PostViewerLayout
					key={postId}
					open={open}
					onOpenChange={onOpenChange}
					title={t("components.portfolio.post.error", "Error")}
					mediaContent={
						<div className="flex size-full min-h-0 items-center justify-center px-6 text-center text-sm text-muted-foreground">
							{t(
								"components.portfolio.post.not_found",
								"Post not found or could not be loaded.",
							)}
						</div>
					}
					detailsContent={<div />}
				/>
			</>
		);
	}

	return (
		<>
			<PostViewerLayout
				key={postId}
				open={open}
				onOpenChange={onOpenChange}
				title={displayTitle}
				detailsHeaderContent={
					<PostHeader controller={controller} linkToCreator={!!bookmark} />
				}
				moreMenuContent={
					bookmark ? undefined : <PostMoreMenuItems controller={controller} />
				}
				mediaContent={<PostMedia controller={controller} preview />}
				detailsContent={<PostDetails controller={controller} />}
				detailsFooterContent={<PostFooter controller={controller} />}
			/>

			<DeletePostDialog controller={controller} />
			<EditPostDialog controller={controller} />
			{controller.canManagePost && controller.warningsDialogOpen && (
				<PostWarningsDialog
					post={post}
					onOpenChange={controller.setWarningsDialogOpen}
				/>
			)}
		</>
	);
}

function usePostGallery(post: PortfolioPostResponse | undefined) {
	const [selectedIndex, setActiveMediaIndex] = useState(0);
	const images = useMemo(
		() =>
			[...(post?.images ?? [])]
				.filter((image) =>
					Boolean(
						postPreview(image) ||
							(image.mediaType === "VIDEO" && image.fullSize?.path),
					),
				)
				.sort((a, b) => (a.position ?? 0) - (b.position ?? 0)),
		[post?.images],
	);

	const activeMediaIndex = selectedIndex < images.length ? selectedIndex : 0;

	const currentMedia = images[activeMediaIndex] ?? images[0];

	const currentMediaPath =
		currentMedia?.mediaType === "VIDEO"
			? currentMedia.fullSize?.path
			: currentMedia?.fullSize?.path || postPreview(currentMedia, 2048);
	const goToPreviousMedia = () => {
		if (images.length <= 1) return;

		setActiveMediaIndex((activeMediaIndex + images.length - 1) % images.length);
	};

	const goToNextMedia = () => {
		if (images.length <= 1) return;

		setActiveMediaIndex((activeMediaIndex + 1) % images.length);
	};

	return {
		images,
		currentMedia,
		currentMediaPath,
		activeMediaIndex,
		setActiveMediaIndex,
		goToPreviousMedia,
		goToNextMedia,
	};
}

function usePostSharing(
	post: PortfolioPostResponse | undefined,
	username?: string,
) {
	const { t, i18n } = useTranslation();
	const displayTitle =
		post?.title || t("components.portfolio.post.untitled", "Untitled");

	const postPath =
		username && post?.id && post.visibility !== "PRIVATE"
			? localizePath(
					`/user/${encodeURIComponent(username)}/portfolio/${encodeURIComponent(post.id)}`,
					i18n.language,
				)
			: undefined;
	async function sharePost(share = false) {
		if (!postPath) return;
		const url = new URL(postPath, window.location.origin).href;
		try {
			if (share && navigator.share) {
				await navigator.share({ title: displayTitle, url });
				return;
			}
			await navigator.clipboard.writeText(url);
			toast.success(t("components.portfolio.post.manage.copy_link_success"));
		} catch (error) {
			if (error instanceof Error && error.name === "AbortError") return;
			toast.error(t("community.failed"));
		}
	}

	const createdAt =
		post?.createdAt && !Number.isNaN(Date.parse(post.createdAt))
			? dateFormatter(i18n.language, {
					day: "numeric",
					month: "long",
					year: "numeric",
				}).format(new Date(post.createdAt))
			: null;
	return { displayTitle, postPath, createdAt, sharePost };
}

function CurrentMedia({ controller }: { controller: Controller }) {
	const { t, currentMedia, currentMediaPath, displayTitle, activeMediaIndex } =
		controller;
	const source = useImageSource(
		currentMediaPath,
		currentMedia?.mediaType === "IMAGE" && currentMedia.fullSize?.id
			? postPreview(currentMedia, 2048)
			: undefined,
	);
	if (!currentMedia || !currentMediaPath)
		return (
			<div className="flex size-full min-h-75 items-center justify-center px-6 text-center text-white/70">
				<EmptyPage
					title={t("components.portfolio.post.no_media", "No media available")}
				/>
			</div>
		);
	return currentMedia.mediaType === "VIDEO" ? (
		<video
			muted
			key={currentMedia.id}
			src={currentMediaPath}
			controls
			playsInline
			className="size-full object-contain"
		/>
	) : (
		<ImageZoom
			key={currentMedia.id}
			src={source.src}
			originalId={
				controller.signedIn && !currentMedia.fullSize?.path
					? currentMedia.fullSize?.id
					: undefined
			}
			alt={`${displayTitle} — ${activeMediaIndex + 1}`}
			className="size-full"
		>
			<img
				{...source}
				alt={`${displayTitle} — ${activeMediaIndex + 1}`}
				decoding="async"
				className="size-full object-contain"
			/>
		</ImageZoom>
	);
}

export function PortfolioPostPage(props: PortfolioPostPageProps) {
	return <PortfolioPostPageContent key={props.postId} {...props} />;
}

function PortfolioPostPageContent({
	postId,
	username,
	onBack,
	onDeleted,
}: PortfolioPostPageProps) {
	const controller = usePortfolioPostController({
		postId,
		username,
		onDeleted,
	});

	const { t, isPending, isError, post, displayTitle } = controller;

	if (isPending) {
		return (
			<div className="flex min-h-[60dvh] w-full items-center justify-center">
				<Spinner />
			</div>
		);
	}

	if (isError || !post) {
		return (
			<div className="flex min-h-[60dvh] w-full items-center justify-center p-6">
				<EmptyPage
					title={t(
						"components.portfolio.post.not_found",
						"Post not found or could not be loaded.",
					)}
				/>
			</div>
		);
	}

	return (
		<>
			<main className="mx-auto w-full max-w-[1440px] md:px-4 lg:px-6">
				<div className="grid min-h-[calc(100dvh-5rem)] w-full overflow-clip bg-background md:my-4 md:rounded-2xl md:border lg:grid-cols-[minmax(0,1fr)_420px]">
					<section className="relative min-h-[55dvh] bg-black lg:min-h-[calc(100dvh-7rem)]">
						{onBack && (
							<Button
								type="button"
								variant="secondary"
								size="icon-xl"
								aria-label={t("ui.back", "Back")}
								className={cn(
									"absolute left-4 z-30",
									controller.images.length > 1 ? "top-9" : "top-4",
								)}
								onClick={onBack}
							>
								<IconArrowLeft aria-hidden="true" />
							</Button>
						)}

						<PostMedia controller={controller} />
					</section>

					<aside className="flex min-h-0 max-h-[calc(100dvh-5rem)] min-w-0 flex-col border-t bg-background lg:max-h-[calc(100dvh-7rem)] lg:border-l lg:border-t-0">
						<header className="flex items-center gap-3 border-b p-4">
							<PostHeader controller={controller} />

							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										className="ml-auto rounded-full"
										aria-label={t("ui.more", "More")}
									>
										<IconDotGrid1x3Horizontal aria-hidden="true" />
									</Button>
								</DropdownMenuTrigger>

								<DropdownMenuContent align="end">
									<PostMoreMenuItems controller={controller} />
								</DropdownMenuContent>
							</DropdownMenu>
						</header>

						<ScrollShadow size={24} className="min-h-0 flex-1">
							<PostDetails controller={controller} />
						</ScrollShadow>
						<footer className="sticky bottom-0 z-10 shrink-0 border-t bg-background lg:static">
							<PostFooter controller={controller} />
						</footer>
					</aside>
				</div>

				<h1 className="sr-only">{displayTitle}</h1>
			</main>

			<DeletePostDialog controller={controller} />
			<EditPostDialog controller={controller} />
			{controller.canManagePost && controller.warningsDialogOpen && (
				<PostWarningsDialog
					post={post}
					onOpenChange={controller.setWarningsDialogOpen}
				/>
			)}
		</>
	);
}
