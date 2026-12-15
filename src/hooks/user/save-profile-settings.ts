import { uploadProfileImage } from "@/api/media/profile-media";
import {
	changeUsername,
	type UpdateProfileRequest,
	updateMyProfile,
} from "@/api/users";
import type { ProfileEditorValues } from "@/components/layout/profile/profile-editor";
import { checkImageSize, UsernameSaveError } from "@/lib/profile-error";
import {
	profileSettingsSchema,
	validProfileUsername,
} from "@/schemas/user/profile";

export async function saveProfileSettings({
	values,
	initialValues,
}: {
	values: ProfileEditorValues;
	initialValues: ProfileEditorValues;
}) {
	const parsed = profileSettingsSchema.parse({
		...values,
		isPremium: initialValues.isPremium,
	});
	if (!validProfileUsername(parsed.username, initialValues.username)) {
		throw new Error("Username must be 3-32 letters, digits or underscores.");
	}
	if ((parsed.accent_color ?? "") !== (initialValues.accent_color ?? "")) {
		throw new Error("Accent changes are not supported by this form.");
	}
	for (const field of ["avatar_url", "cover_url"] as const) {
		if (initialValues[field] && !parsed[field]) {
			throw new Error(
				"Removing an existing avatar or cover is not supported by the profile API yet. Restore the image or choose a replacement before saving.",
			);
		}
	}
	// Check both drafts before queuing either upload.
	const changes = (
		[
			["avatar_url", "avatarMultimediaId"],
			["cover_url", "coverMultimediaId"],
		] as const
	).flatMap(([field, key]) => {
		const src = parsed[field];
		return src && src !== initialValues[field] ? [{ field, key, src }] : [];
	});
	await Promise.all(
		changes.map(({ src, field }) => checkImageSize(src, field === "cover_url")),
	);
	const input: UpdateProfileRequest = {};
	if (parsed.display_name !== initialValues.display_name.trim())
		input.displayName = parsed.display_name;
	for (const key of ["timeZone", "pronouns"] as const) {
		if (parsed[key] !== undefined && parsed[key] !== (initialValues[key] ?? ""))
			input[key] = parsed[key];
	}
	if (
		parsed.spokenLanguages &&
		JSON.stringify(parsed.spokenLanguages) !==
			JSON.stringify(initialValues.spokenLanguages ?? [])
	)
		input.spokenLanguages = parsed.spokenLanguages;
	for (const key of ["links", "paymentLinks"] as const) {
		if (
			parsed[key] &&
			JSON.stringify(parsed[key]) !== JSON.stringify(initialValues[key] ?? [])
		)
			input[key] = parsed[key];
	}
	if ((parsed.bio ?? "") !== (initialValues.bio ?? ""))
		input.bio = parsed.bio ?? "";
	await Promise.all(
		changes.map(async ({ key, src }) => {
			input[key] = await uploadProfileImage(src);
		}),
	);
	// Validate and save the profile before spending a username change on a three-hour cooldown.
	const response = Object.keys(input).length
		? await updateMyProfile(input)
		: null;
	if (
		response &&
		input.bio !== undefined &&
		(response.bio ?? "") !== input.bio
	) {
		throw new Error(
			"The server returned a different bio than the one submitted. Your edits have been kept; the save could not be confirmed.",
		);
	}
	if (parsed.username === initialValues.username.trim()) return response;
	try {
		const { username } = await changeUsername(parsed.username);
		return response ? { ...response, username } : { username };
	} catch (error) {
		throw new UsernameSaveError(error, response);
	}
}
