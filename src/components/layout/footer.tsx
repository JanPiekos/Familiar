import { IconHeart } from "@central-icons-react/round-filled-radius-3-stroke-2/IconHeart";
import { IconArrowUpRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowUpRight";
import { Link } from "@tanstack/react-router";
import { Trans, useTranslation } from "react-i18next";
import { SolidLogo } from "@/components/icons/assets/logo/logo";
import { Elevated } from "@/lib/elevated";
import { getLocaleParam } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const communityLinks = [
	{ label: "Discord", href: "https://discord.gg/DW8rqjmpPZ" },
	{ label: "Telegram", href: "https://t.me/familiar_art" },
];

const focusRing =
	"rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
const navLink = cn(
	focusRing,
	"inline-flex min-h-9 items-center gap-1.5 text-sm text-foreground/75 transition-colors hover:text-foreground hover:underline underline-offset-4",
);

export default function Footer() {
	const { t, i18n } = useTranslation();
	const locale = getLocaleParam(i18n.language);
	const params = { locale };

	return (
		<Elevated asChild shadowLevel={0}>
			<footer className="mx-4 mt-4 mb-5 rounded-3xl px-5 sm:px-8 lg:mt-6 lg:px-10">
				<div className="grid grid-cols-2 gap-x-4 gap-y-7 py-7 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-10 sm:py-9 lg:gap-20">
					<div className="col-span-2 sm:col-span-1">
						<Link
							to="/{-$locale}"
							params={params}
							aria-label={`${t("meta.app_name")} · ${t("footer.links.home")}`}
							className={cn(
								focusRing,
								"inline-flex items-center gap-2.5 text-foreground",
							)}
						>
							<SolidLogo size={36} className="h-9 w-7" aria-hidden="true" />
							<span className="text-[1.875rem] font-bold leading-none tracking-tight">
								{t("meta.app_name")}
							</span>
						</Link>
						<div className="mt-4 space-y-0.5 text-sm leading-6 text-foreground/75">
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
											<Link
												to="/{-$locale}/user/$username"
												params={{ locale, username: "kiro" }}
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
									{t("footer.links.release-notes")}
								</Link>
							</li>
							<li>
								<Link
									to="/{-$locale}/roadmap"
									params={params}
									className={navLink}
								>
									{t("footer.links.roadmap")}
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
										{label}
										<IconArrowUpRight aria-hidden="true" className="size-3.5" />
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
