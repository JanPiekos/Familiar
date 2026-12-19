import { apiFetch } from "@/lib/fetch";
import type { TPagination } from "@/types/pagination";
import { normalizePortfolioPost } from "./normalize-post";
import type { PortfolioPostApiResponse } from "./post-types";
export type PostComment = {
	id: string;
	postId: string;
	authorId?: string;
	parentCommentId?: string;
	text?: string;
	deleted: boolean;
	replyCount?: number;
	createdAt: string;
	editedAt?: string;
};
const postPath = (postId: string) =>
	"portfolio/posts/" + encodeURIComponent(postId);
const commentPath = (id: string) =>
	"portfolio/comments/" + encodeURIComponent(id);
export function setLike(postId: string, liked: boolean) {
	return apiFetch<{ liked: boolean; likeCount: number }>(
		postPath(postId) + "/like",
		{ method: liked ? "PUT" : "DELETE" },
	);
}
export function setBookmark(postId: string, bookmarked: boolean) {
	return apiFetch<{ bookmarked: boolean }>(postPath(postId) + "/bookmark", {
		method: bookmarked ? "PUT" : "DELETE",
	});
}
export async function listBookmarks(page: number) {
	const result = await apiFetch<TPagination<PortfolioPostApiResponse>>(
		"portfolio/me/bookmarks",
		{ params: { page } },
	);
	return { ...result, content: result.content.map(normalizePortfolioPost) };
}
export function listComments(postId: string, page: number, parent?: string) {
	return apiFetch<TPagination<PostComment>>(
		postPath(postId) +
			"/comments" +
			(parent ? "/" + encodeURIComponent(parent) + "/replies" : ""),
		{ params: { page } },
	);
}
export function createComment(
	postId: string,
	text: string,
	parentCommentId?: string,
) {
	return apiFetch<PostComment>(postPath(postId) + "/comments", {
		method: "POST",
		body: JSON.stringify({ text: text.trim(), parentCommentId }),
	});
}
export function editComment(id: string, text: string) {
	return apiFetch<PostComment>(commentPath(id), {
		method: "PATCH",
		body: JSON.stringify({ text: text.trim() }),
	});
}
export function deleteComment(id: string) {
	return apiFetch<void>(commentPath(id), { method: "DELETE" });
}
