import { hasArtistPortfolio } from "@/components/layout/profile/feed/artist-portfolio";
import { IconReceiptBill } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconReceiptBill";
import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { EmptyPage } from "@/components/layout/empty-page";
import { ErrorPage } from "@/components/layout/error-page";
import { ProfileBookmarks } from "@/components/layout/profile/feed/bookmarks";
import { ProfileCharacters } from "@/components/layout/profile/feed/characters";
import { ProfilePortfolio } from "@/components/layout/profile/feed/portfolio";
import { PortfolioUnavailable } from "@/components/layout/profile/feed/portfolio-unavailable";
import { TabContentSkeleton } from "@/components/layout/profile/profile";
import { useIsMobile } from "@/hooks/ui/use-mobile";
import { useProfileContent } from "@/hooks/user/use-profile-content";
import { useUserByUsername } from "@/hooks/user/use-user";
import { readPortfolioSearch } from "@/lib/portfolio-search";
import type { TUserProfile } from "@/types/user";
import { DefaultProfileTabContent } from "../user.$username";

export const Route = createFileRoute("/{-$locale}/_main/user/$username/$tab")({
	validateSearch: readPortfolioSearch,
	component: RouteComponent,
});

function RouteComponent() {
	const { username, tab } = Route.useParams();
	const location = useLocation();
	const { user } = useUserByUsername(username);
	const isMobile = useIsMobile();

	if (tab === "bookmarks" || tab === "saved") {
		return user ? (
			<ProfileBookmarks
				key={user.userId}
				profileId={user.userId}
				username={username}
			/>
		) : (
			<TabContentSkeleton tab="bookmarks" />
		);
	}

	const isFolderRoute = location.pathname.includes("/folder/");

	// Determine if we are currently viewing a post directly under the portfolio tab
	const pathParts = location.pathname.split("/").filter(Boolean);
	const isPostRoute =
		tab === "portfolio" && pathParts[pathParts.length - 2] === "portfolio";

	const isModal =
		(location.state as { isModal?: boolean } | undefined)?.isModal === true;

	/**
	 * The nested folder route renders its own ProfilePortfolio.
	 * Do not render the main portfolio underneath it.
	 * Also hide the portfolio grid if we are viewing a specific post page directly (not via modal), or on mobile.
	 */
	if (isFolderRoute || (isPostRoute && (!isModal || isMobile))) {
		return <Outlet />;
	}

	if (!user) {
		return <TabContentSkeleton tab={tab} />;
	}

	return (
		<>
			<UserFeedContent user={user as TUserProfile} tab={tab} />
			<Outlet />
		</>
	);
}

export function UserFeedContent({
	user,
	tab,
}: {
	user: TUserProfile;
	tab: string;
}) {
	const { t } = useTranslation();
	const portfolioUnavailable = tab === "portfolio" && !hasArtistPortfolio(user);
	const {
		data: content,
		pagination,
		isPending,
		isError,
		error,
		refetch,
		isCurrentUser,
		createCatalog,
		isCreatingCatalog,
		createPost,
		isCreatingPost,
	} = useProfileContent(user.username, user.userId, tab, !portfolioUnavailable);

	if (portfolioUnavailable) {
		return <PortfolioUnavailable />;
	}

	if (isPending) {
		return <TabContentSkeleton tab={tab} />;
	}

	if (tab === "portfolio" && content?.hasPortfolio === false) {
		return <PortfolioUnavailable isArtist />;
	}

	if (isError && !content) {
		return <ErrorPage error={error} compact onRetry={() => refetch()} />;
	}

	switch (tab) {
		case "commissions":
			return <DefaultProfileTabContent username={user.username} />;

		case "portfolio":
			return (
				<ProfilePortfolio
					pagination={pagination}
					posts={content?.portfolioPosts ?? []}
					folders={content?.folders ?? []}
					username={user.username}
					canManageCatalogs={isCurrentUser}
					canCreatePosts={isCurrentUser}
					onCreateCatalog={createCatalog}
					isCreatingCatalog={isCreatingCatalog}
					onCreatePost={createPost}
					isCreatingPost={isCreatingPost}
				/>
			);

		case "characters":
			return <ProfileCharacters characters={content?.characters ?? []} />;

		case "shop":
			return (
				<div className="flex h-full flex-1 flex-col items-center justify-center">
					<EmptyPage
						icon={IconReceiptBill}
						title={t("ui.shop", "Shop")}
						description={t(
							"ui.shop_feature_is_coming_soon",
							"Shop feature is coming soon!",
						)}
					/>
				</div>
			);

		default:
			return (
				<div className="p-4 text-center text-muted-foreground">
					{t("ui.tab_not_found", "Tab not found")}
				</div>
			);
	}
}
