import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { afterEach, expect, it, vi } from "vitest";
import { ProfileFollowButton } from "@/components/layout/profile/follow-button";
import i18n from "@/lib/i18n";

vi.mock("@/providers/auth", () => ({
	useAuth: () => ({ user: { userId: "me", username: "viewer" } }),
}));
vi.mock("@/lib/supabase", () => ({ getAccessToken: async () => "local-test" }));

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	vi.unstubAllEnvs();
});

it("shows an incoming follow, then mutuals until unfollow is confirmed", async () => {
	await i18n.changeLanguage("en");
	const client = new QueryClient();
	const request = vi.fn();
	vi.stubEnv("VITE_API_URL", "https://local.test/api/v1");
	vi.stubGlobal("fetch", request);
	client.setQueryData(["relationship", "me", "artist"], {
		userId: "artist",
		following: false,
		followsYou: true,
	});
	request
		.mockResolvedValueOnce(Response.json({ following: true }))
		.mockResolvedValueOnce(Response.json({ following: false }));
	render(
		<I18nextProvider i18n={i18n}>
			<QueryClientProvider client={client}>
				<ProfileFollowButton userId="artist" username="artist" />
			</QueryClientProvider>
		</I18nextProvider>,
	);
	const incoming = screen.getByRole("button", { name: "Follow back" });
	expect(incoming.getAttribute("aria-description")).toBe("Follows you");
	expect(incoming.querySelector("svg path[fill='currentColor']")).toBeTruthy();
	fireEvent.click(incoming);
	const mutual = await screen.findByRole("button", { name: "Unfollow" });
	expect(mutual.getAttribute("aria-description")).toBe("Mutuals");
	expect(mutual.querySelector("svg path[stroke='currentColor']")).toBeTruthy();
	expect(within(mutual).getByText("Mutuals")).toBeTruthy();
	vi.stubGlobal("matchMedia", () => ({ matches: true }));
	fireEvent.pointerEnter(mutual, { pointerType: "mouse" });
	expect(
		mutual.querySelector("[aria-hidden='false'] svg path[fill='currentColor']"),
	).toBeTruthy();
	fireEvent.click(mutual);
	expect(request).toHaveBeenCalledOnce();
	const confirm = within(screen.getByRole("alertdialog")).getByRole("button", {
		name: "Unfollow",
	});
	expect(confirm.querySelector("svg path[fill='currentColor']")).toBeTruthy();
	fireEvent.click(confirm);
	await screen.findByRole("button", { name: "Follow back" });
	expect(request.mock.calls.map(([, options]) => options.method)).toEqual([
		"PUT",
		"DELETE",
	]);
});
