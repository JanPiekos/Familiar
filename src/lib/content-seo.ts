import type { QueryClient } from "@tanstack/react-query";
import { postPreview } from "@/api/media/preview";
import {
	artistCatalogsQueryOptions,
	artistPortfolioPostQueryOptions,
	portfolioPostQueryOptions,
} from "@/hooks/portfolio/use-portfolio";
import { userByIdQueryOptions } from "@/hooks/user/use-user";
import i18n, { resolveLocale } from "@/lib/i18n";
import { type PageSeoData, seoText } from "@/lib/route-seo";

type ContentParams = {
	locale?: string;
	username?: string;
	postId?: string;
	folderSlug?: string;
	tab?: string;
};

// Standalone links have no parent profile loader. Use the public author's ID
// only after checking visibility, and keep the post usable if lookup fails.
async function loadCreator(queryClient: QueryClient, authorId: string) {
	const user = await queryClient
		.ensureQueryData({
			...userByIdQueryOptions(authorId),
			retry: false,
		})
		.catch(() => undefined);
	if (user?.userId === authorId && user.username) {
		return { username: user.username, displayName: user.displayName };
	}
}

export async function loadPostSeo(
	queryClient: QueryClient,
	params: ContentParams,
): Promise<{ seoMeta?: PageSeoData }> {
	if (!params.postId || (params.tab && params.tab !== "portfolio")) return {};
	const t = i18n.getFixedT(resolveLocale(params.locale));
	const fallback: PageSeoData = {
		title: t("seo.post.title"),
		description: t("seo.post.description"),
		noIndex: true,
	};
	try {
		const options = params.username
			? artistPortfolioPostQueryOptions(params.username, params.postId)
			: portfolioPostQueryOptions(params.postId);
		const post = await queryClient.ensureQueryData({
			...options,
			retry: false,
		});
		// Do not put private or content-warned titles, descriptions or images into previews.
		if (
			post.visibility !== "PUBLIC" ||
			post.contentWarnings?.length ||
			post.tagDetails?.some(
				(tag) => tag.hasContentWarning || tag.isAdultOnly,
			) ||
			(post.id && post.id !== params.postId)
		)
			return { seoMeta: fallback };
		const creator =
			!params.tab && post.authorId
				? await loadCreator(queryClient, post.authorId)
				: undefined;
		const username = creator?.username || params.username;
		const canonicalPath = username
			? `/user/${encodeURIComponent(username)}/portfolio/${encodeURIComponent(params.postId)}`
			: `/post/${encodeURIComponent(params.postId)}`;
		const image = [...(post.images ?? [])]
			.sort((a, b) => (a.position ?? Infinity) - (b.position ?? Infinity))
			.map((media) => postPreview(media, 1024))
			.find(Boolean);
		const title = seoText(post.title, 90);
		return {
			seoMeta: {
				title: title || undefined,
				work: title,
				description: seoText(post.description) || undefined,
				creator:
					creator ?? (!params.tab && username ? { username } : undefined),
				keywords: post.tags
					?.map((tag) => seoText(tag, 50))
					.filter(Boolean)
					.slice(0, 10)
					.join(", "),
				image,
				canonicalPath,
				type: "article",
			},
		};
	} catch {
		return { seoMeta: fallback };
	}
}

export async function loadFolderSeo(
	queryClient: QueryClient,
	params: ContentParams,
): Promise<{ seoMeta?: PageSeoData }> {
	if (!params.username || !params.folderSlug || params.tab !== "portfolio")
		return {};
	try {
		const folders = await queryClient.ensureQueryData({
			...artistCatalogsQueryOptions(params.username),
			retry: false,
		});
		const folder = folders.find((item) => item.id === params.folderSlug);
		if (!folder) return { seoMeta: { noIndex: true } };
		const name = seoText(folder.name, 70);
		return {
			seoMeta: {
				title: name ? `${name} — @${params.username}` : undefined,
				work: name,
				description: seoText(folder.description) || undefined,
				canonicalPath: `/user/${encodeURIComponent(params.username)}/portfolio/folder/${encodeURIComponent(folder.id)}`,
			},
		};
	} catch {
		return { seoMeta: { noIndex: true } };
	}
}
