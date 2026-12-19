import {
	queryOptions,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import {
	getRelationship,
	type Relationship,
	setBlocked,
	setFollowing,
} from "@/api/users";
import { useAuth } from "@/providers/auth";
export function relationshipQueryOptions(
	viewerId: string | undefined,
	id: string,
) {
	return queryOptions({
		queryKey: ["relationship", viewerId ?? null, id],
		queryFn: () => getRelationship(id),
		enabled: Boolean(id),
		staleTime: 30000,
		retry: false,
	});
}
export function useRelationship(id: string) {
	const { user } = useAuth();
	return useQuery(relationshipQueryOptions(user?.userId, id));
}
export function useRelationshipChange(id: string) {
	const { user } = useAuth();
	const client = useQueryClient();
	const viewer = user?.userId;
	return useMutation({
		mutationKey: ["relationship-change", viewer, id],
		mutationFn: async (change: { follow: boolean } | { block: boolean }) => {
			if (!viewer || viewer === id)
				throw new Error("Cannot modify relationship");
			if ("follow" in change) return setFollowing(id, change.follow);
			await setBlocked(id, change.block);
		},
		onSuccess: async (state) => {
			const key = ["relationship", viewer, id];
			await client.cancelQueries({ queryKey: key });
			if (state)
				client.setQueryData<Relationship>(key, (old) => ({
					...old,
					userId: id,
					...state,
				}));
			const keys = state
				? [
						["relationship", viewer, viewer],
						["chat", "conversations"],
					]
				: [
						key,
						["relationship", viewer, viewer],
						["blocks", viewer],
						["chat"],
						["notifications"],
						["bookmarks"],
						["comments"],
						["portfolio"],
						["profile-content"],
					];
			await Promise.all(
				keys.map((queryKey) => client.invalidateQueries({ queryKey })),
			);
		},
	});
}
