// Exact HTTPS origins only, with no trailing slash, path or wildcard.
// Recognizing a site's icon does not make its links trusted.
const trustedOrigins: ReadonlySet<string> = new Set<`https://${string}`>([
	"https://secure.przelewy24.pl",
]);

export function isTrustedExternalLink(url: URL) {
	return (
		url.protocol === "https:" &&
		!url.username &&
		!url.password &&
		trustedOrigins.has(url.origin)
	);
}
