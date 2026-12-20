import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { afterEach, expect, it, vi } from "vitest";
import { ProfileMention } from "@/components/layout/profile/bio/profile-mention";
import i18n from "@/lib/i18n";

vi.mock("@/hooks/user/use-user", () => ({
	useUserByUsername: () => ({
		user: { userId: "artist", username: "artist", displayName: "Artist" },
	}),
}));
vi.mock("@/providers/auth", () => ({
	useAuth: () => ({ user: { userId: "viewer" } }),
}));
vi.mock("@/hooks/user/use-relationship", () => ({
	useRelationship: () => ({ data: { following: true } }),
	useRelationshipChange: () => ({}),
}));

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

async function showMention() {
	vi.stubGlobal("ResizeObserver", class {
		observe() {}
		unobserve() {}
		disconnect() {}
	});
	vi.stubGlobal("scrollTo", vi.fn());
	const router = createRouter({
		routeTree: createRootRoute({
			component: () => <ProfileMention username="artist" href="/user/artist/portfolio" />,
		}),
		history: createMemoryHistory({ initialEntries: ["/"] }),
	});
	render(
		<I18nextProvider i18n={i18n}>
			<RouterProvider router={router as never} />
		</I18nextProvider>,
	);
	const mention = await screen.findByRole("link", { name: "@artist" });
	// jsdom doesn't infer keyboard focus from focus().
	const matches = mention.matches.bind(mention);
	vi.spyOn(mention, "matches").mockImplementation(
		(selector) => selector === ":focus-visible" || matches(selector),
	);
	act(() => mention.focus());
	const preview = await screen.findByRole("dialog", { name: "@artist" });
	return { mention, preview };
}

it.each([false, true])("leaves Tab on the mention to the browser (shiftKey=%s)", async (shiftKey) => {
	const { mention } = await showMention();
	expect(fireEvent.keyDown(mention, { key: "Tab", shiftKey })).toBe(true);
	expect(mention.getAttribute("aria-expanded")).toBe("false");
});

it("enters with ArrowDown and returns to the mention from the first link with Shift+Tab", async () => {
	const { mention, preview } = await showMention();
	const [avatar] = within(preview).getAllByRole("link");
	fireEvent.keyDown(mention, { key: "ArrowDown" });
	await waitFor(() => expect(document.activeElement).toBe(avatar));
	expect(fireEvent.keyDown(avatar, { key: "Tab", shiftKey: true })).toBe(false);
	expect(document.activeElement).toBe(mention);
	expect(mention.getAttribute("aria-expanded")).toBe("false");
});

it("lets Tab pass through the preview controls and continue past the mention at the end", async () => {
	const { mention, preview } = await showMention();
	const [avatar, name] = within(preview).getAllByRole("link");
	act(() => avatar.focus());
	expect(fireEvent.keyDown(avatar, { key: "Tab" })).toBe(true);
	expect(mention.getAttribute("aria-expanded")).toBe("true");
	act(() => name.focus());
	expect(fireEvent.keyDown(name, { key: "Tab" })).toBe(true);
	expect(document.activeElement).toBe(mention);
	expect(mention.getAttribute("aria-expanded")).toBe("false");
});
