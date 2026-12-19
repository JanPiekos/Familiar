import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { useProfileContent } from "@/hooks/user/use-profile-content";
import {
	getMyPortfolioPosts,
	getArtistPortfolioPosts,
} from "@/api/portfolio/posts/post";
import {
	getMyCatalogs,
	getArtistCatalogs,
} from "@/api/portfolio/catalogs/catalog";
import { useAuth } from "@/providers/auth";

vi.mock("@/api/portfolio/posts/post");
vi.mock("@/api/portfolio/catalogs/catalog");
vi.mock("@/providers/auth");
afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

it("keeps a visitor's saved state private when accounts change", async () => {
	const client = new QueryClient();
	const wrapper = ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={client}>{children}</QueryClientProvider>
	);
	const signIn = (userId: string) =>
		vi.mocked(useAuth).mockReturnValue({
			user: { userId, username: userId },
		} as ReturnType<typeof useAuth>);
	signIn("first");
	vi.mocked(getArtistCatalogs).mockResolvedValue([]);
	vi.mocked(getArtistPortfolioPosts)
		.mockResolvedValueOnce({
			content: [{ id: "art", bookmarkedByCurrentUser: true }],
			last: true,
		})
		.mockResolvedValueOnce({
			content: [{ id: "art", bookmarkedByCurrentUser: false }],
			last: true,
		});
	const { result, rerender } = renderHook(
		() => useProfileContent("ki", "artist", "portfolio"),
		{ wrapper },
	);
	const saved = () => result.current.data?.portfolioPosts[0]?.bookmarkedByCurrentUser;
	await waitFor(() => expect(saved()).toBe(true));
	signIn("second");
	rerender();
	expect(saved()).toBeUndefined();
	await waitFor(() => expect(saved()).toBe(false));
});

it.each([true, false])(
	"uses the backend page size and appends until the last page (owner: %s)",
	async (owner) => {
		vi.mocked(useAuth).mockReturnValue({
			user: owner ? { userId: "artist" } : null,
		} as ReturnType<typeof useAuth>);
		const loadPosts = vi.mocked(
			owner ? getMyPortfolioPosts : getArtistPortfolioPosts,
		);
		const loadFolders = vi.mocked(owner ? getMyCatalogs : getArtistCatalogs);
		loadFolders.mockResolvedValue([{ id: "folder", name: "Sketches" }]);
		loadPosts
			.mockResolvedValueOnce({
				content: ["1", "2", "3", "4", "5"].map((id) => ({ id })),
				totalPages: 2,
			})
			.mockResolvedValueOnce({
				content: [{ id: "5" }, { id: "6" }],
				last: true,
			});
		const client = new QueryClient();
		const wrapper = ({ children }: { children: ReactNode }) => (
			<QueryClientProvider client={client}>{children}</QueryClientProvider>
		);
		const { result } = renderHook(
			() => useProfileContent("ki", "artist", "portfolio"),
			{ wrapper },
		);
		await waitFor(() => expect(result.current.hasNextPage).toBe(true));
		expect(result.current.data?.portfolioPosts).toHaveLength(5);
		expect(loadPosts).toHaveBeenCalledTimes(1);
		await act(async () => {
			await result.current.fetchNextPage();
		});
		await waitFor(() => expect(result.current.hasNextPage).toBe(false));
		expect(loadPosts.mock.calls.map((args) => args.at(-1))).toEqual([
			{ page: 0 },
			{ page: 1 },
		]);
		expect(result.current.data?.portfolioPosts.map((post) => post.id)).toEqual([
			"1",
			"2",
			"3",
			"4",
			"5",
			"6",
		]);
		expect(result.current.data?.folders[0]?.id).toBe("folder");
		expect(loadFolders).toHaveBeenCalledTimes(1);
	},
);
