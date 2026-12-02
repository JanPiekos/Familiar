const flagAssets: Readonly<Record<string, string | undefined>> = {
	"🇺🇸": "/assets/twemoji/us.svg",
	"🇵🇱": "/assets/twemoji/pl.svg",
};

export function LanguageFlag({ flag }: { flag: string }) {
	const src = flagAssets[flag];

	return src ? (
		<img
			src={src}
			alt=""
			width={20}
			height={20}
			className="inline-block size-5 shrink-0 align-middle"
		/>
	) : (
		<span
			aria-hidden="true"
			className="inline-block size-5 shrink-0 text-center align-middle font-[family-name:Twemoji,emoji] text-lg leading-none"
		>
			{flag}
		</span>
	);
}
