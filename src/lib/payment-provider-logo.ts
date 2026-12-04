// Match the URL host, including checkout subdomains, independently of the link label.
export function paymentProviderLogo(host: string) {
	const hostname = host.toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
	if (/(^|\.)stripe\.com$/.test(hostname)) return "/assets/brand/stripe.svg";
	if (/(^|\.)paypal\.(com|me)$/.test(hostname))
		return "/assets/brand/paypal.svg";
	return undefined;
}
