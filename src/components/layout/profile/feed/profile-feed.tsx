import {
	type ReactNode,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";

import type {
	PortfolioPostImageResponse,
	PortfolioPostResponse,
} from "@/api/portfolio/posts/post-types";
import type { PostManagementAction } from "@/components/layout/modal/portfolio-post/post-management-dialog";
import { IconFolderAddRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFolderAddRight";
import { EmptyPage } from "@/components/layout/empty-page";
import { usePortfolioImageBuckets } from "@/hooks/portfolio/use-portfolio-image-buckets";
import { useBento } from "@/hooks/ui/use-bento";
import { useIsMobile, useIsTablet } from "@/hooks/ui/use-mobile";
import { packAppend, type Tile, toPixels } from "@/lib/bento";
import { cn } from "@/lib/utils";

import { PortfolioFeedItem } from "../../feed/item";
import { PortfolioGridSkeleton } from "./portfolio-skeleton";
import { useCardInput } from "./use-card-input";

import {
	PortfolioPagination,
	type PortfolioPaginationState,
} from "./portfolio-pagination";

interface ProfileFeedProps {
	pagination?: PortfolioPaginationState;
	emptyActions?: ReactNode;
	emptyDescription?: string;
	posts: PortfolioPostResponse[];
	className?: string;
	onPostClick?: (post: PortfolioPostResponse) => void;
	variant?: "feed" | "portfolio";
	isOwner?: boolean;
	onManagePost?: (
		post: PortfolioPostResponse,
		action: PostManagementAction,
	) => void;
	onRemoveFromCatalog?: (postId: string) => void;
}

type PortfolioPostWithId = PortfolioPostResponse & {
	id: string;
};

const GAP = 1;
const MOBILE_COLUMN_COUNT = 2;
const TABLET_COLUMN_COUNT = 3;

function hasPostId(post: PortfolioPostResponse): post is PortfolioPostWithId {
	return typeof post.id === "string" && post.id.length > 0;
}

function getImagePath(image?: PortfolioPostImageResponse): string | undefined {
	return image?.fullSize?.path ?? image?.thumbnail?.path;
}

function getRenderableImages(post: PortfolioPostResponse) {
	return [...(post.images ?? [])]
		.sort(
			(a, b) =>
				(a.position ?? Number.MAX_SAFE_INTEGER) -
				(b.position ?? Number.MAX_SAFE_INTEGER),
		)
		.filter((image) => Boolean(getImagePath(image)));
}

function getFirstRenderableImage(
	post: PortfolioPostResponse,
): PortfolioPostImageResponse | undefined {
	return getRenderableImages(post)[0];
}

function createPostById(posts: PortfolioPostResponse[]) {
	const postById = new Map<string, PortfolioPostResponse>();

	for (const post of posts) {
		if (hasPostId(post)) {
			postById.set(post.id, post);
		}
	}

	return postById;
}

export function ProfileFeed({
	pagination,
	emptyActions,
	emptyDescription,
	posts,
	className,
	onPostClick,
	variant = "feed",
	isOwner = false,
	onManagePost,
	onRemoveFromCatalog,
}: ProfileFeedProps) {
	const { t } = useTranslation();
	const isMobile = useIsMobile();
	const isTablet = useIsTablet();
	const containerRef = useRef<HTMLDivElement>(null);
	useCardInput(containerRef);
	const resizeFrameRef = useRef<number | null>(null);
	const [width, setWidth] = useState(0);
	const [animateGate, setAnimateGate] = useState(false);

	const postById = useMemo(() => createPostById(posts), [posts, t]);
	const { buckets, isMeasuring } = usePortfolioImageBuckets(posts);

	const tiles = useMemo<Tile[]>(() => {
		const nextTiles: Tile[] = [];

		for (const post of posts) {
			if (!hasPostId(post)) {
				continue;
			}

			const image = getFirstRenderableImage(post);
			const path = getImagePath(image);
			const bucket = buckets.get(post.id);

			if (!bucket) {
				continue;
			}

			nextTiles.push({
				id: post.id,
				createdAt: post.createdAt,
				widthUnit: bucket.widthUnit,
				heightUnit: bucket.heightUnit,
				cover: {
					path: path ?? "",
					width: bucket.imageWidth,
					height: bucket.imageHeight,
					alt: post.title ?? "",
				},
			});
		}

		return nextTiles;
	}, [posts, buckets, t]);

	const showSkeleton = isMeasuring && tiles.length === 0;

	const mobileTiles = useMemo<Tile[]>(
		() =>
			tiles.map((tile) =>
				tile.heightUnit > tile.widthUnit
					? {
							...tile,
							widthUnit: 2,
							heightUnit: 3,
						}
					: tile,
			),
		[tiles, t],
	);

	const mobilePlaced = useMemo(
		() => packAppend([], mobileTiles, MOBILE_COLUMN_COUNT, "balanced"),
		[mobileTiles, t],
	);

	const tabletTiles = useMemo<Tile[]>(
		() =>
			tiles.map((tile) =>
				tile.heightUnit > tile.widthUnit
					? {
							...tile,
							widthUnit: 1,
							heightUnit: 2,
						}
					: tile,
			),
		[tiles, t],
	);

	const tabletPlaced = useMemo(
		() => packAppend([], tabletTiles, TABLET_COLUMN_COUNT, "fit"),
		[tabletTiles, t],
	);

	const useTabletCompactLayout = isTablet && !isMobile;
	const compactColumnCount = useTabletCompactLayout
		? TABLET_COLUMN_COUNT
		: MOBILE_COLUMN_COUNT;
	const compactPlaced = useTabletCompactLayout ? tabletPlaced : mobilePlaced;

	const { cols, placed } = useBento(tiles, "balanced");

	useEffect(() => {
		const container = containerRef.current;

		if (!container) {
			return;
		}

		const commitWidth = (nextWidth: number) => {
			if (nextWidth <= 0) {
				return;
			}

			setWidth((currentWidth) =>
				currentWidth === nextWidth ? currentWidth : nextWidth,
			);
		};

		commitWidth(Math.round(container.getBoundingClientRect().width));

		const observer = new ResizeObserver(([entry]) => {
			const nextWidth = Math.round(entry?.contentRect.width ?? 0);

			if (nextWidth <= 0) {
				return;
			}

			if (resizeFrameRef.current !== null) {
				cancelAnimationFrame(resizeFrameRef.current);
			}

			resizeFrameRef.current = requestAnimationFrame(() => {
				commitWidth(nextWidth);
			});
		});

		observer.observe(container);

		return () => {
			observer.disconnect();

			if (resizeFrameRef.current !== null) {
				cancelAnimationFrame(resizeFrameRef.current);
			}
		};
	}, []);

	useEffect(() => {
		if (variant === "portfolio" || tiles.length === 0) {
			return;
		}

		setAnimateGate(false);

		let secondFrame = 0;
		const firstFrame = requestAnimationFrame(() => {
			secondFrame = requestAnimationFrame(() => setAnimateGate(true));
		});

		return () => {
			cancelAnimationFrame(firstFrame);

			if (secondFrame) {
				cancelAnimationFrame(secondFrame);
			}
		};
	}, [tiles.length, variant]);

	const handlePostClick = useCallback(
		(postId: string) => {
			const post = postById.get(postId);

			if (post) {
				onPostClick?.(post);
			}
		},
		[onPostClick, postById, t],
	);

	const { nodes, containerHeight } = useMemo(() => {
		if (width <= 0 || cols <= 0) {
			return { nodes: [], containerHeight: 0 };
		}

		const cell = Math.max(0, (width - (cols - 1) * GAP) / cols);
		return toPixels(placed, cell, GAP, cols);
	}, [cols, placed, width, t]);

	const { compactNodes, compactContainerHeight } = useMemo(() => {
		if (width <= 0) {
			return { compactNodes: [], compactContainerHeight: 0 };
		}

		const cell = Math.max(
			0,
			(width - (compactColumnCount - 1) * GAP) / compactColumnCount,
		);
		const layout = toPixels(compactPlaced, cell, GAP, compactColumnCount);

		return {
			compactNodes: layout.nodes,
			compactContainerHeight: layout.containerHeight,
		};
	}, [compactColumnCount, compactPlaced, width, t]);

	const { tabletNodes, tabletContainerHeight } = useMemo(() => {
		if (width <= 0) {
			return { tabletNodes: [], tabletContainerHeight: 0 };
		}

		const cell = Math.max(
			0,
			(width - (TABLET_COLUMN_COUNT - 1) * GAP) / TABLET_COLUMN_COUNT,
		);
		const layout = toPixels(tabletPlaced, cell, GAP, TABLET_COLUMN_COUNT);

		return {
			tabletNodes: layout.nodes,
			tabletContainerHeight: layout.containerHeight,
		};
	}, [tabletPlaced, width, t]);

	const emptyState = (
		<EmptyPage
			icon={IconFolderAddRight}
			title={t("components.profile.portfolio.empty.title", "No posts yet.")}
			description={
				emptyDescription ??
				t(
					"components.profile.portfolio.empty.description",
					"This user hasn't posted anything to their portfolio yet.",
				)
			}
			className="min-h-80 px-6 py-12"
		>
			{emptyActions}
		</EmptyPage>
	);

	if (postById.size === 0 && !isMeasuring) {
		return (
			<div
				ref={containerRef}
				className={cn(
					"flex min-h-0 w-auto min-w-0 max-w-full flex-1 flex-col",
					className,
				)}
			>
				{pagination?.hasNextPage ? (
					<PortfolioPagination pagination={pagination} />
				) : (
					emptyState
				)}
			</div>
		);
	}

	const grid = (
		<div
			ref={containerRef}
			className={cn(
				"w-auto min-w-0 max-w-full overflow-clip rounded-none lg:rounded-3xl",
				className,
			)}
		>
			{showSkeleton && <PortfolioGridSkeleton />}
			{variant === "portfolio" ? (
				<div className="lg:hidden">
					{showSkeleton ? null : (
						<div
							className={cn(
								"relative w-full transition-opacity duration-150 ease-out motion-reduce:transition-none",
								width === 0 ? "opacity-0" : "opacity-100",
							)}
							style={{ height: compactContainerHeight }}
						>
							{compactNodes.map((node) => {
								const post = postById.get(node.tile.id);

								if (!post) {
									return null;
								}

								return (
									<PortfolioFeedItem
										key={node.tile.id}
										p={node.tile}
										post={post}
										handlePostClick={handlePostClick}
										style={node.style}
										isOwner={isOwner}
										onManagePost={onManagePost}
										onRemoveFromCatalog={onRemoveFromCatalog}
									/>
								);
							})}
						</div>
					)}
				</div>
			) : null}

			{variant === "portfolio" ? (
				<div className="hidden lg:block xl:hidden">
					{showSkeleton ? null : (
						<div
							className={cn(
								"relative w-full transition-opacity duration-150 ease-out motion-reduce:transition-none",
								width === 0 ? "opacity-0" : "opacity-100",
							)}
							style={{ height: tabletContainerHeight }}
						>
							{tabletNodes.map((node) => {
								const post = postById.get(node.tile.id);

								if (!post) {
									return null;
								}

								return (
									<PortfolioFeedItem
										key={node.tile.id}
										p={node.tile}
										post={post}
										handlePostClick={handlePostClick}
										style={node.style}
										isOwner={isOwner}
										onManagePost={onManagePost}
										onRemoveFromCatalog={onRemoveFromCatalog}
									/>
								);
							})}
						</div>
					)}
				</div>
			) : null}

			<div className={cn(variant === "portfolio" && "hidden xl:block")}>
				{showSkeleton ? null : tiles.length === 0 ? (
					emptyState
				) : (
					<div
						className={cn(
							"relative w-full transition-opacity duration-150 ease-out motion-reduce:transition-none",
							width === 0 ? "opacity-0" : "opacity-100",
						)}
						style={{ height: containerHeight }}
						data-animate-gate={animateGate}
					>
						{nodes.map((node) => {
							const post = postById.get(node.tile.id);

							if (!post) {
								return null;
							}

							return (
								<PortfolioFeedItem
									key={node.tile.id}
									p={node.tile}
									post={post}
									handlePostClick={handlePostClick}
									style={node.style}
									isOwner={isOwner}
									onManagePost={onManagePost}
									onRemoveFromCatalog={onRemoveFromCatalog}
								/>
							);
						})}
					</div>
				)}
			</div>
		</div>
	);
	const pageLaidOut = width > 0 && tiles.length === postById.size;
	return (
		<>
			{grid}
			{pagination?.hasNextPage && pageLaidOut && (
				<PortfolioPagination pagination={pagination} />
			)}
		</>
	);
}
