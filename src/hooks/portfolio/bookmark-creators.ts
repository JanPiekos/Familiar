import { useQueries } from "@tanstack/react-query";
import type { PortfolioPostResponse } from "@/api/portfolio/posts/post-types";
import { userByIdQueryOptions } from "@/hooks/user/use-user";
import type { TUserProfile } from "@/types/user";

export function useBookmarkCreators(posts: PortfolioPostResponse[]) {
	const authors = new Map<string, string>();
	for (const { id, authorId } of posts) {
		if (id && authorId) authors.set(id, authorId);
	}
	const userIds = [...new Set(authors.values())];
	const users = useQueries({ queries: userIds.map(userByIdQueryOptions) });
	const profiles = new Map<string, TUserProfile | null>();
	users.forEach(({ data, isPending }, index) => {
		const id = userIds[index];
		if (isPending) profiles.set(id, null);
		else if (data?.userId === id) profiles.set(id, data);
	});
	return (postId: string) => profiles.get(authors.get(postId) ?? "");
}
