// Each official link trusts only this exact URL, including any query or fragment.
export const officialLinks = {
	discord: "https://discord.gg/DW8rqjmpPZ",
	telegramCommunity: "https://t.me/familiar_art_community",
	telegramNews: "https://t.me/familiar_art_news",
} as const satisfies Record<string, `https://${string}`>;

const trustedUrls: ReadonlySet<string> = new Set(
	Object.values(officialLinks).map((href) => new URL(href).href),
);

// Use an origin only when every path is trusted. Omit the trailing slash.
const trustedOrigins: ReadonlySet<string> = new Set<`https://${string}`>([
	"https://secure.przelewy24.pl",
]);

export function isTrustedExternalLink(url: URL) {
	return (
		url.protocol === "https:" &&
		!url.username &&
		!url.password &&
		(trustedOrigins.has(url.origin) || trustedUrls.has(url.href))
	);
}
