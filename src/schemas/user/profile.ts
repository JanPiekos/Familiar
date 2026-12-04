import { z } from "zod";
import { PROFILE_BADGE_IDS, PROFILE_BADGE_LIMIT } from "@/lib/profile-badges";

const username = z
	.string()
	.trim()
	.refine(
		(value) => value.length === 0 || /^[a-zA-Z0-9_]{3,32}$/.test(value),
		"Username must be 3-32 characters and contain only letters, numbers, and underscores.",
	);

const displayName = z
	.string()
	.trim()
	.max(100, "Display name must be at most 100 characters.");

const bio = z.string().trim().max(150, "Bio must be at most 150 characters.");

export const profileFieldsSchema = z.object({
	username,
	display_name: displayName,
	bio,
});

export const profileSettingsSchema = profileFieldsSchema.extend({
	// Settings displays the stored handle, which may predate the signup rules.
	username: z.string().trim(),
	// Local preview preference; never included in the third-party API payload.
	featured_badges: z
		.array(z.enum(PROFILE_BADGE_IDS))
		.max(PROFILE_BADGE_LIMIT)
		.refine(
			(ids) => new Set(ids).size === ids.length,
			"Choose each badge only once.",
		)
		.optional(),
	bio: bio.optional(),
	avatar_url: z.string().optional(),
	cover_url: z.string().optional(),
	accent_color: z.string().optional(),
});
