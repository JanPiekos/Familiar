import {
	type InfiniteData,
	useQueries,
	useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import type { PortfolioPostResponse } from "@/api/portfolio/posts/post-types";
import type { ProfileContent } from "@/hooks/user/use-profile-content";
import { userByIdQueryOptions } from "@/hooks/user/use-user";
import type { TUserProfile } from "@/types/user";

// Some bookmark responses omit userId. Keep just the verified artist ID for
// saves made in this tab, scoped to the viewer. Never infer it from the route.
function creatorKey(viewerId: string, postId: string) {
	return `familiar:bookmark-creator:${viewerId}:${postId}`;
}

export function rememberBookmarkCreator(
	viewerId: string,
	postId: string,
	creatorId?: string,
) {
	try {
		const key = creatorKey(viewerId, postId);
		if (creatorId) sessionStorage.setItem(key, creatorId);
		else sessionStorage.removeItem(key);
	} catch {
		// Storage can be disabled. Saving a bookmark still succeeds.
	}
}

function savedCreator(viewerId: string, postId: string) {
	try {
		return sessionStorage.getItem(creatorKey(viewerId, postId));
	} catch {
		return null;
	}
}

export function useBookmarkCreators(
	posts: PortfolioPostResponse[],
	viewerId: string,
) {
	const client = useQueryClient();
	const owners = useMemo(() => {
		const ids = new Map<string, string>();
		for (const post of posts) {
			if (!post.id) continue;
			const id = post.userId || savedCreator(viewerId, post.id);
			if (id) ids.set(post.id, id);
		}
		if (ids.size === posts.length) return ids;

		// Previously visited portfolios can also establish membership for older saves.
		const wanted = new Set(posts.map((post) => post.id));
		for (const [key, data] of client.getQueriesData<
			InfiniteData<ProfileContent>
		>({ queryKey: ["profile-content"] })) {
			const [, , userId, tab] = key;
			if (tab !== "portfolio" || typeof userId !== "string") continue;
			for (const page of data?.pages ?? []) {
				for (const { id } of page.portfolioPosts) {
					if (id && wanted.has(id) && !ids.has(id)) ids.set(id, userId);
				}
			}
		}
		return ids;
	}, [client, posts, viewerId]);
	// Keep recovered IDs for this tab even after the profile query is evicted.
	useEffect(() => {
		for (const [postId, creatorId] of owners) {
			if (savedCreator(viewerId, postId) !== creatorId)
				rememberBookmarkCreator(viewerId, postId, creatorId);
		}
	}, [owners, viewerId]);
	const userIds = [...new Set(owners.values())];
	const users = useQueries({ queries: userIds.map(userByIdQueryOptions) });
	const profiles = new Map<string, TUserProfile | null>();
	users.forEach(({ data, isPending }, index) => {
		const id = userIds[index];
		if (isPending) profiles.set(id, null);
		else if (data?.userId === id) profiles.set(id, data);
	});
	return (postId: string) => profiles.get(owners.get(postId) ?? "");
}
