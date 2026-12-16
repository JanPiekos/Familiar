import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { PortfolioContentSkeleton } from "@/components/layout/profile/feed/portfolio-skeleton";
import UserProfile, { UserProfileSkeleton } from "@/components/layout/profile/profile";

vi.mock("@/providers/auth", () => ({
	useAuth: () => ({ user: null, isPending: true }),
}));
vi.mock("@tanstack/react-router", async (original) => ({
	...(await original<typeof import("@tanstack/react-router")>()),
	useHydrated: () => false,
	useParams: () => ({ username: "artist", tab: "portfolio" }),
}));

describe("portfolio loading", () => {
	it("keeps three link pills during both route and sign-in loading", () => {
		const artist = {
			userId: "artist-id",
			username: "artist",
			displayName: "Artist",
			bio: "Illustrator",
			pronouns: null,
			avatarPath: null,
			coverPath: null,
			accentColor: null,
			isVerified: false,
			isPremium: false,
			roles: [],
			createdAt: "2026-01-01",
		};
		const link = { label: "Website", url: "https://example.com" };
		for (const loading of [
			<UserProfileSkeleton key="route" />,
			<UserProfile key="empty" user={{ ...artist, links: [] }} />,
			<UserProfile key="few" user={{ ...artist, links: [link, link] }} />,
			<UserProfile key="many" user={{ ...artist, links: Array(6).fill(link) }} />,
		]) {
			const html = renderToString(loading);
			const doc = new DOMParser().parseFromString(html, "text/html");
			expect(doc.querySelectorAll(
				'[data-slot="profile-links-skeleton"] > [data-slot="skeleton"]',
			)).toHaveLength(3);
		}
	});

	it("includes artwork placeholders in the server output before browser measurements", () => {
		const html = renderToString(<PortfolioContentSkeleton />);
		const document = new DOMParser().parseFromString(html, "text/html");
		const grids = document.querySelectorAll(
			'[data-slot="portfolio-grid-skeleton"]',
		);
		expect(grids.length).toBeGreaterThan(0);
		for (const grid of grids)
			expect(grid.querySelector('[data-slot="skeleton"]')).not.toBeNull();
	});
});
