import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { SpokenLanguage } from "@/types/user";

export const KI_PROFILE_ID = "675b7a6f-ee6f-4838-8f3e-9a0707851759";

const timeZone = "Europe/Warsaw";
const languages: SpokenLanguage[] = [
	{ locale: "pl", experience: "native" },
	{ locale: "en", experience: "fluent" },
	{ locale: "cs", experience: "basic" },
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

	return <span className="text-sm font-medium tabular-nums">{time}</span>;
}

export function ProfileLanguagePreview() {
	const { t, i18n } = useTranslation();
	const locale = i18n.resolvedLanguage || i18n.language;
	const languageNames = new Intl.DisplayNames(locale, { type: "language" });

	return (
		<div className="space-y-5">
			<section aria-label={t("settings.language.time_zone.label")}>
				<h4 className="mb-2 text-xs font-medium text-muted-foreground">
					{t("settings.language.time_zone.label")}
				</h4>
				<div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
					<span className="text-sm">{timeZone}</span>
					<WarsawTime locale={locale} />
				</div>
			</section>
			<section aria-label={t("components.profile.details.languages")}>
				<h4 className="mb-2 text-xs font-medium text-muted-foreground">
					{t("components.profile.details.languages")}
				</h4>
				<dl className="divide-y divide-border rounded-2xl bg-secondary px-4">
					{languages.map(({ locale, experience }) => (
						<div
							key={locale}
							className="flex items-baseline justify-between gap-3 py-2.5 text-sm"
						>
							<dt className="font-medium">{languageNames.of(locale)}</dt>
							<dd className="text-muted-foreground">
								{t(`components.profile.languages.levels.${experience}`)}
							</dd>
						</div>
					))}
				</dl>
			</section>
		</div>
	);
}
