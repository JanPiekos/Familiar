import { z } from "zod";

export const PAYMENT_DEMO_PROFILE_ID = "675b7a6f-ee6f-4838-8f3e-9a0707851759";
export const EXAMPLE_PAYMENT_LINKS = [
	{ label: "PayPal", url: "https://paypal.me/example" },
];
export const PAYMENT_LINK_LIMIT = 20;

export type PaymentLink = { label: string; url: string };
export type PaymentMethod = { label: string; host: string };

export function paymentHost(value: string) {
	try {
		const url = new URL(value.trim());
		if (url.protocol === "https:" && !url.username && !url.password)
			return url.host;
	} catch {
		// Incomplete addresses are expected while typing.
	}
	return "";
}

export const paymentLinksSchema = z
	.array(
		z.object({
			label: z.string().trim().min(1).max(80),
			url: z
				.string()
				.trim()
				.max(2048)
				.refine((value) => Boolean(paymentHost(value))),
		}),
	)
	.max(PAYMENT_LINK_LIMIT);

export function displayPaymentMethods(links: PaymentLink[]): PaymentMethod[] {
	return links.flatMap(({ label, url }) => {
		const host = paymentHost(url);
		return host && label.trim() ? [{ label: label.trim(), host }] : [];
	});
}
