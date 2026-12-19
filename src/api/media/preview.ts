import { apiFetch, apiUrl } from "@/lib/fetch";
import type { PortfolioPostImageResponse } from "@/api/portfolio/posts/post-types";
export type PreviewSize = 256 | 512 | 1024 | 2048;
export function mediaPreview(id: string, size: PreviewSize) {
	return apiUrl(`media/${encodeURIComponent(id)}/preview?size=${size}`);
}
export function folderImage(
	full?: { id?: string; path?: string },
	thumbnail?: { path?: string },
) {
	return (
		full?.path || (full?.id ? mediaPreview(full.id, 1024) : thumbnail?.path)
	);
}
export function postPreview(
	image?: PortfolioPostImageResponse,
	size: PreviewSize = 512,
) {
	if (image?.mediaType === "VIDEO") return image.thumbnail?.path;
	if (image?.fullSize?.id) return mediaPreview(image.fullSize.id, size);
	return image?.fullSize?.path || image?.thumbnail?.path;
}
export async function getOriginal(id: string) {
	const result = await apiFetch<{ url: string }>(
		`media/${encodeURIComponent(id)}/original`,
	);
	const url = new URL(result.url);
	if (url.protocol !== "https:" || url.username || url.password)
		throw new Error("Invalid media URL");
	return url.href;
}
