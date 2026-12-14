import { IconUser } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUser";
import { useTranslation } from "react-i18next";

import { IconImages1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImages1";
import { EmptyPage } from "@/components/layout/empty-page";
import type { TUserProfile } from "@/types/user";
import { TRoles } from "@/types/user/roles";

export function hasArtistPortfolio(user: Pick<TUserProfile, "roles">) {
	return user.roles.includes(TRoles.Artist);
}

export function PortfolioUnavailable({
	isArtist = false,
}: {
	isArtist?: boolean;
}) {
	const { t } = useTranslation();

	return (
		<EmptyPage
			icon={isArtist ? IconImages1 : IconUser}
			title={
				isArtist
					? t("components.profile.portfolio.unavailable.title")
					: t("components.profile.portfolio.member.title")
			}
			description={
				isArtist
					? t("components.profile.portfolio.unavailable.description")
					: t("components.profile.portfolio.member.description")
			}
			className="min-h-80 px-6 py-12"
			iconContainerClassName="bg-surface-2"
			iconClassName="text-muted-foreground"
		/>
	);
}
