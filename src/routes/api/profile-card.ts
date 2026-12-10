import { createFileRoute } from "@tanstack/react-router";
import { ApiFetchError, apiFetch } from "@/lib/fetch";
import type { TUserResponse } from "@/types/user";

export const Route = createFileRoute("/api/profile-card")({
	server: {
		handlers: {
			GET: async ({ request }) => {
				const username =
					new URL(request.url).searchParams.get("username") ?? "";
				if (!/^[\w]{1,64}$/.test(username))
					return new Response(null, { status: 400 });
				try {
					const profile = await apiFetch<TUserResponse>(
						`/users/${encodeURIComponent(username)}`,
						{
							withAuth: false,
							signal: AbortSignal.timeout(5000),
						},
					);
					const { renderProfileCard } = await import(
						"@/lib/profile-card.server"
					);
					const png = await renderProfileCard(profile);
					return new Response(new Uint8Array(png), {
						headers: {
							"Content-Type": "image/png",
							"Cache-Control":
								"public, max-age=300, s-maxage=3600, stale-while-revalidate=3600",
						},
					});
				} catch (error) {
					if (error instanceof ApiFetchError && error.status === 404)
						return new Response(null, { status: 404 });
					return new Response(null, {
						status: 302,
						headers: { Location: "/og-image.png", "Cache-Control": "no-store" },
					});
				}
			},
		},
	},
});
