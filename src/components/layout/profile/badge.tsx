import { memo } from "react";
import { useTranslation } from "react-i18next";
import { IconCrown } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCrown";
import { IconSubscriptionTick2 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconSubscriptionTick2";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { TUserProfile } from "@/types/user";
import { ProfileDetailsContent } from "./profile-details";

const ProfileBadge = memo(function ProfileBadge({
	user,
}: {
	user: TUserProfile;
}) {
	const { t } = useTranslation();
	const badges = [
		user.isVerified
			? {
					label: t("components.profile.badges.verified", "Verified"),
					icon: IconSubscriptionTick2,
					className: "text-sky-700 dark:text-sky-300",
				}
			: null,
		user.isPremium
			? {
					label: t("components.profile.badges.supporter", "Supporter"),
					icon: IconCrown,
					className: "text-amber-500",
				}
			: null,
	].filter((badge) => badge !== null);

	if (badges.length === 0) return null;

	return (
		<Dialog>
			<div className="flex items-center gap-1">
				<TooltipProvider>
					{badges.map((badge) => {
						const Icon = badge.icon;

						return (
							<Tooltip key={badge.label}>
								<TooltipTrigger asChild>
									<DialogTrigger aria-label={badge.label} className="outline-none">
										<Icon className={`size-[1.25em] ${badge.className}`} />
									</DialogTrigger>
								</TooltipTrigger>
								<TooltipContent side="bottom">{badge.label}</TooltipContent>
							</Tooltip>
						);
					})}
				</TooltipProvider>
			</div>
			<ProfileDetailsContent user={user} />
		</Dialog>
	);
});

export { ProfileBadge };
