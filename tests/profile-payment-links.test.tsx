import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ProfileSettings } from "@/components/layout/modal/profile/settings/settings-modal";
import { PaymentMethodList, ProfilePaymentMethods } from "@/components/layout/profile/payment-methods";
import en from "@/i18n/en";
import type { TUserProfile } from "@/types/user";
import { TRoles } from "@/types/user/roles";
import { PAYMENT_DEMO_PROFILE_ID } from "@/lib/payment-methods";
import { handlePaymentMethods } from "@/lib/payment-methods.server";
import { toast } from "sonner";

vi.mock("@/lib/supabase", () => ({ getAccessToken: async () => "test-session" }));

beforeEach(() => {
	vi.stubGlobal("ResizeObserver", class {
		observe() {}
		unobserve() {}
		disconnect() {}
	});
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	vi.unstubAllEnvs();
	vi.restoreAllMocks();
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

it("shows a display-only public payment method exclusively on Ki's account", async () => {
	const i18n = createInstance();
	await i18n.init({ lng: "en", resources: { en: { translation: en } } });
	const client = new QueryClient();
	vi.stubGlobal("fetch", vi.fn(async () => Response.json([{ label: "PayPal", host: "paypal.me" }])));
	const profile = (profileId: string) => (
		<QueryClientProvider client={client}><I18nextProvider i18n={i18n}><ProfilePaymentMethods profileId={profileId} /></I18nextProvider></QueryClientProvider>
	);
	const { rerender } = render(profile("675b7a6f-ee6f-4838-8f3e-9a0707851759"));
	const methods = within(await screen.findByRole("region", { name: "Payment methods" }));
	expect(methods.getByText("PayPal")).toBeTruthy();
	expect(methods.getByText("Demo")).toBeTruthy();
	expect(methods.queryByRole("link")).toBeNull();
	expect(methods.queryByRole("button")).toBeNull();
	rerender(profile("another-account"));
	expect(screen.queryByRole("region", { name: "Payment methods" })).toBeNull();
});

it("reads back the shared hosted list and reports a storage failure on save", async () => {
	vi.stubEnv("KV_REST_API_URL", "https://payment-store.example");
	vi.stubEnv("KV_REST_API_TOKEN", "test-store-token");
	let record: string | null = null;
	let writable = true;
	vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
		if (url.endsWith("/auth/v1/user")) return Response.json({ id: PAYMENT_DEMO_PROFILE_ID });
		expect(url).toBe("https://payment-store.example");
		const [command, , payload] = JSON.parse(String(init?.body));
		if (command === "GET") return Response.json({ result: record });
		if (!writable) return new Response(null, { status: 503 });
		record = payload;
		return Response.json({ result: "OK" });
	});
	const path = "https://familiar.example/api/payment-methods";
	const write = (value: unknown) => handlePaymentMethods(new Request(path, {
		method: "PUT", headers: { authorization: "Bearer demo-owner" }, body: JSON.stringify(value),
	}));
	expect((await write([{ label: "Stripe", url: "https://stripe.com/pay/example" }])).status).toBe(200);
	writable = false;
	expect((await write([])).status).toBe(503);
	expect(await (await handlePaymentMethods(new Request(path))).json()).toEqual([{ label: "Stripe", host: "stripe.com" }]);
});

it("keeps the hosted PayPal demo visible before storage is connected and never reports a successful write", async () => {
	vi.stubEnv("DEV", false);
	vi.stubEnv("KV_REST_API_URL", "");
	vi.stubEnv("KV_REST_API_TOKEN", "");
	vi.stubGlobal("fetch", async () => Response.json({ id: PAYMENT_DEMO_PROFILE_ID }));
	const path = "https://familiar.example/api/payment-methods";
	expect(await (await handlePaymentMethods(new Request(path))).json()).toEqual([{ label: "PayPal", host: "paypal.me" }]);
	const save = await handlePaymentMethods(new Request(path, {
		method: "PUT", headers: { authorization: "Bearer demo-owner" }, body: "[]",
	}));
	expect(save.status).toBe(503);
});

it("publishes only saved names and domains to a fresh visitor and keeps full addresses owner-only", async () => {
	const dir = await mkdtemp(join(tmpdir(), "familiar-payment-test-"));
	vi.stubEnv("FAMILIAR_PAYMENT_DEMO_DIR", dir);
	vi.stubEnv("KV_REST_API_URL", "");
	vi.stubEnv("KV_REST_API_TOKEN", "");
	const send = (path: string, init?: RequestInit) =>
		handlePaymentMethods(new Request(new URL(path, "http://localhost"), init));
	const writes = vi.fn();
	vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
		if (path.endsWith("/auth/v1/user")) {
			const token = new Headers(init?.headers).get("authorization");
			return Response.json({ id: token === "Bearer test-session" ? PAYMENT_DEMO_PROFILE_ID : "another-user" });
		}
		if (init?.method === "PUT") writes();
		return send(path, init);
	});
	const success = vi.spyOn(toast, "success");
	const info = vi.spyOn(toast, "info");
	const i18n = createInstance();
	await i18n.init({ lng: "en", resources: { en: { translation: en } } });
	const user: TUserProfile = {
		userId: PAYMENT_DEMO_PROFILE_ID, username: "ki", displayName: "Ki", pronouns: null, bio: null,
		avatarPath: null, coverPath: null, accentColor: null, isPremium: false, isVerified: false,
		roles: [TRoles.Artist], socials: [], createdAt: "2026-01-01",
	};
	const profileSubmit = vi.fn(async () => null);
	const renderSettings = () => render(
		<QueryClientProvider client={new QueryClient()}>
			<I18nextProvider i18n={i18n}>
				<ProfileSettings badgeUser={user} initialValues={{ username: "ki", display_name: "Ki" }} onSubmit={profileSubmit} />
				<button type="submit" form="profile-settings-form">Save changes</button>
			</I18nextProvider>
		</QueryClientProvider>
	);
	try {
		let editor = renderSettings();
		const linksRow = await screen.findByRole("button", { name: "Payment links" });
		expect(linksRow.getAttribute("aria-expanded")).toBe("false");
		expect(within(linksRow).getByText("PayPal")).toBeTruthy();
		expect(screen.queryByLabelText("Payment URL")).toBeNull();
		fireEvent.click(linksRow);
		fireEvent.click(screen.getByRole("button", { name: "Add link" }));
		const second = () => within(screen.getByRole("group", { name: "Link 2" }));
		fireEvent.change(second().getByLabelText("Link label"), { target: { value: "Stripe" } });
		fireEvent.click(linksRow);
		const save = screen.getByRole("button", { name: "Save changes" });
		fireEvent.click(save);
		await screen.findByText(en.settings.payment_links.incomplete);
		expect(linksRow.getAttribute("aria-expanded")).toBe("true");
		expect(writes).not.toHaveBeenCalled();
		fireEvent.change(second().getByLabelText("Payment URL"), { target: { value: "https://stripe.com/checkout/private-reference" } });
		fireEvent.click(save);
		await waitFor(() => expect(success).toHaveBeenCalled());
		fireEvent.click(save);
		await waitFor(() => expect(info).toHaveBeenCalledWith("No changes to save.", expect.anything()));
		expect(writes).toHaveBeenCalledTimes(1);
		fireEvent.change(second().getByLabelText("Link label"), { target: { value: "Discard this draft" } });
		editor.unmount();
		const publicLinks = await (await send("/api/payment-methods")).json();
		expect(publicLinks).toEqual([{ label: "PayPal", host: "paypal.me" }, { label: "Stripe", host: "stripe.com" }]);
		const guest = render(<QueryClientProvider client={new QueryClient()}><I18nextProvider i18n={i18n}>
			<ProfilePaymentMethods profileId={user.userId} />
		</I18nextProvider></QueryClientProvider>);
		await screen.findByText("Stripe");
		expect(screen.queryByRole("link")).toBeNull();
		guest.unmount();
		for (const method of ["GET", "PUT"]) {
			expect((await send("/api/payment-methods?edit", { method })).status).toBe(401);
			expect((await send("/api/payment-methods?edit", { method, headers: { authorization: "Bearer other-user" } })).status).toBe(403);
		}
		editor = renderSettings();
		fireEvent.click(await screen.findByRole("button", { name: "Payment links" }));
		await screen.findByDisplayValue("https://stripe.com/checkout/private-reference");
		fireEvent.click(screen.getByRole("button", { name: "Remove PayPal" }));
		fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete" }));
		fireEvent.click(screen.getByRole("button", { name: "Remove Stripe" }));
		fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete" }));
		fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
		await waitFor(() => expect(success).toHaveBeenCalledTimes(2));
		expect(await (await send("/api/payment-methods")).json()).toEqual([]);
		editor.unmount();
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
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
	const toggle = () => section().getByRole("button", { name: "Payment links" });
	expect(toggle().getAttribute("aria-expanded")).toBe("false");
	fireEvent.click(toggle());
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
	fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Cancel" }));
	expect(preview().getByText("PayPal")).toBeTruthy();
	fireEvent.click(section().getByRole("button", { name: "Remove PayPal" }));
	fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete" }));
	fireEvent.click(section().getByRole("button", { name: "Remove Commissions" }));
	fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Delete" }));
	expect(preview().getByText(en.settings.payment_links.empty)).toBeTruthy();
	fireEvent.click(toggle());
	expect(within(toggle()).getByText(en.settings.payment_links.none)).toBeTruthy();
	expect(onSubmit).not.toHaveBeenCalled();
	rerender(view({ ...user, roles: [TRoles.User] }));
	expect(screen.queryByRole("region", { name: "Payment links" })).toBeNull();
	rerender(view(user));
	fireEvent.click(toggle());
	expect(preview().getByText("PayPal")).toBeTruthy();
});
