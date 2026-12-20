import { dateFormatter } from "@/lib/formatters";
import { IconCalendarDays } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCalendarDays";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { useProfileBadges } from "@/hooks/user/use-profile-badges";
import { getUserAccentStylesFromHex } from "@/lib/colors";
import type { ProfileBadgeId } from "@/lib/profile-badges";
import { cn } from "@/lib/utils";
import type { TUserProfile } from "@/types/user";
import UserAvatar from "./avatar";
import { ProfileBadgeCollectionPreview } from "./badge-collection";
import { BadgeNameMarks } from "./badge-showcase";
import { ProfileBio } from "./bio";
import { ProfilePaymentMethods } from "./payment-methods";
import { ProfileCardDialog } from "./profile-card-dialog";
import {
	ProfileLanguagePreview,
	ProfilePronounsSummary,
} from "./profile-language-preview";
import { ProfileThought } from "./profile-thought";
import { ProfileSocials } from "./socials";

export const ProfileDetailsContent = memo(function ProfileDetailsContent({
	user,
}: {
	user: TUserProfile;
}) {
	const { t } = useTranslation();
	const { selected, collection } = useProfileBadges(user);
	return (
		<ProfileCardDialog
			title={t("components.profile.info.about_me")}
			name={user.displayName || user.username}
		>
			<ProfileCardBody
				user={user}
				selected={selected}
				collection={collection}
			/>
		</ProfileCardDialog>
	);
});

const EMPTY_BADGES: ProfileBadgeId[] = [];

export function ProfileCardBody({
	user,
	selected,
	collection = EMPTY_BADGES,
	preview,
}: {
	user: TUserProfile;
	selected: ProfileBadgeId[];
	collection?: ProfileBadgeId[];
	preview?: { thought: string };
}) {
	const { t, i18n } = useTranslation();
	const { coverBgStyle } = getUserAccentStylesFromHex(user.accentColor);
	const name = user.displayName || user.username;
	const joinDate = formatJoinDate(
		user.createdAt,
		i18n.resolvedLanguage || i18n.language || "en",
	);

	const joined = joinDate && (
		<p
			className={cn(
				"icon-row-4 flex gap-1.5 text-xs text-foreground/70",
				preview?.thought ? "sm:ms-auto" : "pt-1",
			)}
		>
			<IconCalendarDays aria-hidden="true" className="size-4" />
			<span>
				{t("components.profile.details.joined")} {joinDate}
			</span>
		</p>
	);
	return (
		<>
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
						{preview?.thought ? (
							<div className="profile-thought-preview relative min-w-0 flex-1 self-stretch">
								<ProfileThought
									user={user}
									text={preview.thought}
									compactOnScroll={false}
								/>
							</div>
						) : (
							joined
						)}
					</div>
					<div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1">
						<h3 className="text-2xl leading-tight font-semibold [overflow-wrap:anywhere]">
							{name}
						</h3>
						<BadgeNameMarks ids={selected} compact />
					</div>
					<div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-foreground/70 [overflow-wrap:anywhere]">
						<span>@{user.username}</span>
						<ProfilePronounsSummary user={user} />
						{preview?.thought && joined}
					</div>
				</div>
			</header>
			<div className="flex flex-col gap-5 p-5 empty:pt-0 sm:gap-6 sm:p-6">
				{user.bio?.trim() && (
					<section aria-label={t("components.profile.details.bio")}>
						<ProfileBio
							user={user}
							className="text-sm leading-relaxed text-pretty text-foreground [overflow-wrap:anywhere] prose-headings:text-foreground prose-strong:text-foreground"
						/>
					</section>
				)}
				{Boolean(user.links?.length || user.socials?.length) && (
					<section
						aria-label={t("components.profile.details.links")}
						className="empty:hidden"
					>
						<ProfileSocials
							links={user.links}
							socials={user.socials}
							showFavicons={!preview}
						/>
					</section>
				)}
				<ProfileLanguagePreview
					timeZone={user.timeZone}
					languages={user.spokenLanguages}
				/>
				{preview && <ProfilePaymentMethods methods={user.paymentLinks} grid />}
				{collection.length > 0 && (
					<ProfileBadgeCollectionPreview ids={collection} displayName={name} />
				)}
			</div>
		</>
	);
}

function formatJoinDate(value: TUserProfile["createdAt"], locale: string) {
	if (!value) return null;
	const date = new Date(value);
	return Number.isNaN(date.getTime())
		? null
		: dateFormatter(locale, { month: "long", year: "numeric" }).format(date);
}
