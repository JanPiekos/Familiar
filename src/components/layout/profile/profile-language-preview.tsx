import { languageFlag } from "@/lib/language-flag";
import {
	dateFormatter,
	listFormatter,
	languageNamesFor,
} from "@/lib/formatters";
import { useEffect, useMemo, useState } from "react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { IconClock3OClock } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconClock3OClock";
import { IconTranslate } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTranslate";
import { IconUser } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUser";
import { LanguageFlag } from "@/components/ui/language-flag";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { SpokenLanguage, TUserProfile } from "@/types/user";

import { validZone } from "@/schemas/user/profile";
const MAX_SPOKEN_LANGUAGES = 5;
type ProfileLanguage = SpokenLanguage & { code?: string; flag?: string };
function LocalTime({ locale, timeZone }: { locale: string; timeZone: string }) {
	const [now, setNow] = useState<number | null>(null);
	const formatter = useMemo(
		() =>
			dateFormatter(locale, {
				timeZone,
				hour: "2-digit",
				minute: "2-digit",
				timeZoneName: "short",
			}),
		[locale, timeZone],
	);
	// Reserve the longer summer zone label (e.g. CEST) even before the first tick.
	const widthSample = formatter.format(Date.UTC(2024, 6, 1, 10, 0));

	useEffect(() => {
		let timer: ReturnType<typeof setTimeout>;
		function tick() {
			const timestamp = Date.now();
			setNow(timestamp);
			timer = setTimeout(tick, 60_000 - (timestamp % 60_000));
		}
		tick();
		return () => clearTimeout(timer);
	}, []);

	return (
		<span className="inline-grid whitespace-nowrap font-mono font-medium lining-nums tabular-nums">
			<span aria-hidden="true" className="invisible [grid-area:1/1]">
				{widthSample}
			</span>
			<span className="[grid-area:1/1]">
				{now === null ? "" : formatter.format(now)}
			</span>
		</span>
	);
}

function useProfileLanguages(languages: readonly ProfileLanguage[]) {
	const { t, i18n } = useTranslation();
	const locale = i18n.resolvedLanguage || i18n.language;
	const languageNames = languageNamesFor(locale);

	return languages
		.slice(0, MAX_SPOKEN_LANGUAGES)
		.flatMap(({ locale, experience, code, flag }) => {
			try {
				const tag = new Intl.Locale(locale);
				return [
					{
						locale,
						code:
							code ??
							(tag.language === "cs" ? "CZ" : tag.language.toUpperCase()),
						flag: flag ?? languageFlag(locale),
						name: languageNames.of(locale) ?? locale,
						level: t(`components.profile.languages.levels.${experience}`),
					},
				];
			} catch {
				return [];
			}
		});
}

function ProfileInfoTooltip({
	title,
	detail,
	children,
}: {
	title: string;
	detail: string;
	children: ReactElement;
}) {
	return (
		<Tooltip delayDuration={150}>
			<TooltipTrigger
				asChild
				tabIndex={0}
				className="inline-flex shrink-0 cursor-default items-center gap-1.5 whitespace-nowrap rounded-xs text-xs font-medium text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>svg]:size-4 [&>svg]:shrink-0"
			>
				{children}
			</TooltipTrigger>
			<TooltipContent
				variant="popover"
				side="top"
				align="center"
				collisionPadding={8}
			>
				<strong className="block font-semibold">{title}</strong>
				<span className="block text-xs text-muted-foreground">{detail}</span>
			</TooltipContent>
		</Tooltip>
	);
}

export function ProfilePronounsSummary({ user }: { user: TUserProfile }) {
	const { t } = useTranslation();
	const pronouns = user.pronouns?.trim();
	if (!pronouns) return null;

	const title = t("components.profile.info.pronouns");
	return (
		<ProfileInfoTooltip title={title} detail={pronouns}>
			<span role="group" aria-label={title} className="max-w-full">
				<IconUser aria-hidden="true" />
				<span className="truncate">{pronouns}</span>
			</span>
		</ProfileInfoTooltip>
	);
}

export function ProfileLocalTimeSummary({
	timeZone,
}: {
	timeZone?: string | null;
} = {}) {
	const { t, i18n } = useTranslation();
	if (!timeZone || !validZone(timeZone)) return null;
	const title = t("components.profile.info.local_time");
	return (
		<ProfileInfoTooltip title={title} detail={timeZone}>
			<figure aria-label={title}>
				<IconClock3OClock aria-hidden="true" className="me-0.5" />
				<LocalTime
					timeZone={timeZone}
					locale={i18n.resolvedLanguage || i18n.language}
				/>
			</figure>
		</ProfileInfoTooltip>
	);
}

type PreviewLanguagesProps = { languages?: readonly ProfileLanguage[] };

export function ProfileLanguageSummary({
	languages = [],
}: PreviewLanguagesProps) {
	const { t, i18n } = useTranslation();
	const spokenLanguages = useProfileLanguages(languages);
	if (!spokenLanguages.length) return null;
	const title = t("components.profile.details.languages");

	return (
		<section
			aria-label={title}
			className="icon-row-4 flex min-w-0 max-w-full gap-2 text-xs"
		>
			<ProfileInfoTooltip
				title={title}
				detail={listFormatter(i18n.resolvedLanguage || i18n.language).format(
					spokenLanguages.map(({ name }) => name),
				)}
			>
				<span role="img" aria-label={title} className="row-icon">
					<IconTranslate aria-hidden="true" />
				</span>
			</ProfileInfoTooltip>
			<ul
				aria-label={title}
				className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5"
			>
				{spokenLanguages.map(({ locale: tag, code, name, level, flag }) => (
					<li key={tag} className="flex">
						<ProfileInfoTooltip title={name} detail={level}>
							<span role="img" aria-label={`${code}, ${name}, ${level}`}>
								{flag && <LanguageFlag flag={flag} />}
								{code}
							</span>
						</ProfileInfoTooltip>
					</li>
				))}
			</ul>
		</section>
	);
}

export function ProfileLanguagePreview({
	languages = [],
	timeZone,
}: PreviewLanguagesProps & { timeZone?: string | null }) {
	const { t, i18n } = useTranslation();
	const spokenLanguages = useProfileLanguages(languages);
	const hasZone = timeZone && validZone(timeZone);
	if (!hasZone && !spokenLanguages.length) return null;
	return (
		<div
			className={`grid gap-4 rounded-2xl bg-primary/5 p-4 ${hasZone && spokenLanguages.length ? "min-[30rem]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] min-[30rem]:gap-5" : ""}`}
		>
			{hasZone && (
				<section
					aria-label={t("settings.language.time_zone.label")}
					className="grid gap-2 min-[23rem]:flex min-[23rem]:flex-wrap min-[23rem]:items-center min-[23rem]:justify-between min-[30rem]:block"
				>
					<h4 className="icon-row-4 flex gap-2 text-sm font-semibold">
						<IconClock3OClock
							aria-hidden="true"
							className="size-4 text-foreground/70"
						/>
						{t("settings.language.time_zone.label")}
					</h4>
					<div className="grid gap-1 text-sm min-[23rem]:max-[30rem]:text-end min-[30rem]:mt-3 min-[30rem]:text-base">
						<LocalTime
							timeZone={timeZone}
							locale={i18n.resolvedLanguage || i18n.language}
						/>
						<span className="break-words text-xs text-foreground/70">
							{timeZone}
						</span>
					</div>
				</section>
			)}
			{spokenLanguages.length > 0 && (
				<section
					aria-label={t("components.profile.details.languages")}
					className={
						hasZone
							? "border-t border-primary/10 pt-4 min-[30rem]:border-s min-[30rem]:border-t-0 min-[30rem]:ps-5 min-[30rem]:pt-0"
							: ""
					}
				>
					<h4 className="icon-row-4 flex gap-2 text-sm font-semibold">
						<IconTranslate
							aria-hidden="true"
							className="size-4 text-foreground/70"
						/>
						{t("components.profile.details.languages")}
					</h4>
					<dl className="mt-3 space-y-2 text-sm">
						{spokenLanguages.map(({ locale: tag, flag, name, level }) => (
							<div key={tag} className="flex items-start justify-between gap-2">
								<dt className="icon-row-4 flex gap-2">
									{flag && <LanguageFlag flag={flag} />}
									{name}
								</dt>
								<dd className="text-end text-foreground/70">{level}</dd>
							</div>
						))}
					</dl>
				</section>
			)}
		</div>
	);
}
