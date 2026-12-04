import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { IconClock3OClock } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconClock3OClock";
import { IconTranslate } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTranslate";
import { LanguageFlag } from "@/components/ui/language-flag";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { SpokenLanguage } from "@/types/user";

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
	const [time, setTime] = useState("");

	useEffect(() => {
		const formatter = new Intl.DateTimeFormat(locale, {
			timeZone,
			hour: "numeric",
			minute: "2-digit",
			timeZoneName: "short",
		});
		let timer: ReturnType<typeof setTimeout>;
		function tick() {
			const now = Date.now();
			setTime(formatter.format(now));
			timer = setTimeout(tick, 60_000 - (now % 60_000));
		}
		tick();
		return () => clearTimeout(timer);
	}, [locale]);

	return <span className="font-medium tabular-nums">{time}</span>;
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

function LanguageChip({
	code,
	flag,
	name,
	level,
}: ReturnType<typeof useProfileLanguages>[number]) {
	return (
		<Tooltip delayDuration={150}>
			<TooltipTrigger
				asChild
				onPointerDown={(event) => {
					// Touch browsers can synthesize focus after a tap.
					if (event.pointerType === "touch") event.preventDefault();
				}}
			>
				<span
					role="img"
					// biome-ignore lint/a11y/noNoninteractiveTabindex: Focus exposes the proficiency tooltip to keyboard users.
					tabIndex={0}
					className="inline-flex cursor-default items-center gap-1.5 rounded-xs text-xs font-medium text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					aria-label={`${code}, ${name}, ${level}`}
				>
					<LanguageFlag flag={flag} />
					{code}
				</span>
			</TooltipTrigger>
			<TooltipContent
				variant="popover"
				side="top"
				align="start"
				collisionPadding={8}
			>
				<strong className="block font-semibold">{name}</strong>
				<span className="block text-xs text-muted-foreground">{level}</span>
			</TooltipContent>
		</Tooltip>
	);
}

export function ProfileLocalTimeSummary() {
	const { t, i18n } = useTranslation();
	return (
		<span
			className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
			title={timeZone}
		>
			<IconClock3OClock aria-hidden="true" className="size-3.5" />
			<span className="sr-only">
				{t("components.profile.info.local_time")}, {timeZone}{" "}
			</span>
			<WarsawTime locale={i18n.resolvedLanguage || i18n.language} />
		</span>
	);
}

type PreviewLanguagesProps = { languages?: readonly ProfileLanguage[] };

export function ProfileLanguageSummary({
	languages = kiLanguages,
}: PreviewLanguagesProps) {
	const { t } = useTranslation();
	const spokenLanguages = useProfileLanguages(languages);
	const title = t("components.profile.details.languages");

	return (
		<section
			aria-label={title}
			className="flex items-start gap-2 text-muted-foreground"
		>
			<IconTranslate aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
			<ul
				aria-label={title}
				className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5"
			>
				{spokenLanguages.map((language) => (
					<li key={language.code}>
						<LanguageChip {...language} />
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
