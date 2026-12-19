import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, it, expect, vi } from "vitest";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import {
	PaymentMethodList,
	ProfilePaymentMethods,
} from "@/components/layout/profile/payment-methods";
import { paymentLinksSchema } from "@/lib/payment-methods";
import en from "@/i18n/en";
beforeEach(() => {
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	);
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});
it("uses the payment hostname to choose the mark, even when the creator uses a custom label", () => {
	const methods = [
		{ label: "Commissions", host: "buy.stripe.com", icon: "IconStripe" },
		{ label: "Shop", host: "stripe.com", icon: "IconStripe" },
		{ label: "Buy me a coffee", host: "ko-fi.com", icon: "IconHotDrinkCup" },
		{ label: "Ko-fi", host: "ko-fi.com.example.org", icon: "IconWallet1" },
		{ label: "Support", host: "paypal.me", icon: "IconWallet1" },
		{ label: "Tips", host: "WWW.PAYPAL.COM.:443", icon: "IconWallet1" },
		{ label: "Stripe", host: "notstripe.com", icon: "IconWallet1" },
		{ label: "PayPal", host: "paypal.com.example.org", icon: "IconWallet1" },
	];
	render(<PaymentMethodList methods={methods} />);
	const rows = screen.getAllByRole("listitem");
	for (const [index, { icon }] of methods.entries()) {
		expect(rows[index].querySelector("img")).toBeNull();
		expect(rows[index].querySelector("svg mask")?.id).toContain(icon);
	}
});

it("displays only labels and hosts for any profile and hides empty payment lists", async () => {
	const i18n = createInstance();
	await i18n.init({ lng: "en", resources: { en: { translation: en } } });
	const rows = [
		{ label: "Tips", host: "ko-fi.com", url: "https://ko-fi.com/private" },
	];
	const { rerender } = render(
		<I18nextProvider i18n={i18n}>
			<ProfilePaymentMethods methods={rows} />
		</I18nextProvider>,
	);
	const section = screen.getByRole("region", { name: "Payment methods" });
	expect(within(section).getByText("Tips")).toBeTruthy();
	expect(within(section).getByText("ko-fi.com")).toBeTruthy();
	expect(section.innerHTML).not.toContain("private");
	expect(within(section).queryByRole("link")).toBeNull();
	rerender(
		<I18nextProvider i18n={i18n}>
			<ProfilePaymentMethods methods={[]} />
		</I18nextProvider>,
	);
	expect(screen.queryByRole("region")).toBeNull();
});
it("requires a label and HTTPS without credentials and enforces the list cap", () => {
	const link = { label: "Tips", url: "https://stripe.com/tips" };
	expect(paymentLinksSchema.safeParse(Array(20).fill(link)).success).toBe(true);
	expect(paymentLinksSchema.safeParse(Array(21).fill(link)).success).toBe(
		false,
	);
	for (const url of [
		"https://user@example.com",
		"http://example.org",
		"javascript:alert(1)",
		"https://example.com/" + "x".repeat(2048),
	]) {
		expect(paymentLinksSchema.safeParse([{ ...link, url }]).success).toBe(
			false,
		);
	}
	expect(paymentLinksSchema.safeParse([{ ...link, label: " " }]).success).toBe(
		false,
	);
});
