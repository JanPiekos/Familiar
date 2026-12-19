import { PROFILE_BADGE_CATALOG } from "./badge-catalog";
import { IconSubscriptionTick2 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconSubscriptionTick2";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { PROFILE_BADGE_LIMIT, type ProfileBadgeId } from "@/lib/profile-badges";
import { cn } from "@/lib/utils";

const badgeGlyphColor = "text-white dark:text-slate-950";

export function BadgeEmblem({
	id,
	className,
}: {
	id: ProfileBadgeId;
	className?: string;
}) {
	const badge = PROFILE_BADGE_CATALOG[id];
	let glyph: ReactElement | null = null;
	if ("icon" in badge) {
		const {
			icon: Icon,
			scale,
			centroid: [glyphX, glyphY],
		} = badge;
		const [centerX, centerY] =
			"opticalCenter" in badge ? badge.opticalCenter : [12, 12];
		const x = centerX - glyphX * scale;
		const y = centerY - glyphY * scale;
		glyph = (
			<g transform={`translate(${x} ${y}) scale(${scale})`}>
				<Icon className={cn("size-full", badgeGlyphColor)} />
			</g>
		);
	}
	return (
		<svg
			viewBox="0 0 24 24"
			aria-hidden="true"
			className={cn("inline-block size-8 shrink-0", badge.color, className)}
		>
			{/* Tick 2 has a check-shaped cutout. Only Verified gives it a contrasting fill. */}
			<circle
				cx="12"
				cy="12"
				r="6"
				fill="currentColor"
				className={id === "verified" ? badgeGlyphColor : undefined}
			/>
			<IconSubscriptionTick2 mode="raw" className="size-full" />
			{glyph}
		</svg>
	);
}

export function useBadgeLabel(id: ProfileBadgeId) {
	const { t } = useTranslation();
	return t(
		`profile_badges.catalog.${id}.label`,
		PROFILE_BADGE_CATALOG[id].label,
	);
}

export function BadgeTooltip({
	id,
	children,
}: {
	id: ProfileBadgeId;
	children: ReactElement;
}) {
	const { t } = useTranslation();
	const label = useBadgeLabel(id);
	return (
		<Tooltip delayDuration={150}>
			<TooltipTrigger asChild>{children}</TooltipTrigger>
			<TooltipContent
				side="top"
				variant="popover"
				collisionPadding={8}
				className="w-max max-w-[min(15rem,calc(100vw-2rem))] whitespace-normal text-pretty min-[28rem]:max-w-[26rem]"
			>
				<p className="font-semibold">{label}</p>
				<p className="mt-1 leading-relaxed text-muted-foreground">
					{t(
						`profile_badges.catalog.${id}.detail`,
						PROFILE_BADGE_CATALOG[id].detail,
					)}
				</p>
			</TooltipContent>
		</Tooltip>
	);
}

export function BadgeNameMarks({
	ids,
	onClick,
	compact = false,
}: {
	ids: ProfileBadgeId[];
	onClick?: () => void;
	compact?: boolean;
}) {
	const { t } = useTranslation();
	if (!ids.length) return null;
	return (
		<span
			className="inline-flex shrink-0 items-center gap-1"
			aria-label={t("profile_badges.displayed", "Displayed badges")}
		>
			{ids.slice(0, PROFILE_BADGE_LIMIT).map((id) => {
				const badge = PROFILE_BADGE_CATALOG[id];
				const label = t(`profile_badges.catalog.${id}.label`, badge.label);
				const className = cn(
					"inline-flex items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring",
					compact ? "size-6.5" : "size-7.5",
				);
				const emblem = <BadgeEmblem id={id} className="size-full" />;
				return (
					<BadgeTooltip key={id} id={id}>
						{onClick ? (
							<button
								type="button"
								aria-label={label}
								data-badge-id={id}
								onClick={onClick}
								className={className}
							>
								{emblem}
							</button>
						) : (
							<span
								tabIndex={0}
								role="img"
								aria-label={label}
								data-badge-id={id}
								className={className}
							>
								{emblem}
							</span>
						)}
					</BadgeTooltip>
				);
			})}
		</span>
	);
}

export function BadgeShowcase({ ids }: { ids: ProfileBadgeId[] }) {
	const { t } = useTranslation();
	if (!ids.length) return null;
	return (
		<ul
			className="m-0! grid list-none! grid-cols-1 gap-3 p-0! min-[420px]:grid-cols-2"
			aria-label={t("profile_badges.collection", "All badges")}
		>
			{ids.map((id) => (
				<li key={id} className="m-0! min-w-0 p-0!">
					<BadgeTooltip id={id}>
						<div
							tabIndex={0}
							role="img"
							aria-label={t(
								`profile_badges.catalog.${id}.label`,
								PROFILE_BADGE_CATALOG[id].label,
							)}
							data-badge-id={id}
							className="icon-row-10 flex h-full min-h-16 gap-3 text-sm leading-5 rounded-full border border-border bg-card py-2 pr-5 pl-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
						>
							<BadgeEmblem id={id} className="size-10" />
							<div className="row-copy min-w-0 [overflow-wrap:anywhere]">
								<p className="text-sm leading-5 font-semibold text-foreground">
									{t(
										`profile_badges.catalog.${id}.label`,
										PROFILE_BADGE_CATALOG[id].label,
									)}
								</p>
								<p className="mt-1 text-xs leading-4.5 text-muted-foreground">
									{t(
										`profile_badges.catalog.${id}.description`,
										PROFILE_BADGE_CATALOG[id].description,
									)}
								</p>
							</div>
						</div>
					</BadgeTooltip>
				</li>
			))}
		</ul>
	);
}
