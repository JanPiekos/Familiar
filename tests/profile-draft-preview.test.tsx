import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, expect, it, vi } from "vitest";
import { UserSettingsPanel } from "@/components/layout/modal/profile/settings/settings-modal";
import en from "@/i18n/en";

const { user } = vi.hoisted(() => ({
	user: {
		userId: "owner",
		username: "artist",
		displayName: "Artist",
		isPremium: false,
		isVerified: false,
		roles: [],
		createdAt: "2025-03-10T12:00:00Z",
		pronouns: "He/Him",
		bio: "Old bio",
		timeZone: "Europe/Warsaw",
		spokenLanguages: [{ locale: "pl", experience: "native" }],
		thought: { text: "Published thought" },
		links: [{ label: "Original", url: "https://old.example" }],
		socials: [{ platform: "WEBSITE", value: "https://legacy.example" }],
		paymentLinks: [
			{
				label: "Tips",
				host: "old.example",
				url: "https://old.example/private",
			},
		],
	},
}));
vi.mock("@/providers/auth", () => ({
	useAuth: () => ({ user, authEmail: "secret@example.test" }),
}));
vi.mock("@/hooks/ui/use-mobile", () => ({
	useIsMobile: () => false,
	useIsTablet: () => false,
}));
vi.mock("@/lib/supabase", () => ({ getAccessToken: async () => "test-token" }));

const scrollIntoView = Element.prototype.scrollIntoView;

async function setup() {
	Element.prototype.scrollIntoView = vi.fn();
	vi.stubGlobal(
		"ResizeObserver",
		class {
			observe() {}
			unobserve() {}
			disconnect() {}
		},
	);
	const request = vi.fn();
	vi.stubGlobal("fetch", request);
	const i18n = createInstance();
	await i18n.init({
		lng: "en",
		resources: { en: { translation: en } },
		interpolation: { escapeValue: false },
	});
	const client = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	render(
		<I18nextProvider i18n={i18n}>
			<QueryClientProvider client={client}>
				<UserSettingsPanel layout="page" />
			</QueryClientProvider>
		</I18nextProvider>,
	);
	return request;
}

afterEach(() => {
	cleanup();
	Element.prototype.scrollIntoView = scrollIntoView;
	vi.unstubAllGlobals();
});

function change(label: string, value: string) {
	fireEvent.change(
		screen.getByLabelText(label, { selector: "input, textarea" }),
		{ target: { value } },
	);
}

async function preview() {
	fireEvent.click(screen.getByRole("button", { name: "Preview profile" }));
	const modal = await screen.findByRole("dialog", { name: "Preview profile" });
	const card = within(modal);
	await card.findByText("@artist", {}, { timeout: 5000 });
	return { modal, card };
}

it("previews current edits and never renders the owner's payment URL or email", async () => {
	const request = await setup();
	change("Display Name", "Studio Finch");
	change("Pronouns", "They/Them");
	change("Bio", "Taking **commissions**");
	change("Profile thought", "A draft thought");
	change("Link label 1", "Portfolio");
	change("Web address 1", "https://portfolio.example/work");
	fireEvent.click(screen.getByRole("button", { name: "Payment links" }));
	change("Payment URL", "https://paypal.me/private-account?secret=42");
	fireEvent.click(screen.getByRole("combobox", { name: "Time zone" }));
	fireEvent.click(screen.getByRole("option", { name: "UTC" }));
	await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
	fireEvent.click(screen.getByRole("combobox", { name: "Proficiency 1" }));
	fireEvent.click(screen.getByRole("option", { name: "Fluent" }));
	await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
	const { modal, card } = await preview();
	for (const text of [
		"Studio Finch",
		"They/Them",
		"A draft thought",
		"Polish",
		"Fluent",
		"UTC",
		"paypal.me",
		"Tips",
	]) {
		expect(card.getByText(text)).toBeDefined();
	}
	expect(card.getByText("commissions", { selector: "strong" })).toBeDefined();
	expect(
		card.getByRole("link", { name: /Portfolio/ }).getAttribute("href"),
	).toBe("https://portfolio.example/work");
	expect(modal.innerHTML).not.toMatch(
		/private-account|secret=42|secret@example|old\.example|legacy\.example|google\.com\/s2|Published thought|Europe\/Warsaw/,
	);
	expect(request).not.toHaveBeenCalled();
	fireEvent.click(card.getByRole("button", { name: "Close" }));
	expect(
		screen.getByRole("textbox", { name: "Profile thought" }),
	).toHaveProperty("value", "A draft thought");
	expect(screen.getByLabelText("Display Name")).toHaveProperty(
		"value",
		"Studio Finch",
	);
	expect(user.thought.text).toBe("Published thought");
});

it("respects cleared fields and skips incomplete links instead of showing the saved values", async () => {
	const request = await setup();
	const first = await preview();
	expect(first.card.getByText("Published thought")).toBeDefined();
	expect(first.card.getByText("He/Him")).toBeDefined();
	fireEvent.click(first.card.getByRole("button", { name: "Close" }));
	change("Pronouns", "");
	change("Profile thought", "");
	change("Web address 1", "https://name:pass@example.com/");
	fireEvent.click(screen.getByRole("button", { name: "Payment links" }));
	change("Payment URL", "");
	const { modal, card } = await preview();
	expect(card.queryByRole("region", { name: "Links" })).toBeNull();
	expect(card.queryByRole("region", { name: "Payment methods" })).toBeNull();
	expect(modal.innerHTML).not.toMatch(
		/Published thought|He\/Him|old\.example|legacy\.example|name:pass/,
	);
	expect(request).not.toHaveBeenCalled();
});
