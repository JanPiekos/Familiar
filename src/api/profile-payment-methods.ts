import { queryOptions } from "@tanstack/react-query";
import type { PaymentLink, PaymentMethod } from "@/lib/payment-methods";
import { getAccessToken } from "@/lib/supabase";

const path = "/api/payment-methods";
export const savePaymentLinksKey = ["payment-demo", "save"] as const;
export const publicPaymentMethods = queryOptions({
	queryKey: ["payment-demo", "public"],
	queryFn: async ({ signal }): Promise<PaymentMethod[]> => {
		const response = await fetch(path, { signal });
		if (!response.ok) throw new Error("Unable to load payment methods");
		return response.json();
	},
});

async function editPaymentLinks(init: RequestInit): Promise<PaymentLink[]> {
	const token = await getAccessToken();
	if (!token) throw new Error("Missing session");
	const response = await fetch(`${path}?edit`, {
		...init,
		headers: {
			Authorization: `Bearer ${token}`,
			"Content-Type": "application/json",
		},
	});
	if (!response.ok) throw new Error("Unable to access payment links");
	return response.json();
}

export const ownerPaymentLinks = queryOptions({
	queryKey: ["payment-demo", "owner"],
	queryFn: ({ signal }) => editPaymentLinks({ signal }),
	gcTime: 0,
});

export function savePaymentLinks(links: PaymentLink[]) {
	return editPaymentLinks({ method: "PUT", body: JSON.stringify(links) });
}
