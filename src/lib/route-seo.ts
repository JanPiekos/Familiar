import i18n, { resolveLocale } from "@/lib/i18n";
import { getMissingProfileUsername, getPageError } from "@/lib/page-error";
import {
	getLocalizedUrl,
	getProfileShareImageUrl,
	getSeoLinks,
	getShareImageUrl,
	seo,
} from "@/lib/seo";
import type { Meta } from "@/types/seo";
import { TRoles } from "@/types/user/roles";

export const ROUTE_SEO = {
	"/{-$locale}/_main/admin": { key: "admin", private: true },
	"/{-$locale}/_main/test/users": { key: "test_users", private: true },
	"/{-$locale}/error-preview": { key: "error_preview", private: true },
	"/{-$locale}/_main": { key: "home" },
	"/{-$locale}/_main/": { key: "home" },
	"/{-$locale}/_main/auth": { key: "auth", private: true },
	"/{-$locale}/_main/auth/login": { key: "login", private: true },
	"/{-$locale}/_main/auth/register": { key: "register", private: true },
	"/{-$locale}/_main/auth/forgot": { key: "forgot", private: true },
	"/{-$locale}/_main/auth/reset-password": {
		key: "reset_password",
		private: true,
	},
	"/{-$locale}/_main/auth/email-confirmed": {
		key: "email_confirmed",
		private: true,
	},
	"/{-$locale}/_main/auth/mollie/connect": {
		key: "payment_connect",
		private: true,
	},
	"/{-$locale}/_main/auth/mollie/callback": {
		key: "payment_callback",
		private: true,
	},
	"/{-$locale}/_main/logout": { key: "logout", private: true },
	"/{-$locale}/_main/basket": { key: "basket", private: true },
	"/{-$locale}/_main/my-requests": { key: "requests", private: true },
	"/{-$locale}/_main/settings/profile": { key: "settings", private: true },
	"/{-$locale}/_chat": { key: "chat", private: true },
	"/{-$locale}/_chat/chat": { key: "chat", private: true },
	"/{-$locale}/_chat/notifications": { key: "notifications", private: true },
	"/{-$locale}/_chat/chat/conversation/$conversationId": {
		key: "chat",
		private: true,
	},
	"/{-$locale}/dashboard": { key: "dashboard", private: true },
	"/{-$locale}/dashboard/": { key: "dashboard", private: true },
	"/{-$locale}/dashboard/commissions_requests": {
		key: "dashboard_requests",
		private: true,
	},
	"/{-$locale}/dashboard/services": {
		key: "dashboard_services",
		private: true,
	},
	"/{-$locale}/dashboard/forms_templates": {
		key: "dashboard_forms",
		private: true,
	},
	"/{-$locale}/create": { key: "create", private: true },
	"/{-$locale}/create/": { key: "create", private: true },
	"/{-$locale}/create/post": { key: "create_post", private: true },
	"/{-$locale}/create/folder": { key: "create_folder", private: true },
	"/{-$locale}/_main/shop": { key: "shop" },
	"/{-$locale}/_main/shop/category/$slug": { key: "category" },
	"/{-$locale}/_main/shop/$id": { key: "shop_item" },
	"/{-$locale}/_main/privacy": { key: "privacy-policy" },
	"/{-$locale}/_main/tos": { key: "terms_of_service" },
	"/{-$locale}/_main/support": { key: "support" },
	"/{-$locale}/_main/roadmap": { key: "release-notes", private: true },
	"/{-$locale}/_main/release-notes": { key: "release-notes" },
	"/{-$locale}/_main/user/$username": { key: "profile" },
	"/{-$locale}/_main/user/$username/$tab": { key: "portfolio" },
	"/{-$locale}/_main/user/$username/$tab/$postId": { key: "artist_post" },
	"/{-$locale}/_main/user/$username/$tab/folder/$folderSlug/": {
		key: "folder",
	},
	"/{-$locale}/_main/user/$username/$tab/folder/$folderSlug/$postId": {
		key: "artist_post",
	},
	"/{-$locale}/_main/post/$postId": { key: "post" },
} satisfies Record<string, { key: string; private?: boolean }>;

type SeoMatch = {
	routeId: string;
	pathname?: string;
	params?: Record<string, string | undefined>;
	loaderData?: unknown;
	status?: string;
	error?: unknown;
	globalNotFound?: boolean;
	_notFound?: boolean;
};
export type PageSeoData = Partial<Meta> & {
	canonicalPath?: string;
	work?: string;
	creator?: { username: string; displayName?: string };
};
type ProfileSeoUser = {
	displayName?: string;
	roles?: string[];
	username?: string;
	bio?: string | null;
};

export function seoText(value?: string | null, limit = 160) {
	const text =
		value
			?.replace(/<\/?[a-z][^>]*>/gi, " ")
			.replace(/!?\[([^\]\n]+)\]\([^)\n]*\)/g, "$1")
			.replace(/(\*\*|__|\*|~~|`)([^\n]+?)\1/g, "$2")
			.replace(/\{age\}/gi, "")
			.replace(/\s+/g, " ")
			.trim() ?? "";
	const characters = Array.from(text);
	return characters.length > limit
		? `${characters.slice(0, limit - 1).join("")}…`
		: text;
}

const profileRoute = "/{-$locale}/_main/user/$username";

function publicIdentity(
	owner: ProfileSeoUser | undefined,
	handle: string,
	locale: string,
	pageOrigin?: string,
) {
	const username = owner?.username || handle;
	const name = seoText(owner?.displayName, 32);
	const creator =
		name && name.toLowerCase() !== username.toLowerCase()
			? `${name} (@${username})`
			: `@${username}`;
	const profilePath = `/user/${encodeURIComponent(username)}/portfolio`;
	const profileImage =
		owner && username
			? getProfileShareImageUrl(username, pageOrigin)
			: undefined;
	const person =
		owner && username
			? {
					"@type": "Person",
					name: name || username,
					alternateName: `@${username}`,
					url: getLocalizedUrl(profilePath, locale),
				}
			: undefined;
	return { username, creator, profilePath, profileImage, person };
}

function profileHead(
	leaf: SeoMatch,
	user: ProfileSeoUser | undefined,
	locale: string,
	pageOrigin?: string,
) {
	const t = i18n.getFixedT(locale);
	const params = leaf.params ?? {};
	const standalone = leaf.routeId === "/{-$locale}/_main/post/$postId";
	const tab = params.tab || "portfolio";
	const handle = user?.username || params.username || "";
	const base = `/user/${encodeURIComponent(handle)}`;
	const pathname = leaf.pathname || "/";
	const loaded = (leaf.loaderData as { seoMeta?: PageSeoData } | undefined)
		?.seoMeta;

	// These tabs are visible only to the owner. Never reuse a parent share card
	// or allow a nested post to contribute metadata to a private view.
	if (tab === "bookmarks" || tab === "saved" || tab === "liked") {
		const key = tab === "liked" ? "liked" : "bookmarks";
		return {
			title: t(`seo.${key}.title`),
			description: t(`seo.${key}.description`),
			pathname: `${base}/${key}`,
			noIndex: true,
		};
	}

	const isPost = standalone || (tab === "portfolio" && !!params.postId);
	const isFolder = !isPost && !!params.folderSlug;
	const isArtist = !user?.roles || user.roles.includes(TRoles.Artist);
	const { username, creator, profilePath, profileImage, person } =
		publicIdentity(
			standalone ? loaded?.creator : user,
			handle,
			locale,
			pageOrigin,
		);
	if (isPost || isFolder) {
		const key = isPost ? "post" : "folder";
		if (!loaded?.canonicalPath || loaded.noIndex || !isArtist) {
			return {
				title: t(`seo.${key}.title`),
				description: t(`seo.${key}.description`),
				pathname,
				noIndex: true,
			};
		}
		const work = loaded.work;
		const detailKey = isPost && username ? "artist_post" : key;
		const title =
			work && person
				? `${work} — ${creator}`
				: loaded.title || t(`seo.${detailKey}.title`, { creator });
		const description =
			loaded.description ||
			(username && work
				? seoText(t(`seo.${detailKey}.named`, { work, creator }))
				: t(`seo.${detailKey}.description`, { creator }));
		const canonical =
			!standalone && params.postId
				? `${profilePath}/${encodeURIComponent(params.postId)}`
				: isFolder && params.folderSlug
					? `${profilePath}/folder/${encodeURIComponent(params.folderSlug)}`
					: loaded.canonicalPath;
		const artwork = isPost
			? getShareImageUrl(loaded.image, pageOrigin)
			: undefined;
		// Catalogs have no content warning information for their covers.
		const image = artwork || profileImage;
		return {
			title,
			description,
			pathname: canonical,
			type: isPost ? ("article" as const) : ("website" as const),
			image,
			isProfileCard: !!image && !artwork,
			imageAlt: artwork ? title : profileImage ? creator : undefined,
			keywords: loaded.keywords,
			structuredData: {
				"@context": "https://schema.org",
				"@type": isPost ? "VisualArtwork" : "CollectionPage",
				url: getLocalizedUrl(canonical, locale),
				name: work || title,
				description,
				inLanguage: locale,
				...(person && { creator: person }),
				...(artwork && { image: artwork }),
				...(loaded.keywords && { keywords: loaded.keywords }),
			},
		};
	}

	if (tab !== "portfolio") {
		const key = tab === "commissions" && params.postId ? "commission" : tab;
		const known = [
			"commissions",
			"commission",
			"characters",
			"reviews",
		].includes(key);
		return {
			title: known
				? t(`seo.${key}.title`, { username })
				: t("error_pages.not_found.title"),
			description: known
				? t(`seo.${key}.description`, { username })
				: t("error_pages.not_found.description"),
			pathname,
			noIndex: !known || params.postId === "new",
			image: known ? profileImage : undefined,
			isProfileCard: known && !!profileImage,
			imageAlt: known ? creator : undefined,
		};
	}

	const title = isArtist ? t("seo.portfolio.title", { creator }) : creator;
	const description =
		seoText(user?.bio) ||
		t(isArtist ? "seo.portfolio.description" : "seo.profile.description", {
			creator,
			username,
		});
	return {
		title,
		description,
		pathname: profilePath,
		type: "profile" as const,
		image: profileImage,
		imageAlt: creator,
		isProfileCard: !!profileImage,
		structuredData: person
			? {
					"@context": "https://schema.org",
					"@type": "ProfilePage",
					url: person.url,
					inLanguage: locale,
					name: title,
					description,
					mainEntity: person,
				}
			: undefined,
	};
}

/** One head owner prevents parent/child routes from publishing conflicting canonicals. */
export function getRouteSeo(matches: readonly SeoMatch[], pageOrigin?: string) {
	const leaf = matches.at(-1);
	const params = leaf?.params ?? {};
	const locale = resolveLocale(params.locale);
	const t = i18n.getFixedT(locale);

	const failed = matches.find(
		(match) =>
			match.status === "error" ||
			match.status === "notFound" ||
			match.globalNotFound ||
			match._notFound,
	);
	if (failed) {
		const issue = getPageError(
			failed.status === "error" ? failed.error : { status: 404 },
		);
		const missingProfile =
			issue.kind === "not_found" &&
			failed.error &&
			typeof failed.error === "object" &&
			"data" in failed.error &&
			getMissingProfileUsername(failed.error.data);
		const kind = missingProfile ? "profile_not_found" : issue.kind;
		const path = leaf?.pathname ?? "/";
		return {
			meta: seo({
				title: t(`error_pages.${kind}.title`),
				description: t(`error_pages.${kind}.description`),
				pathname: path,
				locale,
				noIndex: true,
			}),
			links: getSeoLinks(path, locale),
		};
	}
	if (
		leaf &&
		(leaf.routeId.startsWith(profileRoute) ||
			leaf.routeId === "/{-$locale}/_main/post/$postId")
	) {
		const profile = matches.find((match) => match.routeId === profileRoute)
			?.loaderData as { user?: ProfileSeoUser } | undefined;
		const page = profileHead(leaf, profile?.user, locale, pageOrigin);
		return {
			meta: seo({ ...page, locale }),
			links: getSeoLinks(page.pathname, locale),
		};
	}

	const recipe = ROUTE_SEO[leaf?.routeId as keyof typeof ROUTE_SEO];
	const key = recipe?.key ?? "defaults";
	const values = { category: seoText(params.slug?.replace(/[-_]+/g, " "), 60) };
	const path = leaf?.pathname ?? "/";
	return {
		meta: seo({
			title: t(`seo.${key}.title`, values),
			description: t(`seo.${key}.description`, values),
			pathname: path,
			locale,
			noIndex: Boolean(recipe && "private" in recipe && recipe.private),
			keywords: key === "shop" ? t("seo.shop.keywords") : undefined,
		}),
		links: getSeoLinks(path, locale),
	};
}
