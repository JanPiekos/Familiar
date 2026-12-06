import { IconStripe } from "@central-icons-react/round-filled-radius-3-stroke-2/IconStripe";
import { IconHotDrinkCup } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconHotDrinkCup";
import { IconWallet1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconWallet1";

// Match the URL host, including checkout subdomains, independently of the link label.
export function getPaymentProviderIcon(host: string) {
	const hostname = host.toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
	if (/(^|\.)stripe\.com$/.test(hostname)) return IconStripe;
	if (/(^|\.)ko-fi\.com$/.test(hostname)) return IconHotDrinkCup;
	// Central Icons does not yet include a PayPal mark.
	if (/(^|\.)paypal\.(com|me)$/.test(hostname)) return IconWallet1;
	return undefined;
}
