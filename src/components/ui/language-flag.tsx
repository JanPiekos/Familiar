const flagAssets: Readonly<Record<string, string | undefined>> = {
	"🇺🇸": "/assets/twemoji/us.svg",
	"🇬🇧": "/assets/twemoji/gb.svg",
	"🇵🇱": "/assets/twemoji/pl.svg",
	"🇨🇿": "/assets/twemoji/cz.svg",
};

export function languageFlag(locale: string) {
	const region = new Intl.Locale(locale).maximize().region;
	return region && /^[A-Z]{2}$/.test(region)
		? String.fromCodePoint(
				...[...region].map((letter) => 127397 + letter.charCodeAt(0)),
			)
		: "";
}

export function LanguageFlag({ flag }: { flag: string }) {
	const src = flagAssets[flag];

	return src ? (
		<img
			src={src}
			alt=""
			width={16}
			height={16}
			className="row-icon inline-block size-4 shrink-0 align-middle"
		/>
	) : (
		<span
			aria-hidden="true"
			className="row-icon inline-block size-4 shrink-0 text-center align-middle font-[family-name:Twemoji,emoji] text-base leading-none"
		>
			{flag}
		</span>
	);
}
