import { IconHeart } from "@central-icons-react/round-filled-radius-3-stroke-2/IconHeart";
import { IconNewspaper5 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconNewspaper5";
import { cookieSettingsEvent } from "@/lib/site-preferences";
import { IconArrowUpRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowUpRight";
import { Link } from "@tanstack/react-router";
import { Trans, useTranslation } from "react-i18next";
import { SolidLogo } from "@/components/icons/assets/logo/logo";
import { Elevated } from "@/lib/elevated";
import { getLocaleParam, localizePath } from "@/lib/i18n";
import { officialLinks } from "@/lib/trusted-links";
import { cn } from "@/lib/utils";
import { ProfileMention } from "./profile/bio/profile-mention";

const communityLinks = [
	{ label: "footer.links.discord", href: officialLinks.discord },
	{
		label: "footer.links.telegram_group",
		href: officialLinks.telegramCommunity,
	},
	{ label: "footer.links.telegram_news", href: officialLinks.telegramNews },
];

const focusRing =
	"rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
const navLink = cn(
	focusRing,
	"flex w-fit min-h-10 items-center gap-1.5 text-sm text-foreground/75 underline-offset-4 transition-colors hover:text-foreground hover:underline sm:min-h-8",
);

export default function Footer() {
	const { t, i18n } = useTranslation();
	const locale = getLocaleParam(i18n.language);
	const params = { locale };

	return (
		<Elevated asChild shadowLevel={0}>
			<footer
				data-slot="site-footer"
				className="mt-4 px-4 max-lg:border-t max-lg:border-border max-lg:shadow-none sm:px-8 lg:mx-4 lg:mt-6 lg:mb-5 lg:rounded-3xl lg:px-10"
			>
				<div className="grid grid-cols-2 gap-x-4 gap-y-7 py-7 sm:grid-cols-[2fr_1fr_1fr] sm:gap-8 sm:py-9 lg:gap-12">
					<div className="col-span-2 sm:col-span-1">
						<Link
							to="/{-$locale}"
							params={params}
							aria-label={`${t("meta.app_name")} · ${t("footer.links.home")}`}
							className={cn(
								focusRing,
								"flex w-fit items-center gap-2.5 text-foreground",
							)}
						>
							<SolidLogo
								size={56}
								className="h-12 w-9 sm:h-14 sm:w-10"
								aria-hidden="true"
							/>
							<span className="text-xl font-bold leading-none tracking-tight sm:text-2xl">
								{t("meta.app_name")}
							</span>
						</Link>
						<div className="mt-3 space-y-0.5 text-[0.8125rem] leading-5 text-foreground/75">
							<p>
								<Trans
									i18nKey="footer.credits.made_by"
									components={{
										heart: (
											<IconHeart
												aria-hidden={false}
												aria-label={t("footer.credits.love")}
												className="inline-block size-3.5 align-[-0.125em] text-rose-600 dark:text-rose-400"
											/>
										),
										studio: (
											<strong className="font-semibold text-foreground" />
										),
									}}
								/>
							</p>
							<p>
								<Trans
									i18nKey="footer.credits.designed_by"
									components={{
										designer: (
											<ProfileMention
												username="ki"
												href={localizePath("/user/ki", i18n.language)}
												className={cn(
													focusRing,
													"font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-current",
												)}
											/>
										),
									}}
								/>
							</p>
						</div>
					</div>

					<nav aria-label={t("footer.sections.explore")}>
						<h2 className="mb-1.5 text-sm font-semibold text-foreground">
							{t("footer.sections.explore")}
						</h2>
						<ul>
							<li>
								<Link
									to="/{-$locale}/release-notes"
									params={params}
									className={navLink}
								>
									<IconNewspaper5 aria-hidden="true" className="size-4" />
									{t("footer.links.release-notes")}
								</Link>
							</li>
						</ul>
					</nav>
					<nav aria-label={t("footer.sections.community")}>
						<h2 className="mb-1.5 text-sm font-semibold text-foreground">
							{t("footer.sections.community")}
						</h2>
						<ul>
							{communityLinks.map(({ label, href }) => (
								<li key={href}>
									<a
										href={href}
										target="_blank"
										rel="noopener noreferrer"
										className={navLink}
									>
										<span className="icon-row-3.5 inline-flex gap-1.5">
											{t(label)}
											<IconArrowUpRight
												aria-hidden="true"
												className="size-3.5"
											/>
										</span>
									</a>
								</li>
							))}
						</ul>
					</nav>
				</div>
				<div className="flex flex-col gap-1 border-t border-border py-3 text-xs text-foreground/70 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
					<p className="py-1">
						© {new Date().getFullYear()} {t("meta.app_name")}.{" "}
						{t("footer.copyright.rights")}.
					</p>
					<div className="flex flex-wrap gap-x-5">
						<Link
							to="/{-$locale}/privacy"
							params={params}
							className={cn(navLink, "min-h-8 text-xs")}
						>
							{t("footer.links.privacy")}
						</Link>
						<button
							type="button"
							className={cn(navLink, "min-h-8 cursor-pointer text-xs")}
							onClick={() => window.dispatchEvent(new Event(cookieSettingsEvent))}
						>
							{t("siteNotices.settings")}
						</button>
						<Link
							to="/{-$locale}/tos"
							params={params}
							className={cn(navLink, "min-h-8 text-xs")}
						>
							{t("footer.links.terms")}
						</Link>
					</div>
				</div>
			</footer>
		</Elevated>
	);
}
