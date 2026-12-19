import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UsernameSaveError } from "@/lib/profile-error";
import type { TUserResponse } from "@/types/user";
import { saveProfileSettings } from "./save-profile-settings";
import { toUserProfile } from "./use-user";

export function replaceProfileUsername(previous: string, username: string) {
	const segments = window.location.pathname.split("/");
	const index = segments.indexOf("user") + 1;
	if (
		!index ||
		segments[index]?.toLowerCase() !== previous.toLowerCase() ||
		previous === username
	)
		return false;
	segments[index] = encodeURIComponent(username);
	window.location.replace(
		segments.join("/") + window.location.search + window.location.hash,
	);
	return true;
}

export function useUpdateProfile(currentUser?: TUserResponse | null) {
	const queryClient = useQueryClient();
	async function cacheProfile(profile: TUserResponse) {
		const user = toUserProfile(profile, true);
		const publicUser = toUserProfile(profile);
		// Cancel older reads so they cannot overwrite the saved profile.
		await queryClient.cancelQueries({ queryKey: ["users"] });
		queryClient.setQueryData(["users", "me"], publicUser);
		queryClient.setQueryData(["users", "session", user.userId], user);
		queryClient.setQueryData(["users", "id", user.userId], publicUser);
		queryClient.setQueryData(["users", "username", user.username], publicUser);
	}
	return useMutation({
		mutationFn: saveProfileSettings,
		onSuccess: async (response, { initialValues }) => {
			if (!response) return;
			const profile =
				"userId" in response
					? response
					: currentUser && { ...currentUser, username: response.username };
			if (profile) await cacheProfile(profile);
			const old = initialValues.username.trim();
			if (old === response.username) return;
			queryClient.removeQueries({
				predicate: ({ queryKey: key }) =>
					key[0] === "users" &&
					key[1] === "username" &&
					typeof key[2] === "string" &&
					key[2] !== response.username &&
					key[2].toLowerCase() === old.toLowerCase(),
			});
			queryClient.removeQueries({ queryKey: ["username-check"] });
			await Promise.all(
				[["portfolio"], ["profile-content"]].map((queryKey) =>
					queryClient.invalidateQueries({ queryKey, refetchType: "none" }),
				),
			);
		},
		onError: async (error) => {
			if (error instanceof UsernameSaveError && error.savedProfile)
				await cacheProfile(error.savedProfile);
		},
	});
}
