import { apiFetch } from "@/lib/fetch";
import type { TPagination } from "@/types/pagination";
import type {
	ProfileLink,
	ProfileThoughtData,
	SpokenLanguage,
	TUserResponse,
} from "@/types/user";

export async function getUsersByFilter({
	page,
	pageSize,
	signal,
}: {
	page: number;
	pageSize: number;
	signal?: AbortSignal;
}) {
	return apiFetch<TPagination<TUserResponse>>("users", {
		params: { page, size: pageSize },
		signal,
	});
}

export async function getUserById(userId: string) {
	return apiFetch<TUserResponse>(`users/id/${encodeURIComponent(userId)}`);
}

export async function getUserByUsername(username: string) {
	return apiFetch<TUserResponse>(`users/${encodeURIComponent(username)}`);
}

export async function getCurrentUser() {
	return apiFetch<TUserResponse>(`users/me`);
}

// UpdateProfileRequest from the v1 OpenAPI contract. Null means unchanged.
export interface UpdateProfileRequest {
	bio?: string;
	avatarMultimediaId?: string;
	coverMultimediaId?: string;
	displayName?: string;
	pronouns?: string;
	timeZone?: string;
	links?: ProfileLink[];
	spokenLanguages?: SpokenLanguage[];
	paymentLinks?: ProfileLink[];
}

export function updateMyProfile(input: UpdateProfileRequest) {
	return apiFetch<TUserResponse>("users/me", {
		apiVersion: "v1",
		method: "PATCH",
		body: JSON.stringify(input),
	});
}

export type FollowState = {
	following: boolean;
	followerCount: number;
	followingCount: number;
};
export type Relationship = Omit<FollowState, "following"> & {
	userId: string;
	following?: boolean;
	followsYou?: boolean;
	blocking?: boolean;
};
export const getRelationship = (id: string) =>
	apiFetch<Relationship>(`users/${encodeURIComponent(id)}/relationship`);
export const setFollowing = (id: string, follow: boolean) =>
	apiFetch<FollowState>(`users/${encodeURIComponent(id)}/follow`, {
		method: follow ? "PUT" : "DELETE",
	});
export const setBlocked = (id: string, block: boolean) =>
	apiFetch<void>(`users/${encodeURIComponent(id)}/block`, {
		method: block ? "PUT" : "DELETE",
	});
export const listBlocks = (page: number) =>
	apiFetch<TPagination<{ userId: string; blockedAt: string }>>(
		"users/me/blocks",
		{ params: { page } },
	);
export const usernameAvailability = (username: string, signal?: AbortSignal) =>
	apiFetch<{ username: string; available: boolean; nextAllowedAt?: string }>(
		"users/me/username-availability",
		{ params: { username }, signal },
	);
export const changeUsername = (username: string) =>
	apiFetch<{ username: string; nextAllowedAt?: string }>("users/me/username", {
		method: "PUT",
		body: JSON.stringify({ username }),
	});
export const saveThought = (text: string) =>
	apiFetch<ProfileThoughtData>("users/me/thought", {
		method: "PUT",
		body: JSON.stringify({ text: text.trim() }),
	});
export const removeThought = () =>
	apiFetch<void>("users/me/thought", { method: "DELETE" });
