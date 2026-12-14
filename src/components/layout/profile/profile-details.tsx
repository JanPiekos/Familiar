import { memo } from "react";
import { useTranslation } from "react-i18next";
import { IconCalendarDays } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCalendarDays";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { Button } from "@/components/ui/button";
import {
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import type { TUserProfile } from "@/types/user";
import { getUserAccentStylesFromHex } from "@/lib/colors";
import UserAvatar from "./avatar";
import { ProfileBio } from "./bio";
import { KI_PROFILE_ID } from "@/lib/profile-preview";
import { ProfileSocials } from "./socials";
import {
	ProfileLanguagePreview,
	ProfilePronounsSummary,
} from "./profile-language-preview";
import { BadgeNameMarks } from "./badge-showcase";
import { ProfileBadgeCollectionPreview } from "./badge-collection";
import { useProfileBadges } from "@/hooks/user/use-profile-badges";

export const ProfileDetailsContent = memo(function ProfileDetailsContent({
	user,
}: {
	user: TUserProfile;
}) {
	const { t, i18n } = useTranslation();
	const { selected, collection } = useProfileBadges(user);
	const { coverBgStyle } = getUserAccentStylesFromHex(user.accentColor);
	const name = user.displayName || user.username;
	const createdAt = user.createdAt ? new Date(user.createdAt) : null;
	const joinDate =
		createdAt && !Number.isNaN(createdAt.getTime())
			? new Intl.DateTimeFormat(
					i18n.resolvedLanguage || i18n.language || "en",
					{ month: "long", year: "numeric" },
				).format(createdAt)
			: null;

	return (
		<DialogContent
			showCloseButton={false}
			className="block w-[calc(100%-2rem)] max-w-lg! overflow-hidden rounded-3xl bg-card p-0 text-foreground [color-scheme:light] dark:[color-scheme:dark]"
		>
			<DialogTitle className="sr-only">
				{t("components.profile.info.about_me")}
			</DialogTitle>
			<DialogDescription className="sr-only">
				{t("components.profile.details.description", { name })}
			</DialogDescription>
			<div className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain">
				<header>
					<div
						className="relative mx-1.5 mt-1.5 aspect-[4/1] overflow-hidden rounded-[calc(var(--radius-3xl)-0.375rem-1px)]"
						style={coverBgStyle}
					>
						{user.coverPath && (
							<img
								key={user.coverPath}
								src={user.coverPath}
								alt=""
								className="size-full object-cover"
								onError={(event) => {
									event.currentTarget.hidden = true;
								}}
							/>
						)}
						<DialogClose asChild>
							<Button
								type="button"
								variant="on-media"
								size="icon-lg"
								className="absolute end-2 top-2 pointer-coarse:size-10"
								aria-label={t("ui.close")}
							>
								<IconCrossMedium aria-hidden="true" />
							</Button>
						</DialogClose>
					</div>
					<div className="px-5 sm:px-6">
						<div className="flex items-center justify-between gap-3">
							<div className="-mt-10 flex shrink-0">
								<UserAvatar
									user={user}
									size="2xl"
									className="size-20 ring-4 ring-card"
								/>
							</div>
							{joinDate && (
								<p className="flex items-start gap-1.5 pt-1 text-xs text-foreground/70">
									<IconCalendarDays aria-hidden="true" className="size-4" />
									<span>
										{t("components.profile.details.joined")} {joinDate}
									</span>
								</p>
							)}
						</div>
						<div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
							<h3 className="text-2xl leading-tight font-semibold [overflow-wrap:anywhere]">
								{name}
							</h3>
							<BadgeNameMarks ids={selected} />
						</div>
						<div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-foreground/70 [overflow-wrap:anywhere]">
							<span>@{user.username}</span>
							<ProfilePronounsSummary user={user} />
						</div>
					</div>
				</header>
				<div className="space-y-4 px-5 pt-3 pb-5 sm:px-6 sm:pb-6">
					{user.bio?.trim() && (
						<section aria-label={t("components.profile.details.bio")}>
							<ProfileBio
								user={user}
								className="text-sm leading-relaxed text-pretty text-foreground [overflow-wrap:anywhere] prose-headings:text-foreground prose-strong:text-foreground"
							/>
						</section>
					)}
					{(user.socials ?? []).length > 0 && (
						<section
							aria-label={t("components.profile.details.links")}
							className="empty:hidden"
						>
							<ProfileSocials socials={user.socials ?? []} />
						</section>
					)}
					{user.userId === KI_PROFILE_ID && <ProfileLanguagePreview />}
					{collection.length > 0 && (
						<ProfileBadgeCollectionPreview
							ids={collection}
							displayName={name}
						/>
					)}
				</div>
			</div>
		</DialogContent>
	);
});
