import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, expect, it, vi } from "vitest";
import { ProfileSettings } from "@/components/layout/modal/profile/settings/settings-modal";
import { ProfilePaymentMethods } from "@/components/layout/profile/payment-methods";
import en from "@/i18n/en";
import type { TUserProfile } from "@/types/user";
import { TRoles } from "@/types/user/roles";

afterEach(cleanup);

it("shows a display-only public payment method exclusively on Ki's account", async () => {
	const i18n = createInstance();
	await i18n.init({ lng: "en", resources: { en: { translation: en } } });
	const profile = (profileId: string) => (
		<I18nextProvider i18n={i18n}><ProfilePaymentMethods profileId={profileId} /></I18nextProvider>
	);
	const { rerender } = render(profile("675b7a6f-ee6f-4838-8f3e-9a0707851759"));
	const methods = within(screen.getByRole("region", { name: "Payment methods" }));
	expect(methods.getByText("PayPal")).toBeTruthy();
	expect(methods.getByText("Demo")).toBeTruthy();
	expect(methods.queryByRole("link")).toBeNull();
	expect(methods.queryByRole("button")).toBeNull();
	rerender(profile("another-account"));
	expect(screen.queryByRole("region", { name: "Payment methods" })).toBeNull();
});

it("keeps a creator's payment links inside the preview and resets them when the editor closes", async () => {
	const i18n = createInstance();
	await i18n.init({ lng: "en", resources: { en: { translation: en } } });
	const user: TUserProfile = {
		userId: "demo", username: "artist", displayName: "Artist", pronouns: null, bio: null,
		avatarPath: null, coverPath: null, accentColor: null, isPremium: false, isVerified: false,
		roles: [TRoles.Artist], socials: [], createdAt: "2026-01-01",
	};
	const onSubmit = vi.fn();
	const view = (account: TUserProfile) => (
		<I18nextProvider i18n={i18n}><ProfileSettings badgeUser={account} onSubmit={onSubmit} /></I18nextProvider>
	);
	const { rerender } = render(view(user));
	const section = () => within(screen.getByRole("region", { name: "Payment links" }));
	const preview = () => within(section().getByRole("region", { name: "Profile preview" }));
	expect(preview().getByText("paypal.me")).toBeTruthy();
	expect(section().getByRole("button", { name: "Add link" }).closest("form")).toBeNull();
	fireEvent.click(section().getByRole("button", { name: "Add link" }));
	const second = within(section().getByRole("group", { name: "Link 2" }));
	const label = second.getByLabelText("Link label");
	expect(document.activeElement).toBe(label);
	fireEvent.change(label, { target: { value: "Commissions" } });
	const url = second.getByLabelText("Payment URL");
	fireEvent.change(url, { target: { value: "http://studio.example/pay" } });
	fireEvent.blur(url);
	expect(second.getByRole("alert")).toBeTruthy();
	expect(preview().queryByText("Commissions")).toBeNull();
	fireEvent.change(url, { target: { value: "https://studio.example/pay" } });
	expect(preview().getByText("studio.example")).toBeTruthy();
	expect(second.queryByRole("alert")).toBeNull();
	expect(preview().queryByRole("link")).toBeNull();
	fireEvent.click(section().getByRole("button", { name: "Remove PayPal" }));
	fireEvent.click(section().getByRole("button", { name: "Remove Commissions" }));
	expect(preview().getByText(en.settings.payment_links.empty)).toBeTruthy();
	expect(onSubmit).not.toHaveBeenCalled();
	rerender(view({ ...user, roles: [TRoles.User] }));
	expect(screen.queryByRole("region", { name: "Payment links" })).toBeNull();
	rerender(view(user));
	expect(preview().getByText("PayPal")).toBeTruthy();
});
