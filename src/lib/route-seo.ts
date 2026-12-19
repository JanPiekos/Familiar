import i18n, { resolveLocale } from "@/lib/i18n";
import { getMissingProfileUsername, getPageError } from "@/lib/page-error";
import { getProfileShareImageUrl, getSeoLinks, seo } from "@/lib/seo";
import type { Meta } from "@/types/seo";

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
	"/{-$locale}/_main/auth/reset-password": { key: "reset_password", private: true },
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
export type PageSeoData = Partial<Meta> & { canonicalPath?: string };
type ProfileSeoUser = {
	username?: string;
	bio?: string | null;
};

export function seoText(value?: string | null, limit = 160) {
	const text =
		value
			?.replace(/<[^>]*>/g, " ")
			.replace(/\s+/g, " ")
			.trim() ?? "";
	const characters = Array.from(text);
	return characters.length > limit
		? `${characters.slice(0, limit - 1).join("")}…`
		: text;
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
	const recipe = ROUTE_SEO[leaf?.routeId as keyof typeof ROUTE_SEO];
	let key = recipe?.key ?? "defaults";
	const username = params.username ?? "";
	const profile = matches.find(
		(match) => match.routeId === "/{-$locale}/_main/user/$username",
	)?.loaderData as { user?: ProfileSeoUser } | undefined;
	const user = profile?.user;
	const isProfile = leaf?.routeId === "/{-$locale}/_main/user/$username";
	const isTab = leaf?.routeId === "/{-$locale}/_main/user/$username/$tab";
	if (isTab)
		key = [
			"portfolio",
			"commissions",
			"characters",
			"reviews",
			"liked",
		].includes(params.tab ?? "")
			? (params.tab ?? "profile")
			: "profile";
	if (params.postId && params.tab && params.tab !== "portfolio")
		key = "commission";
	const values = {
		username,
		category: seoText(params.slug?.replace(/[-_]+/g, " "), 60),
	};
	const loaded = (leaf?.loaderData as { seoMeta?: PageSeoData } | undefined)
		?.seoMeta;
	const path =
		loaded?.canonicalPath ??
		(isProfile
			? `/user/${encodeURIComponent(username)}/portfolio`
			: (leaf?.pathname ?? "/"));
	const title = loaded?.title || t(`seo.${key}.title`, values);
	const description =
		loaded?.description ||
		((isProfile || (isTab && key === "portfolio")) && seoText(user?.bio)) ||
		t(`seo.${key}.description`, values);
	const profileImage =
		user && username && (isProfile || isTab)
			? getProfileShareImageUrl(user.username || username, pageOrigin)
			: undefined;
	const noIndex =
		(recipe && "private" in recipe && recipe.private) ||
		params.tab === "liked" ||
		params.tab === "bookmarks" ||
		params.tab === "saved" ||
		loaded?.noIndex;
	return {
		meta: seo({
			title,
			description,
			pathname: path,
			locale,
			image: loaded?.image || profileImage,
			isProfileCard: Boolean(profileImage && !loaded?.image),
			imageAlt:
				loaded?.imageAlt ||
				(profileImage ? t("seo.profile.title", { username }) : undefined),
			type: loaded?.type || (isProfile || isTab ? "profile" : "website"),
			noIndex: Boolean(noIndex),
			keywords: key === "shop" ? t("seo.shop.keywords") : undefined,
		}),
		links: getSeoLinks(path, locale),
	};
}
