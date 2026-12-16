import { IconBubble2 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBubble2";
import { IconDotGrid1x3Horizontal } from "@central-icons-react/round-filled-radius-3-stroke-2/IconDotGrid1x3Horizontal";
import { IconHeart } from "@central-icons-react/round-filled-radius-3-stroke-2/IconHeart";
import { IconCirclePlaceholderOff } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCirclePlaceholderOff";
import { IconFlag1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFlag1";
import { IconFolderDelete } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFolderDelete";
import { IconImages } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImages";
import { IconMoveFolderInside } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMoveFolderInside";
import { IconPencil } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPencil";
import { IconTrashCan } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTrashCan";
import {
	type CSSProperties,
	memo,
	type ReactNode,
	useMemo,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { mediaPreview, postPreview } from "@/api/media/preview";
import type { PortfolioPostResponse } from "@/api/portfolio/posts/post-types";
import { getBookmarkActionIcon } from "@/components/icons/bookmark-action-icon";
import { ContentWarningOverlay } from "@/components/layout/content-warning-overlay";
import type { PostManagementAction } from "@/components/layout/modal/portfolio-post/post-management-dialog";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePostBookmark } from "@/hooks/portfolio/use-post-engagement";
import { useImageSource } from "@/hooks/use-image-source";
import type { Tile } from "@/lib/bento";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth";

export function PostBookmarkMenuItem({
	postId,
	bookmarked,
}: {
	postId: string;
	bookmarked: boolean;
}) {
	const { t } = useTranslation();
	const { user, isPending } = useAuth();
	const bookmark = usePostBookmark(user?.userId ?? "", postId);
	if (isPending || !user?.userId) return null;
	const Icon = getBookmarkActionIcon(bookmarked);
	return (
		<DropdownMenuItem
			disabled={bookmark.isPending}
			onSelect={(event) => {
				event.stopPropagation();
				bookmark.setBookmarked(!bookmarked);
			}}
		>
			<Icon aria-hidden="true" />
			{bookmarked
				? t("components.portfolio.post.remove_bookmark")
				: t("components.portfolio.post.bookmark")}
		</DropdownMenuItem>
	);
}

interface PortfolioFeedItemProps {
	p: Tile;
	post: PortfolioPostResponse;
	handlePostClick: (postId: string) => void;
	style: CSSProperties;
	isOwner: boolean;
	menuItems?: ReactNode;
	credit?: ReactNode;
	onRemoveFromCatalog?: (postId: string) => void;
	onManagePost?: (
		post: PortfolioPostResponse,
		action: PostManagementAction,
	) => void;
}

interface NormalizedMedia {
	id: string;
	path: string;
	fallback?: string;
	srcSet?: string;
	alt: string;
}

type PortfolioPostWithComments = PortfolioPostResponse & {
	commentCount?: number;
	commentsCount?: number;
};

const postCornerControl = "absolute top-(--tile-inset) z-40 size-11";
const postCornerIcon = "size-5";

export const PortfolioFeedItem = memo(function PortfolioFeedItem({
	p,
	post,
	handlePostClick,
	style,
	credit,
	...menuProps
}: PortfolioFeedItemProps) {
	const { t } = useTranslation();
	const [isMenuOpen, setIsMenuOpen] = useState(false);

	const medias = useMemo<NormalizedMedia[]>(
		() =>
			[...(post.images ?? [])]
				.sort(
					(a, b) =>
						(a.position ?? Number.MAX_SAFE_INTEGER) -
						(b.position ?? Number.MAX_SAFE_INTEGER),
				)
				.map((image, index) => {
					const full =
						image.mediaType === "VIDEO" ? undefined : image.fullSize?.path;
					const path = full || postPreview(image, 1024) || "";
					const id = image.fullSize?.id;
					const srcSet =
						id && !full && image.mediaType !== "VIDEO"
							? ([512, 1024, 2048] as const)
									.map((size) => `${mediaPreview(id, size)} ${size}w`)
									.join(", ")
							: undefined;

					return {
						id: image.id ?? `${p.id}-${index}`,
						path,
						fallback: full && id ? mediaPreview(id, 1024) : undefined,
						srcSet,
						alt:
							post.title ??
							t("components.portfolio.post.image_alt", "Portfolio image"),
					};
				})
				.filter((image) => image.path.length > 0),
		[p.id, post.images, post.title, t],
	);

	const firstMedia = medias[0];
	const hasMedia = Boolean(firstMedia);
	const hasMultipleImages = medias.length > 1;
	const hasContentWarnings = (post.contentWarnings?.length ?? 0) > 0;

	return (
		<article
			className="portfolio-feed-item @container/tile group relative isolate cursor-pointer overflow-hidden rounded-none [--tile-inset:--spacing(2)] sm:[--tile-inset:--spacing(3)]"
			style={{
				...style,
				minWidth: 0,
				minHeight: 0,
				opacity: 1,
			}}
		>
			<div className="absolute inset-0">
				<ContentWarningOverlay
					key={p.id}
					warnings={post.contentWarnings}
					variant="compact"
					hasMedia={hasMedia}
					showHideButton={false}
					onOverlayClick={() => handlePostClick(p.id)}
					className="size-full"
				>
					{firstMedia ? (
						<FeedImage {...{ firstMedia, hasContentWarnings, isMenuOpen }} />
					) : (
						<div className="flex size-full flex-col items-center justify-center gap-2 bg-muted/30 p-4 text-center">
							<div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
								<IconCirclePlaceholderOff
									aria-hidden="true"
									className="size-5 @md/tile:size-6"
								/>
							</div>
							<p className="line-clamp-2 max-w-36 text-xs font-medium leading-snug text-muted-foreground">
								{post.title ||
									t("components.portfolio.post.no_media", "No media available")}
							</p>
						</div>
					)}
				</ContentWarningOverlay>
			</div>

			{hasMultipleImages && !hasContentWarnings ? (
				<span
					className={cn(
						postCornerControl,
						"pointer-events-none start-(--tile-inset) grid place-items-center rounded-full bg-black/50 text-white backdrop-blur-sm",
					)}
				>
					<IconImages aria-hidden="true" className={postCornerIcon} />
				</span>
			) : null}

			{hasMedia && !hasContentWarnings ? (
				<EngagementCounts post={post} isMenuOpen={isMenuOpen} />
			) : null}

			{credit && (
				<div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 bg-linear-to-t from-black/75 via-black/55 via-40% to-transparent px-(--tile-inset) pt-6 pb-(--tile-inset) text-xs font-semibold text-white @md/tile:text-sm">
					{credit}
				</div>
			)}

			{!hasContentWarnings ? (
				<button
					type="button"
					className={cn(
						"absolute inset-0 z-10 cursor-pointer",
						"focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
					)}
					aria-label={
						post.title
							? t("ui.view_post_value0", {
									defaultValue: "View post: {{value0}}",
									value0: post.title,
								})
							: t("components.portfolio.post.view", "View portfolio post")
					}
					onClick={() => handlePostClick(p.id)}
				/>
			) : null}

			<PostOptions
				{...menuProps}
				post={post}
				p={p}
				isMenuOpen={isMenuOpen}
				setIsMenuOpen={setIsMenuOpen}
			/>
		</article>
	);
});

PortfolioFeedItem.displayName = "PortfolioFeedItem";

function EngagementCounts({
	post,
	isMenuOpen,
}: Pick<PortfolioFeedItemProps, "post"> & { isMenuOpen: boolean }) {
	const { i18n } = useTranslation();
	const postWithComments = post as PortfolioPostWithComments;
	const likeCount = post.likeCount ?? 0;
	const commentCount =
		postWithComments.commentCount ?? postWithComments.commentsCount ?? 0;

	const formatCount = (count: number) => count.toLocaleString(i18n.language);
	return (
		<div
			aria-hidden="true"
			className={cn(
				"pointer-events-none absolute -inset-px z-20",
				"flex items-center justify-center gap-5 @md/tile:gap-7",
				"bg-black/35 text-white backdrop-blur-lg",
				"transition-opacity duration-200",
				isMenuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100",
			)}
		>
			<div className="flex items-center gap-1.5 text-sm font-semibold @md/tile:text-base">
				<IconHeart
					className={cn(
						"size-5 @md/tile:size-6",
						post.likedByCurrentUser && "text-rose-500",
					)}
				/>
				<span>{formatCount(likeCount)}</span>
			</div>
			<div className="flex items-center gap-1.5 text-sm font-semibold @md/tile:text-base">
				<IconBubble2 className="size-5 @md/tile:size-6" />
				<span>{formatCount(commentCount)}</span>
			</div>
		</div>
	);
}

function PostOptions({
	post,
	p,
	menuItems,
	isMenuOpen,
	setIsMenuOpen,
	isOwner,
	onRemoveFromCatalog,
	onManagePost,
}: Pick<
	PortfolioFeedItemProps,
	| "post"
	| "p"
	| "menuItems"
	| "isOwner"
	| "onRemoveFromCatalog"
	| "onManagePost"
> & { isMenuOpen: boolean; setIsMenuOpen: (open: boolean) => void }) {
	const { t } = useTranslation();
	return (
		<div
			className={cn(
				postCornerControl,
				"portfolio-post-options end-(--tile-inset) flex transition-opacity duration-150",
			)}
			data-open={isMenuOpen}
		>
			<DropdownMenu
				modal={false}
				open={isMenuOpen}
				onOpenChange={setIsMenuOpen}
			>
				<DropdownMenuTrigger asChild>
					<Button
						type="button"
						variant="on-media"
						size="icon-xl"
						className="size-full border-0 active:translate-y-0!"
						aria-label={t(
							"components.profile.portfolio.manage.options",
							"Post options",
						)}
						onClick={(event) => event.stopPropagation()}
					>
						<IconDotGrid1x3Horizontal
							aria-hidden="true"
							mode="raw"
							className={postCornerIcon}
						/>
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent
					align="end"
					onClick={(event) => event.stopPropagation()}
				>
					{menuItems == null && (
						<PostBookmarkMenuItem
							postId={p.id}
							bookmarked={!!post.bookmarkedByCurrentUser}
						/>
					)}
					{menuItems ??
						(isOwner ? (
							<>
								<DropdownMenuItem
									disabled={!onManagePost}
									onSelect={(event) => {
										event.stopPropagation();
										onManagePost?.(post, "edit");
									}}
								>
									<IconPencil />
									{t("components.portfolio.post.manage.edit")}
								</DropdownMenuItem>
								<DropdownMenuItem
									disabled={!onManagePost}
									onSelect={(event) => {
										event.stopPropagation();
										onManagePost?.(post, "move");
									}}
								>
									<IconMoveFolderInside />
									{t("components.portfolio.post.manage.move")}
								</DropdownMenuItem>
								{onRemoveFromCatalog && (
									<DropdownMenuItem
										variant="destructive"
										onSelect={(event) => {
											event.stopPropagation();
											onRemoveFromCatalog(p.id);
										}}
									>
										<IconFolderDelete />
										{t("components.profile.portfolio.manage.remove")}
									</DropdownMenuItem>
								)}
								<DropdownMenuSeparator />
								<DropdownMenuItem
									disabled={!onManagePost}
									variant="destructive"
									onSelect={(event) => {
										event.stopPropagation();
										onManagePost?.(post, "delete");
									}}
								>
									<IconTrashCan />
									{t("components.portfolio.post.manage.delete")}
								</DropdownMenuItem>
							</>
						) : (
							<DropdownMenuItem
								disabled
								title={t("components.portfolio.post.report_coming_soon")}
							>
								<IconFlag1 />
								{t("components.portfolio.post.manage.report")}
							</DropdownMenuItem>
						))}
				</DropdownMenuContent>
			</DropdownMenu>
		</div>
	);
}
function FeedImage({
	firstMedia,
	hasContentWarnings,
	isMenuOpen,
}: {
	firstMedia: NormalizedMedia;
	hasContentWarnings: boolean;
	isMenuOpen: boolean;
}) {
	const source = useImageSource(firstMedia?.path, firstMedia?.fallback);
	return (
		<img
			{...source}
			srcSet={source.src === firstMedia.path ? firstMedia.srcSet : undefined}
			sizes={
				firstMedia.srcSet
					? "auto, (max-width: 640px) 50vw, (max-width: 1024px) 40vw, 600px"
					: undefined
			}
			alt={firstMedia.alt}
			loading="lazy"
			decoding="async"
			draggable={false}
			className={cn(
				"size-full object-cover",
				"transition-[filter] duration-200 ease-out",
				!hasContentWarnings && [
					"group-hover:brightness-[0.45]",
					"group-hover:blur-md",
					isMenuOpen && "brightness-[0.45] blur-md",
				],
			)}
		/>
	);
}
