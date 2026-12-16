import {
	type InfiniteData,
	type QueryClient,
	useIsMutating,
	useMutation,
	useMutationState,
	useQueryClient,
} from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { setBookmark, setLike } from "@/api/portfolio/posts/engagement";
import type {
	PagePortfolioPostResponse,
	PortfolioPostResponse,
} from "@/api/portfolio/posts/post-types";
import type { ProfileContent } from "@/hooks/user/use-profile-content";

type LikeState = Awaited<ReturnType<typeof setLike>>;

function applyLike(
	client: QueryClient,
	viewerId: string,
	postId: string,
	result: LikeState,
) {
	const patch = (post: PortfolioPostResponse) =>
		post.id === postId
			? {
					...post,
					likedByCurrentUser: result.liked,
					likeCount: result.likeCount,
				}
			: post;

	// Only viewer-scoped queries may inherit the private liked flag.
	client.setQueriesData<PortfolioPostResponse>(
		{
			queryKey: ["portfolio", "artist"],
			predicate: ({ queryKey: key }) =>
				key[3] === "post" && key[4] === postId && key[6] === viewerId,
		},
		(post) => post && patch(post),
	);
	client.setQueryData<InfiniteData<PagePortfolioPostResponse>>(
		["bookmarks", viewerId],
		(data) =>
			data && {
				...data,
				pages: data.pages.map((page) => ({
					...page,
					content: page.content?.map(patch),
				})),
			},
	);
	const updateCount = (post: PortfolioPostResponse) =>
		post.id === postId ? { ...post, likeCount: result.likeCount } : post;
	for (const [key, data] of client.getQueriesData<InfiniteData<ProfileContent>>(
		{
			queryKey: ["profile-content"],
			predicate: ({ queryKey }) => queryKey[3] === "portfolio",
		},
	)) {
		if (!data) continue;
		const update = key[5] === viewerId ? patch : updateCount;
		client.setQueryData(key, {
			...data,
			pages: data.pages.map((page) => ({
				...page,
				portfolioPosts: page.portfolioPosts.map(update),
			})),
		});
	}
	client.setQueriesData<PagePortfolioPostResponse>(
		{
			queryKey: ["portfolio"],
			predicate: ({ queryKey: key }) =>
				(key[1] === "me" && key[2] === "posts") ||
				(key[1] === "artist" &&
					(key[3] === "posts" || (key[3] === "catalog" && key[5] === "posts"))),
		},
		(data) => data && { ...data, content: data.content?.map(updateCount) },
	);
}

export function usePostLike(
	viewerId: string,
	postId: string,
	post?: PortfolioPostResponse,
) {
	const { t } = useTranslation();
	const client = useQueryClient();
	const mutationKey = ["post-like", viewerId, postId];
	const like = useMutation({
		mutationKey,
		mutationFn: (liked: boolean) => setLike(postId, liked),
		onSuccess: (result) => applyLike(client, viewerId, postId, result),
		onError: () => toast.error(t("community.failed")),
	});

	// Derive the optimistic state without overwriting confirmed data. A failed
	// request simply drops the overlay, even if the viewer was closed and reopened.
	const [pending] = useMutationState({
		filters: { mutationKey, exact: true, status: "pending" },
		select: (mutation) => mutation.state.variables as boolean,
	});
	const liked = !!post?.likedByCurrentUser;
	const count = post?.likeCount ?? 0;
	return {
		liked: pending ?? liked,
		likeCount:
			pending === undefined || pending === liked
				? count
				: Math.max(0, count + (pending ? 1 : -1)),
		isPending: pending !== undefined,
		toggle: () => {
			if (
				viewerId &&
				postId &&
				pending === undefined &&
				!client.isMutating({ mutationKey })
			)
				like.mutate(!liked);
		},
	};
}

export function usePostBookmark(viewerId: string, postId: string) {
	const { t } = useTranslation();
	const client = useQueryClient();
	// A menu can close and reopen while its request is still in flight.
	const mutationKey = ["post-bookmark", viewerId, postId];
	const isPending = useIsMutating({ mutationKey }) > 0;
	const bookmark = useMutation({
		mutationKey,
		mutationFn: (bookmarked: boolean) => setBookmark(postId, bookmarked),
		onSuccess: async () => {
			await Promise.all(
				[["portfolio"], ["profile-content"], ["bookmarks", viewerId]].map(
					(queryKey) => client.invalidateQueries({ queryKey }),
				),
			);
		},
		onError: () => toast.error(t("community.failed")),
	});
	return {
		isPending,
		setBookmarked: (value: boolean) => {
			if (viewerId && postId && !client.isMutating({ mutationKey }))
				bookmark.mutate(value);
		},
	};
}
