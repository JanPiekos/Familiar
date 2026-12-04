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

export const KI_PROFILE_ID = "675b7a6f-ee6f-4838-8f3e-9a0707851759";

const timeZone = "Europe/Warsaw";
const MAX_SPOKEN_LANGUAGES = 5;
type ProfileLanguage = SpokenLanguage & { code: string; flag: string };
const kiLanguages: readonly ProfileLanguage[] = [
	{ locale: "pl", experience: "native", code: "PL", flag: "🇵🇱" },
	{ locale: "en", experience: "fluent", code: "EN", flag: "🇺🇸" },
	{ locale: "cs", experience: "basic", code: "CZ", flag: "🇨🇿" },
];

function WarsawTime({ locale }: { locale: string }) {
	const [now, setNow] = useState<number | null>(null);
	const formatter = useMemo(
		() =>
			new Intl.DateTimeFormat(locale, {
				timeZone,
				hour: "2-digit",
				minute: "2-digit",
				timeZoneName: "short",
			}),
		[locale],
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
	const languageNames = new Intl.DisplayNames(locale, { type: "language" });

	return languages
		.slice(0, MAX_SPOKEN_LANGUAGES)
		.map(({ locale, experience, code, flag }) => ({
			code,
			flag,
			name: languageNames.of(locale) ?? code,
			level: t(`components.profile.languages.levels.${experience}`),
		}));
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
				className="inline-flex shrink-0 cursor-default items-center gap-1.5 whitespace-nowrap rounded-xs text-xs font-medium text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
				onPointerDown={(event) => {
					// Touch browsers can synthesize focus after a tap.
					if (event.pointerType === "touch") event.preventDefault();
				}}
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
	const pronouns =
		user.pronouns?.trim() || (user.userId === KI_PROFILE_ID ? "He/him" : null);
	if (!pronouns) return null;

	const title = t("components.profile.info.pronouns");
	return (
		<ProfileInfoTooltip title={title} detail={pronouns}>
			<span role="group" aria-label={title} className="max-w-full">
				<IconUser aria-hidden="true" className="size-4 shrink-0" />
				<span className="truncate">{pronouns}</span>
			</span>
		</ProfileInfoTooltip>
	);
}

export function ProfileLocalTimeSummary() {
	const { t, i18n } = useTranslation();
	const title = t("components.profile.info.local_time");
	return (
		<ProfileInfoTooltip title={title} detail={timeZone}>
			<figure aria-label={title}>
				<IconClock3OClock aria-hidden="true" className="me-0.5 size-[18px]" />
				<WarsawTime locale={i18n.resolvedLanguage || i18n.language} />
			</figure>
		</ProfileInfoTooltip>
	);
}

type PreviewLanguagesProps = { languages?: readonly ProfileLanguage[] };

export function ProfileLanguageSummary({
	languages = kiLanguages,
}: PreviewLanguagesProps) {
	const { t, i18n } = useTranslation();
	const spokenLanguages = useProfileLanguages(languages);
	const title = t("components.profile.details.languages");

	return (
		<section
			aria-label={title}
			className="flex min-w-0 max-w-full items-center gap-2"
		>
			<ProfileInfoTooltip
				title={title}
				detail={new Intl.ListFormat(
					i18n.resolvedLanguage || i18n.language,
				).format(spokenLanguages.map(({ name }) => name))}
			>
				<span role="img" aria-label={title}>
					<IconTranslate aria-hidden="true" className="size-4" />
				</span>
			</ProfileInfoTooltip>
			<ul
				aria-label={title}
				className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5"
			>
				{spokenLanguages.map(({ code, name, level, flag }) => (
					<li key={code} className="flex">
						<ProfileInfoTooltip title={name} detail={level}>
							<span role="img" aria-label={`${code}, ${name}, ${level}`}>
								<LanguageFlag flag={flag} />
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
	languages = kiLanguages,
}: PreviewLanguagesProps) {
	const { t, i18n } = useTranslation();
	const spokenLanguages = useProfileLanguages(languages);

	return (
		<div className="space-y-5">
			<section aria-label={t("settings.language.time_zone.label")}>
				<h4 className="mb-2 text-xs font-medium text-muted-foreground">
					{t("settings.language.time_zone.label")}
				</h4>
				<div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
					<span>{timeZone}</span>
					<WarsawTime locale={i18n.resolvedLanguage || i18n.language} />
				</div>
			</section>
			<section aria-label={t("components.profile.details.languages")}>
				<h4 className="mb-2 text-xs font-medium text-muted-foreground">
					{t("components.profile.details.languages")}
				</h4>
				<dl className="divide-y divide-border rounded-2xl bg-secondary px-4">
					{spokenLanguages.map(({ code, name, level }) => (
						<div
							key={code}
							className="flex items-baseline justify-between gap-3 py-2.5 text-sm"
						>
							<dt className="font-medium">{name}</dt>
							<dd className="text-muted-foreground">{level}</dd>
						</div>
					))}
				</dl>
			</section>
		</div>
	);
}
