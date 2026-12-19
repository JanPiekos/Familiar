import { type InfiniteData, useInfiniteQuery } from "@tanstack/react-query";
import {
	getArtistCatalogs,
	getMyCatalogs,
} from "@/api/portfolio/catalogs/catalog";
import type {
	CatalogResponse,
	CreateCatalogRequest,
} from "@/api/portfolio/catalogs/catalog-types";
import {
	getArtistPortfolioPosts,
	getMyPortfolioPosts,
} from "@/api/portfolio/posts/post";
import type {
	CreatePortfolioPostRequest,
	PortfolioPostResponse,
} from "@/api/portfolio/posts/post-types";
import {
	useCreateCatalog,
	useCreatePortfolioPost,
} from "@/hooks/portfolio/use-portfolio";
import { ApiFetchError } from "@/lib/fetch";
import { useAuth } from "@/providers/auth";
import type { Character } from "@/types/character";
import type { PostWithAuthor } from "@/types/post";

export type ProfileContent = {
	hasPortfolio: boolean | null;
	portfolioPosts: PortfolioPostResponse[];
	feedPosts: PostWithAuthor[];
	folders: CatalogResponse[];
	characters: Character[];
};

type ProfilePage = ProfileContent & { nextPage?: number };

function collectPages({ pages }: InfiniteData<ProfilePage>): ProfileContent {
	const seen = new Set<string>();
	const portfolioPosts = pages
		.flatMap((page) => page.portfolioPosts)
		.filter((post) => {
			if (!post.id) return true;
			if (seen.has(post.id)) return false;
			seen.add(post.id);
			return true;
		});
	return { ...pages[0], portfolioPosts };
}

function normalizeUsername(value?: string | null) {
	return decodeURIComponent(value ?? "")
		.replace(/^@/, "")
		.trim()
		.toLowerCase();
}

export function useProfileContent(
	username: string,
	userId: string,
	tab: string,
	enabled = true,
) {
	const { user: authenticatedUser } = useAuth();

	/*
	 * In this application:
	 * undefined = authentication is still loading
	 * null      = unauthenticated
	 * object    = authenticated
	 */
	const isAuthPending = authenticatedUser === undefined;

	const isCurrentUser = Boolean(
		authenticatedUser &&
			(authenticatedUser.userId === userId ||
				normalizeUsername(authenticatedUser.username) ===
					normalizeUsername(username)),
	);

	const queryKey = [
		"profile-content",
		username,
		userId,
		tab,
		isCurrentUser,
		// Portfolio tiles include the current viewer's private bookmark state.
		authenticatedUser?.userId,
	] as const;

	const createCatalogMutation = useCreateCatalog();
	const createPostMutation = useCreatePortfolioPost();

	const query = useInfiniteQuery({
		queryKey,
		enabled: enabled && Boolean(username && userId) && !isAuthPending,

		initialPageParam: 0,
		getNextPageParam: (lastPage: ProfilePage) => lastPage.nextPage,
		select: collectPages,
		queryFn: async ({ pageParam }): Promise<ProfilePage> => {
			if (tab === "portfolio") {
				try {
					const params = { page: pageParam };
					const [postsResponse, catalogsResponse] = await Promise.all([
						isCurrentUser
							? getMyPortfolioPosts(params)
							: getArtistPortfolioPosts(username, params),
						pageParam === 0
							? isCurrentUser
								? getMyCatalogs()
								: getArtistCatalogs(username)
							: [],
					]);

					const posts = postsResponse.content ?? [];
					const hasMore =
						postsResponse.totalPages !== undefined
							? pageParam + 1 < postsResponse.totalPages
							: postsResponse.last === false ||
								postsResponse.size === undefined ||
								posts.length >= postsResponse.size;

					return {
						hasPortfolio: true,
						portfolioPosts: posts,
						nextPage:
							posts.length > 0 && !postsResponse.last && hasMore
								? pageParam + 1
								: undefined,
						feedPosts: [],
						folders: Array.isArray(catalogsResponse) ? catalogsResponse : [],
						characters: [],
					};
				} catch (error) {
					if (
						pageParam === 0 &&
						error instanceof ApiFetchError &&
						error.status === 404
					) {
						return {
							hasPortfolio: false,
							portfolioPosts: [],
							feedPosts: [],
							folders: [],
							characters: [],
						};
					}

					throw error;
				}
			}

			return {
				hasPortfolio: null,
				portfolioPosts: [],
				feedPosts: [],
				folders: [],
				characters: [],
			};
		},
	});

	async function createProfileCatalog(
		data: CreateCatalogRequest,
	): Promise<CatalogResponse> {
		if (!enabled || !isCurrentUser || tab !== "portfolio") {
			throw new Error("You cannot create catalogs for this profile.");
		}

		return createCatalogMutation.mutateAsync(data);
	}

	async function createProfilePost(
		data: CreatePortfolioPostRequest,
	): Promise<PortfolioPostResponse> {
		if (!enabled || !isCurrentUser || tab !== "portfolio") {
			throw new Error("You cannot create posts for this profile.");
		}

		return createPostMutation.mutateAsync(data);
	}

	return {
		...query,
		pagination: {
			hasNextPage: query.hasNextPage,
			isFetching: query.isFetching,
			isFetchNextPageError: query.isFetchNextPageError,
			fetchNextPage: query.fetchNextPage,
		},

		isPending: isAuthPending || query.isPending,

		isCurrentUser,
		createCatalog: createProfileCatalog,
		isCreatingCatalog: createCatalogMutation.isPending,
		createCatalogError: createCatalogMutation.error,

		createPost: createProfilePost,
		isCreatingPost: createPostMutation.isPending,
		createPostError: createPostMutation.error,
	};
}
