import { createFileRoute } from "@tanstack/react-router";
import { handlePaymentMethods } from "@/lib/payment-methods.server";

export const Route = createFileRoute("/api/payment-methods")({
	server: {
		handlers: {
			GET: ({ request }) => handlePaymentMethods(request),
			PUT: ({ request }) => handlePaymentMethods(request),
		},
	},
});
