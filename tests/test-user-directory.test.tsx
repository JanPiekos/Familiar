import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "@/i18n/en";
import pl from "@/i18n/pl";
import { Route as Directory } from "@/routes/{-$locale}/_main/test/users";

vi.mock("@/providers/auth", () => ({
	useAuth: () => ({ user: { userId: "me" }, isPending: false }),
}));
vi.mock("@/lib/supabase", () => ({ getAccessToken: async () => null }));

const request = vi.fn();
const fox = {
	userId: "me",
	displayName: "Maple Fox",
	username: "maple",
	roles: ["ARTIST"],
	email: "private@example.test",
};
const owl = {
	userId: "other",
	displayName: "Cloud Study",
	username: "owl",
	roles: ["CLIENT"],
};

function page(content: unknown[], number = 0, totalPages = 1) {
	return Response.json({
		content,
		number,
		last: number + 1 === totalPages,
		totalPages,
		totalElements: totalPages === 1 ? content.length : 2,
	});
}

beforeEach(() => {
	request.mockReset();
	vi.stubEnv("VITE_API_URL", "https://local.test/api/v1");
	vi.stubGlobal("fetch", request);
	vi.stubGlobal("scrollTo", vi.fn());
});

afterEach(() => {
	cleanup();
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
});

async function mount(locale = "en") {
	const i18n = createInstance();
	await i18n.init({
		lng: locale,
		resources: { en: { translation: en }, pl: { translation: pl } },
	});
	const root = createRootRoute();
	const directory = createRoute({
		getParentRoute: () => root,
		path: "/{-$locale}/test/users",
		component: Directory.options.component,
	});
	const profile = createRoute({
		getParentRoute: () => root,
		path: "/{-$locale}/user/$username/$tab",
	});
	const router = createRouter({
		routeTree: root.addChildren([directory, profile]),
		history: createMemoryHistory({
			initialEntries: [locale === "en" ? "/test/users" : "/pl/test/users"],
		}),
	});
	render(
		<I18nextProvider i18n={i18n}>
			<QueryClientProvider client={new QueryClient()}>
				<RouterProvider router={router} />
			</QueryClientProvider>
		</I18nextProvider>,
	);
}

it("links to public portfolios and filters loaded names and handles without extra requests", async () => {
	request.mockResolvedValueOnce(page([fox, owl]));
	await mount();
	const link = await screen.findByRole("link", { name: /Maple Fox/ });
	expect(link.getAttribute("href")).toBe("/user/maple/portfolio");
	expect(link.textContent).toContain("Artist");
	expect(link.textContent).toContain("You");
	expect(document.body.textContent).not.toContain(fox.email);
	const input = screen.getByRole("searchbox");
	fireEvent.change(input, { target: { value: "STUDY" } });
	expect(screen.getAllByRole("link")).toHaveLength(1);
	expect(screen.getByText("@owl")).toBeTruthy();
	fireEvent.change(input, { target: { value: " @MAPLE " } });
	expect(screen.getByText("@maple")).toBeTruthy();
	expect(screen.queryByText("@owl")).toBeNull();
	fireEvent.change(input, { target: { value: "missing" } });
	expect(screen.getByText("No results found.")).toBeTruthy();
	expect(request).toHaveBeenCalledOnce();
	expect(request.mock.calls[0][0]).toBe(
		"https://local.test/api/v1/users?page=0&size=50",
	);
});

it("retains earlier profiles on a failed page and deduplicates results on retry", async () => {
	request
		.mockResolvedValueOnce(page([fox], 0, 2))
		.mockResolvedValueOnce(new Response(null, { status: 503 }))
		.mockResolvedValueOnce(page([fox, owl], 1, 2));
	await mount();
	fireEvent.click(await screen.findByRole("button", { name: "Load more" }));
	await screen.findByRole("alert");
	expect(screen.getByText("@maple")).toBeTruthy();
	fireEvent.click(screen.getByRole("button", { name: "Try again" }));
	await screen.findByText("@owl");
	expect(screen.getAllByRole("link")).toHaveLength(2);
	expect(screen.queryByText("Load more")).toBeNull();
	expect(request.mock.calls[2][0]).toContain("users?page=1&size=50");
});

it("refreshes an empty directory and keeps the Polish locale", async () => {
	request.mockResolvedValueOnce(page([])).mockResolvedValueOnce(page([owl]));
	await mount("pl");
	await screen.findByText("Brak dostępnych profili.");
	fireEvent.click(screen.getByRole("button", { name: "Odśwież profile" }));
	const link = await screen.findByRole("link", { name: /Cloud Study/ });
	expect(link.getAttribute("href")).toBe("/pl/user/owl/portfolio");
});
