import { Typography } from "@heroui/react";
import { useQueryClient } from "@tanstack/react-query";
import { IconArrowLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowLeft";
import { IconBookmark as FilledIconBookmark } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBookmark";
import { IconHeart as FilledIconHeart } from "@central-icons-react/round-filled-radius-3-stroke-2/IconHeart";
import { IconBookmark } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBookmark";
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
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { EmptyPage } from "@/components/layout/empty-page";
import { AlertDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ImageZoom } from "@/components/ui/image-zoom";
import { Spinner } from "@/components/ui/spinner";
import {
	useArtistPortfolioPost,
	useDeletePortfolioPost,
} from "@/hooks/portfolio/use-portfolio";
import { useUserByUsername } from "@/hooks/user/use-user";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth";
import { ContentWarningOverlay } from "../../content-warning-overlay";
import { PostConfirmationContent } from "./post-confirmation-content";
import { PostManagementDialog } from "./post-management-dialog";
import { BadgeNameMarks } from "../../profile/badge-showcase";
import { useProfileBadges } from "@/hooks/user/use-profile-badges";
import { UserIdentityContent } from "../../profile/user";
import { PostViewerLayout } from "./post-viewer-layout";
import { PostWarningsDialog } from "./post-warnings-dialog";

interface PortfolioPostModalProps {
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

function usePortfolioPostController({
	postId,
	username,
	onDeleted,
}: {
	postId: string;
	username?: string;
	onDeleted?: () => void;
}) {
	const { t, i18n } = useTranslation();
	const { user: currentUser, isPending: isAuthPending } = useAuth();
	const queryClient = useQueryClient();
	const requestedUsername = username || currentUser?.username || "";

	const {
		data: post,
		isPending: isPostPending,
		isError: isPostError,
	} = useArtistPortfolioPost(requestedUsername, postId, {
		viewer: currentUser,
		enabled: !isAuthPending,
	});
	const { user: profileUser, isPending: isUserPending } = useUserByUsername(
		post ? requestedUsername : "",
	);

	const isError = !isAuthPending && (isPostError || !requestedUsername);
	const isPending =
		!isError &&
		(isAuthPending || isPostPending || Boolean(post && isUserPending));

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
	const [activeMediaIndex, setActiveMediaIndex] = useState(0);
	const [liked, setLiked] = useState(false);
	const [bookmarked, setBookmarked] = useState(false);

	useEffect(() => {
		setActiveMediaIndex(0);
		setWarningsDialogOpen(false);
		setEditDialogOpen(false);
	}, [postId]);

	useEffect(() => {
		setLiked(Boolean(post?.likedByCurrentUser));
		setBookmarked(Boolean(post?.bookmarkedByCurrentUser));
	}, [post?.likedByCurrentUser, post?.bookmarkedByCurrentUser]);

	const images = useMemo(
		() =>
			[...(post?.images ?? [])]
				.filter(
					(image) =>
						Boolean(image.fullSize?.path) || Boolean(image.thumbnail?.path),
				)
				.sort((a, b) => (a.position ?? 0) - (b.position ?? 0)),
		[post?.images, t],
	);

	useEffect(() => {
		if (images.length > 0 && activeMediaIndex >= images.length) {
			setActiveMediaIndex(0);
		}
	}, [activeMediaIndex, images.length]);

	const currentMedia = images[activeMediaIndex] ?? images[0];

	const currentMediaPath =
		currentMedia?.fullSize?.path || currentMedia?.thumbnail?.path;

	const displayTitle =
		post?.title || t("components.portfolio.post.untitled", "Untitled");

	const originallyLiked = Boolean(post?.likedByCurrentUser);

	const displayedLikeCount = Math.max(
		0,
		(post?.likeCount ?? 0) + (liked === originallyLiked ? 0 : liked ? 1 : -1),
	);

	const createdAt =
		post?.createdAt && !Number.isNaN(Date.parse(post.createdAt))
			? new Intl.DateTimeFormat(i18n.language, {
					day: "numeric",
					month: "long",
					year: "numeric",
				}).format(new Date(post.createdAt))
			: null;

	const canManagePost = Boolean(
		post &&
			!isError &&
			currentUser?.userId &&
			profileUser?.userId &&
			currentUser.userId === profileUser.userId,
	);

	const goToPreviousMedia = () => {
		if (images.length <= 1) return;

		setActiveMediaIndex((currentIndex) =>
			currentIndex === 0 ? images.length - 1 : currentIndex - 1,
		);
	};

	const goToNextMedia = () => {
		if (images.length <= 1) return;

		setActiveMediaIndex((currentIndex) =>
			currentIndex === images.length - 1 ? 0 : currentIndex + 1,
		);
	};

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
		activeMediaIndex,
		setActiveMediaIndex,
		liked,
		setLiked,
		bookmarked,
		setBookmarked,
		images,
		currentMedia,
		currentMediaPath,
		displayTitle,
		displayedLikeCount,
		createdAt,
		canManagePost,
		goToPreviousMedia,
		goToNextMedia,
		handleDelete,
		finishDeleteExit: () => deleteRequest.current?.onExited?.(),
	};
}

type Controller = ReturnType<typeof usePortfolioPostController>;

function PostHeader({ controller }: { controller: Controller }) {
	const { profileUser } = controller;
	const { selected } = useProfileBadges(profileUser);

	return (
		<div className="flex min-w-0 items-center gap-3">
			{profileUser && (
				<UserIdentityContent
					avatarSize="default"
					user={profileUser}
					nameAdornment={<BadgeNameMarks ids={selected} compact />}
				/>
			)}
		</div>
	);
}

function PostMoreMenuItems({ controller }: { controller: Controller }) {
	const {
		t,
		canManagePost,
		setDeleteDialogOpen,
		setEditDialogOpen,
		setWarningsDialogOpen,
		post,
		profileUser,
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
			<DropdownMenuItem
				onSelect={() => {
					navigator.clipboard.writeText(
						`${window.location.origin}/user/${encodeURIComponent(profileUser?.username ?? "")}/portfolio/${post?.id}`,
					);
					toast.success(
						t(
							"components.portfolio.post.manage.copy_link_success",
							"Link copied to clipboard",
						),
					);
					// 		"Report feature coming soon!",
					// 	),
					// );
				}}
			>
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
		currentMedia,
		currentMediaPath,
		displayTitle,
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
				{currentMedia && currentMediaPath ? (
					currentMedia.mediaType === "VIDEO" ? (
						<video
							key={currentMedia.id}
							src={currentMediaPath}
							controls
							playsInline
							className="size-full object-contain"
						/>
					) : (
						<ImageZoom
							key={currentMedia.id}
							src={currentMediaPath}
							alt={`${displayTitle} — ${activeMediaIndex + 1}`}
							className="size-full"
						>
							<img
								src={currentMediaPath}
								alt={`${displayTitle} — ${activeMediaIndex + 1}`}
								decoding="async"
								className="size-full object-contain"
							/>
						</ImageZoom>
					)
				) : (
					<div className="flex size-full min-h-75 items-center justify-center px-6 text-center text-white/70">
						<EmptyPage
							title={t(
								"components.portfolio.post.no_media",
								"No media available",
							)}
						/>
					</div>
				)}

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
									key={image.id || index}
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
		</article>
	);
}

function PostActions({ controller }: { controller: Controller }) {
	const {
		t,
		i18n,
		liked,
		setLiked,
		bookmarked,
		setBookmarked,
		displayedLikeCount,
	} = controller;
	const HeartIcon = liked ? FilledIconHeart : IconHeart;
	const BookmarkIcon = bookmarked ? FilledIconBookmark : IconBookmark;

	return (
		<div className="bg-background">
			<div className="flex items-center px-2 pt-2">
				<div className="flex items-center">
					<Button
						disabled
						type="button"
						variant="ghost"
						size="icon"
						aria-label={
							liked
								? t("components.portfolio.post.unlike", "Unlike")
								: t("components.portfolio.post.like", "Like")
						}
						className={cn(
							"rounded-full",
							liked && "text-red-500 hover:text-red-500",
						)}
						onClick={() => setLiked((current) => !current)}
					>
						<HeartIcon aria-hidden="true" />
					</Button>

					<Button
						disabled
						type="button"
						variant="ghost"
						size="icon"
						aria-label={t("components.portfolio.post.comment", "Comment")}
						className="rounded-full"
					>
						<IconBubble2 aria-hidden="true" />
					</Button>

					<Button
						disabled
						type="button"
						variant="ghost"
						size="icon"
						aria-label={t("components.portfolio.post.share", "Share")}
						className="rounded-full"
					>
						<IconSend aria-hidden="true" />
					</Button>
				</div>

				<Button
					disabled
					type="button"
					variant="ghost"
					size="icon"
					aria-label={
						bookmarked
							? t(
									"components.portfolio.post.remove_bookmark",
									"Remove bookmark",
								)
							: t("components.portfolio.post.bookmark", "Bookmark")
					}
					className="ml-auto rounded-full"
					onClick={() => setBookmarked((current) => !current)}
				>
					<BookmarkIcon aria-hidden="true" />
				</Button>
			</div>

			<div className="px-4 pb-3">
				<Typography.Paragraph size="base">
					{t(
						"components.portfolio.post.likes",
						`${displayedLikeCount.toLocaleString(i18n.language)} ${displayedLikeCount === 1 ? "like" : "likes"}`,
						{
							count: displayedLikeCount,
							formattedCount: displayedLikeCount.toLocaleString(i18n.language),
						},
					)}
				</Typography.Paragraph>
			</div>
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

export function PortfolioPostModal({
	postId,
	username,
	open,
	onOpenChange,
}: PortfolioPostModalProps) {
	const controller = usePortfolioPostController({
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
				detailsHeaderContent={<PostHeader controller={controller} />}
				moreMenuContent={<PostMoreMenuItems controller={controller} />}
				mediaContent={<PostMedia controller={controller} preview />}
				detailsContent={<PostDetails controller={controller} />}
				detailsFooterContent={<PostActions controller={controller} />}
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

export function PortfolioPostPage({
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
				<div className="grid min-h-[calc(100dvh-5rem)] w-full overflow-hidden bg-background md:my-4 md:rounded-2xl md:border lg:grid-cols-[minmax(0,1fr)_420px]">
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

					<aside className="flex min-h-0 flex-col border-t bg-background lg:max-h-[calc(100dvh-7rem)] lg:border-l lg:border-t-0">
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

						<div className="min-h-0 flex-1 overflow-y-auto">
							<PostDetails controller={controller} />
						</div>

						<div className="border-t">
							<PostActions controller={controller} />
						</div>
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
