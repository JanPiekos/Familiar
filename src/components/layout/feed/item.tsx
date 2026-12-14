import { IconBubble2 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBubble2";
import { IconCirclePlaceholderOff } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCirclePlaceholderOff";
import { IconDotGrid1x3Horizontal } from "@central-icons-react/round-filled-radius-3-stroke-2/IconDotGrid1x3Horizontal";
import { IconFlag1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFlag1";
import { IconFolderDelete } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFolderDelete";
import { IconHeart } from "@central-icons-react/round-filled-radius-3-stroke-2/IconHeart";
import { IconImages } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImages";
import { IconMoveFolderInside } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMoveFolderInside";
import { IconPencil } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPencil";
import { IconTrashCan } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTrashCan";
import { type CSSProperties, memo, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import type { PortfolioPostResponse } from "@/api/portfolio/posts/post-types";
import type { PostManagementAction } from "@/components/layout/modal/portfolio-post/post-management-dialog";
import { ContentWarningOverlay } from "@/components/layout/content-warning-overlay";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Tile } from "@/lib/bento";
import { cn } from "@/lib/utils";

interface PortfolioFeedItemProps {
	p: Tile;
	post: PortfolioPostResponse;
	handlePostClick: (postId: string) => void;
	style: CSSProperties;
	isOwner: boolean;
	onRemoveFromCatalog?: (postId: string) => void;
	onManagePost?: (
		post: PortfolioPostResponse,
		action: PostManagementAction,
	) => void;
}

interface NormalizedMedia {
	id: string;
	path: string;
	alt: string;
}

type PortfolioPostWithComments = PortfolioPostResponse & {
	commentCount?: number;
	commentsCount?: number;
};

const postCornerControl = "absolute top-2 z-40 size-10 lg:size-9 @md/tile:top-4 @md/tile:size-11";
const postCornerIcon = "size-4.5 lg:size-4 @md/tile:size-4.5";

export const PortfolioFeedItem = memo(function PortfolioFeedItem({
	p,
	post,
	handlePostClick,
	style,
	isOwner,
	onRemoveFromCatalog,
	onManagePost,
}: PortfolioFeedItemProps) {
	const { t, i18n } = useTranslation();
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
					const path = image.fullSize?.path ?? image.thumbnail?.path ?? "";

					return {
						id: image.id ?? `${p.id}-${index}`,
						path,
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
	const postWithComments = post as PortfolioPostWithComments;
	const likeCount = post.likeCount ?? 0;
	const commentCount =
		postWithComments.commentCount ?? postWithComments.commentsCount ?? 0;

	const formatCount = (count: number) => count.toLocaleString(i18n.language);

	return (
		<article
			className="portfolio-feed-item @container/tile group relative isolate cursor-pointer overflow-hidden rounded-none"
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
						<img
							src={firstMedia.path}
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
					) : (
						<div className="flex size-full flex-col items-center justify-center gap-2 bg-muted/30 p-4 text-center">
							<div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
								<IconCirclePlaceholderOff aria-hidden="true" className="size-5 @md/tile:size-6" />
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
						"pointer-events-none start-2 @md/tile:start-4 grid place-items-center rounded-full bg-black/50 text-white backdrop-blur-sm",
					)}
				>
					<IconImages aria-hidden="true" className={postCornerIcon} />
				</span>
			) : null}

			{hasMedia && !hasContentWarnings ? (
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
						<IconHeart className="size-5 @md/tile:size-6" />
						<span>{formatCount(likeCount)}</span>
					</div>
					<div className="flex items-center gap-1.5 text-sm font-semibold @md/tile:text-base">
						<IconBubble2 className="size-5 @md/tile:size-6" />
						<span>{formatCount(commentCount)}</span>
					</div>
				</div>
			) : null}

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

			<div
				className={cn(
					postCornerControl,
					"portfolio-post-options end-2 @md/tile:end-4 flex transition-opacity duration-150",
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
							className="size-full"
							aria-label={t(
								"components.profile.portfolio.manage.options",
								"Post options",
							)}
							onClick={(event) => event.stopPropagation()}
						>
							<IconDotGrid1x3Horizontal mode="raw" aria-hidden="true" className={postCornerIcon} />
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent
						align="end"
						onClick={(event) => event.stopPropagation()}
					>
						{isOwner ? (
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
						)}
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
		</article>
	);
});

PortfolioFeedItem.displayName = "PortfolioFeedItem";
