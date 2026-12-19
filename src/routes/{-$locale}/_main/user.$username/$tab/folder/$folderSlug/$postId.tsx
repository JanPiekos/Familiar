import { hasArtistPortfolio } from "@/components/layout/profile/feed/artist-portfolio";
import {
	createFileRoute,
	useLocation,
	useNavigate,
	useRouter,
} from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
	PortfolioPostModal,
	PortfolioPostPage,
} from "@/components/layout/modal/portfolio-post";
import { PortfolioUnavailable } from "@/components/layout/profile/feed/portfolio-unavailable";
import { useIsMobile } from "@/hooks/ui/use-mobile";
import { useUserByUsername } from "@/hooks/user/use-user";
import { loadPostSeo } from "@/lib/content-seo";
import type { TUserProfile } from "@/types/user";
import { FolderContent } from "./index";

export const Route = createFileRoute(
	"/{-$locale}/_main/user/$username/$tab/folder/$folderSlug/$postId",
)({
	loader: ({ params, context }) => loadPostSeo(context.queryClient, params),

	component: RouteComponent,
});

function RouteComponent() {
	const { locale, username, tab, folderSlug, postId } = Route.useParams();
	const navigate = useNavigate();
	const { user } = useUserByUsername(username);
	const isMobile = useIsMobile();
	const location = useLocation();

	const isModal = location.state.isModal;

	if (!user) {
		return null;
	}

	if (tab === "portfolio" && !hasArtistPortfolio(user)) {
		return <PortfolioUnavailable />;
	}

	return (
		<PostContent
			locale={locale}
			user={user}
			tab={tab}
			folderSlug={folderSlug}
			postId={postId}
			navigate={navigate}
			isMobile={isMobile}
			isModal={isModal}
		/>
	);
}

function PostContent({
	locale,
	user,
	tab,
	folderSlug,
	postId,
	navigate,
	isMobile,
	isModal,
}: {
	locale?: string;
	user: TUserProfile;
	tab: string;
	folderSlug: string;
	postId: string;
	navigate: ReturnType<typeof useNavigate>;
	isMobile: boolean;
	isModal?: boolean;
}) {
	const { t } = useTranslation();
	const router = useRouter();
	const handleClose = () => {
		navigate({
			to: "/{-$locale}/user/$username/$tab/folder/$folderSlug",
			params: { locale, username: user.username, tab, folderSlug },
			replace: true,
			resetScroll: isMobile || !isModal,
		});
	};

	if (isMobile || !isModal) {
		const content = (
			<>
				<PortfolioPostPage
					postId={postId}
					username={user.username}
					onBack={isModal !== undefined && router.history.canGoBack() ? () => router.history.back() : handleClose}
					onDeleted={handleClose}
				/>
				{!isMobile && (
					<div className="mx-auto w-full max-w-360 md:px-4 lg:px-6 mb-12 border-t pt-8">
						<h2 className="text-xl font-semibold mb-6">
							{t("ui.more_from", "More from")} {user.username}{" "}
							{t("ui.in_folder", "in folder")}
						</h2>
						<FolderContent user={user} tab={tab} folderSlug={folderSlug} />
					</div>
				)}
			</>
		);

		return content;
	}

	return (
		<>
			<FolderContent user={user} tab={tab} folderSlug={folderSlug} />
			<PortfolioPostModal
				postId={postId}
				username={user.username}
				open={true}
				onOpenChange={(open) => {
					if (!open) handleClose();
				}}
			/>
		</>
	);
}
