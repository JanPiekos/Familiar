export function languageFlag(locale: string) {
	const region = new Intl.Locale(locale).maximize().region;
	return region && /^[A-Z]{2}$/.test(region)
		? String.fromCodePoint(
				...[...region].map((letter) => 127397 + letter.charCodeAt(0)),
			)
		: "";
}
