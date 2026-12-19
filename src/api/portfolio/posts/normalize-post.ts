import type {
	PortfolioPostApiResponse,
	PortfolioPostResponse,
	PortfolioPostTag,
} from "./post-types";

/** Normalize explicit author IDs and the API's tag metadata for the UI. */
export function normalizePortfolioPost(
	post: PortfolioPostApiResponse,
): PortfolioPostResponse {
	// Older responses used other fields for the creator. An explicit authorId
	// always wins, even when the API says the author is unavailable.
	const { authorId = post.author?.userId || post.artistId || post.userId } =
		post;
	const tags = post.tags ?? [];
	const details = Array.from(
		new Map(
			[
				...(post.tagDetails ?? []),
				...tags.filter(
					(tag): tag is PortfolioPostTag =>
						typeof tag === "object" && tag !== null,
				),
			].map((tag) => [tag.id, tag]),
		).values(),
	);
	return {
		...post,
		authorId,
		tags: Array.from(
			new Set(
				tags
					.map((tag) => (typeof tag === "string" ? tag : tag.name))
					.filter(Boolean),
			),
		),
		tagDetails: details,
		tagIds: Array.from(
			new Set(
				[...(post.tagIds ?? []), ...details.map((tag) => tag.id)].filter(
					Boolean,
				),
			),
		),
		contentWarnings: Array.from(
			new Set(
				[
					...(post.contentWarnings ?? []),
					...details
						.filter((tag) => tag.hasContentWarning)
						.map((tag) => tag.name || tag.id),
				].filter((warning) => typeof warning === "string" && warning.trim()),
			),
		),
	};
}
