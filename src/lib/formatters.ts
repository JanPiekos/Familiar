// Share immutable Intl formatters across feed rows while keeping locale-specific options separate.
function cachedFormatter<T, O>(
	Formatter: new (locale: string, options: O) => T,
) {
	const entries = new Map<string, T>();
	return (locale: string, options: O) => {
		const key = JSON.stringify([locale, options]);
		const existing = entries.get(key);
		if (existing) return existing;
		const formatter = new Formatter(locale, options);
		// Profile time zones can be user supplied.
		if (entries.size >= 64) {
			const oldest = entries.keys().next();
			if (!oldest.done) entries.delete(oldest.value);
		}
		entries.set(key, formatter);
		return formatter;
	};
}

export const dateFormatter = cachedFormatter<
	Intl.DateTimeFormat,
	Intl.DateTimeFormatOptions
>(Intl.DateTimeFormat);
const names = cachedFormatter<Intl.DisplayNames, Intl.DisplayNamesOptions>(
	Intl.DisplayNames,
);
const list = cachedFormatter<Intl.ListFormat, Intl.ListFormatOptions>(
	Intl.ListFormat,
);
const collator = cachedFormatter<Intl.Collator, Intl.CollatorOptions>(
	Intl.Collator,
);
const relative = cachedFormatter<
	Intl.RelativeTimeFormat,
	Intl.RelativeTimeFormatOptions
>(Intl.RelativeTimeFormat);
export const languageNamesFor = (locale: string) =>
	names(locale, { type: "language" });
export const listFormatter = (locale: string) => list(locale, {});
export const collatorFor = (locale: string) => collator(locale, {});
export const relativeFormatter = (locale: string) =>
	relative(locale, { style: "narrow", numeric: "auto" });

export function formatTimestamp(value: string, locale: string) {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "—";
	return dateFormatter(locale, {
		year: "numeric",
		month: "numeric",
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
		second: "numeric",
	}).format(date);
}
