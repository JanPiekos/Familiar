import { collatorFor } from "@/lib/formatters";
import { IconBookmark } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBookmark";
import { IconEyeOpen } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEyeOpen";
import { IconHeart } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconHeart";
import { IconImages } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImages";
import { IconImages1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImages1";
import { IconMagnifyingGlass } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMagnifyingGlass";
import { IconTag } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTag";
import { IconUser } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUser";
import { IconVideoRoll } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconVideoRoll";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { listBookmarks } from "@/api/portfolio/posts/engagement";
import type { PortfolioPostResponse } from "@/api/portfolio/posts/post-types";
import { EmptyPage } from "@/components/layout/empty-page";
import { PostBookmarkMenuItem } from "@/components/layout/feed/item";
import {
	FilterBar,
	type FilterGroup,
	type FilterOption,
	type ManagedFilterValue,
} from "@/components/layout/filter-bar";
import { PortfolioPostModal } from "@/components/layout/modal/portfolio-post";
import { Button } from "@/components/ui/button";
import {
	DropdownMenuItem,
	DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useBookmarkCreators } from "@/hooks/portfolio/bookmark-creators";
import {
	getStringFilterValues,
	matchesMultiOptionFilter,
} from "@/lib/portfolio-search";
import { useAuth } from "@/providers/auth";
import UserAvatar from "../avatar";
import { PortfolioGridSkeleton } from "./portfolio-skeleton";
import { ProfileFeed } from "./profile-feed";

export function ProfileBookmarks({
	profileId,
	username,
}: {
	profileId: string;
	username: string;
}) {
	const { user, isPending } = useAuth();
	const { locale } = useParams({ strict: false });
	const navigate = useNavigate();
	const isOwner = !!user?.userId && user.userId === profileId;

	// The old tab can render again while the portfolio route is loading.
	useEffect(() => {
		if (isPending || isOwner) return;
		void navigate({
			to: "/{-$locale}/user/$username/$tab",
			params: { locale, username, tab: "portfolio" },
			replace: true,
		});
	}, [isPending, isOwner, locale, navigate, username]);

	if (isPending || !isOwner) return <PortfolioGridSkeleton />;
	return <BookmarkGrid viewerId={profileId} />;
}

function mediaType(post: PortfolioPostResponse) {
	if (post.images?.some((image) => image.mediaType === "VIDEO")) return "video";
	if (!post.images?.length) return undefined;
	return post.images.length > 1 ? "multiple" : "single";
}

function BookmarkGrid({ viewerId }: { viewerId: string }) {
	const { t } = useTranslation();
	const [filters, setFilters] = useState<Record<string, ManagedFilterValue>>(
		{},
	);
	const [search, setSearch] = useState("");
	const [selected, setSelected] = useState<string>();
	const query = useInfiniteQuery({
		queryKey: ["bookmarks", viewerId],
		queryFn: ({ pageParam }) => listBookmarks(pageParam),
		initialPageParam: 0,
		getNextPageParam: (page) => (page.last ? undefined : page.number + 1),
		retry: false,
		gcTime: 0,
	});
	const posts = useMemo(
		() => [
			...new Map(
				query.data?.pages
					.flatMap((page) => page.content)
					.filter((post) => post.id)
					.map((post) => [post.id, post]),
			).values(),
		],
		[query.data],
	);
	const creatorFor = useBookmarkCreators(posts);
	const groups = useBookmarkFilters(posts, creatorFor);
	const { filtered, visible } = filterBookmarks(
		posts,
		creatorFor,
		search,
		groups,
		filters,
	);
	const active = posts.find((post) => post.id === selected);
	return (
		<div className="flex min-w-0 flex-1 flex-col gap-4">
			<FilterBar
				className="max-lg:px-4"
				data={posts}
				groups={groups}
				values={filters}
				onFilterChange={(id, value, operator) =>
					setFilters((current) => ({ ...current, [id]: { value, operator } }))
				}
				onClearAll={() => setFilters({})}
				searchQuery={search}
				onSearchChange={setSearch}
				searchPlaceholder={t("community.searchBookmarks")}
			/>
			{query.isPending ? (
				<PortfolioGridSkeleton />
			) : visible.length ? (
				<ProfileFeed
					variant="portfolio"
					posts={visible}
					onPostClick={(post) => setSelected(post.id)}
					renderPostCredit={(postId) => {
						const creator = creatorFor(postId);
						if (!creator?.username || creator.userId === viewerId) return null;
						return (
							<div
								className="flex min-w-0 items-center gap-2"
								data-slot="bookmark-credit"
							>
								<UserAvatar
									user={creator}
									size="sm"
									className="border border-white/40 bg-clip-padding max-sm:size-7 lg:size-[calc(2*(var(--radius-3xl)-var(--tile-inset)))]"
								/>
								<span className="truncate">
									{creator.displayName?.trim() || `@${creator.username}`}
								</span>
							</div>
						);
					}}
					renderPostMenu={(postId) => (
						<>
							<DropdownMenuItem onSelect={() => setSelected(postId)}>
								<IconEyeOpen />
								{t("components.portfolio.post.view")}
							</DropdownMenuItem>
							<DropdownMenuSeparator />
							<PostBookmarkMenuItem postId={postId} bookmarked />
						</>
					)}
				/>
			) : (
				!query.isError && <EmptyBookmarks filtered={filtered} />
			)}
			{query.isError && (
				<p role="alert" className="text-center text-sm text-muted-foreground">
					{t("community.bookmarksError")}
				</p>
			)}
			{(query.isError || query.hasNextPage) && (
				<Button
					className="self-center"
					variant="outline"
					disabled={query.isFetching}
					onClick={() =>
						void (query.isError && !query.isFetchNextPageError
							? query.refetch()
							: query.fetchNextPage())
					}
				>
					{t(query.isError ? "community.retry" : "community.load")}
				</Button>
			)}
			{active?.id && (
				<PortfolioPostModal
					key={active.id}
					postId={active.id}
					bookmark={{ ...active, creator: creatorFor(active.id) }}
					open
					onOpenChange={(open) => {
						if (!open) setSelected(undefined);
					}}
				/>
			)}
		</div>
	);
}

function useBookmarkFilters(
	posts: PortfolioPostResponse[],
	creatorFor: ReturnType<typeof useBookmarkCreators>,
) {
	const { t, i18n } = useTranslation();
	const groups: FilterGroup<PortfolioPostResponse>[] = [];
	const creators = new Map<string, FilterOption>();
	const tags = new Set<string>();
	for (const post of posts) {
		const creator = creatorFor(post.id ?? "");
		if (creator?.username && !creators.has(creator.userId)) {
			creators.set(creator.userId, {
				id: creator.userId,
				label: creator.displayName?.trim() || creator.username,
				detail: `@${creator.username}`,
				icon: (
					<span aria-hidden="true" className="inline-flex shrink-0">
						<UserAvatar
							user={creator}
							size="sm"
							className="size-5 in-[[cmdk-item]]:size-8"
						/>
					</span>
				),
			});
		}
		for (const tag of post.tags ?? []) tags.add(tag);
	}
	const collator = collatorFor(i18n.language);
	if (creators.size)
		groups.push({
			id: "creator",
			label: t("community.bookmarkCreator"),
			type: "select",
			icon: IconUser,
			getItemValue: (post) => post.authorId,
			options: [...creators.values()].sort((a, b) =>
				collator.compare(a.label, b.label),
			),
		});
	if (tags.size)
		groups.push({
			id: "tags",
			label: t("components.portfolio.filters.tags"),
			type: "multiselect",
			icon: IconTag,
			getItemValue: (post) => post.tags ?? [],
			options: [...tags]
				.sort(collator.compare)
				.map((tag) => ({ id: tag, label: tag })),
		});
	groups.push(
		{
			id: "media",
			label: t("community.bookmarkMedia"),
			type: "select",
			icon: IconImages,
			getItemValue: mediaType,
			options: [
				{ id: "single", label: t("community.bookmarkSingle"), icon: IconImages1 },
				{ id: "multiple", label: t("community.bookmarkMultiple"), icon: IconImages },
				{ id: "video", label: t("ui.video"), icon: IconVideoRoll },
			],
		},
		{
			id: "liked",
			label: t("community.bookmarkLiked"),
			type: "boolean",
			icon: IconHeart,
			getItemValue: (post) => Boolean(post.likedByCurrentUser),
		},
	);
	return groups;
}
function filterBookmarks(
	posts: PortfolioPostResponse[],
	creatorFor: ReturnType<typeof useBookmarkCreators>,
	search: string,
	groups: FilterGroup<PortfolioPostResponse>[],
	filters: Record<string, ManagedFilterValue>,
) {
	const queryText = search.trim().toLowerCase();
	const activeFilters = groups.flatMap(({ id, getItemValue }) => {
		const filter = filters[id];
		const values =
			typeof filter?.value === "boolean"
				? [String(filter.value)]
				: getStringFilterValues(filter?.value);
		return values.length
			? [{ getItemValue, values, operator: filter.operator }]
			: [];
	});
	const filtered = Boolean(queryText || activeFilters.length);
	const visible = filtered
		? posts.filter((post) => {
				const creator = creatorFor(post.id ?? "");
				if (
					queryText &&
					![
						post.title,
						post.description,
						creator?.displayName,
						creator?.username && `@${creator.username}`,
						...(post.tags ?? []),
					].some((value) => value?.toLowerCase().includes(queryText))
				)
					return false;
				return activeFilters.every(({ getItemValue, values, operator }) => {
					const raw = getItemValue(post);
					const actual =
						typeof raw === "boolean"
							? [String(raw)]
							: getStringFilterValues(raw);
					return matchesMultiOptionFilter(actual, values, operator);
				});
			})
		: posts;
	return { filtered, visible };
}
function EmptyBookmarks({ filtered }: { filtered: boolean }) {
	const { t } = useTranslation();
	return (
		<EmptyPage
			icon={filtered ? IconMagnifyingGlass : IconBookmark}
			title={t(filtered ? "ui.no_results_found" : "community.emptyBookmarks")}
			description={t(
				filtered ? "ui.try_a_different_search" : "community.noBookmarks",
			)}
			className="min-h-80"
		/>
	);
}
