import { z } from "zod";
import { paymentLinksSchema } from "@/lib/payment-methods";
import { PROFILE_BADGE_IDS, PROFILE_BADGE_LIMIT } from "@/lib/profile-badges";
export const PROFILE_LIMITS = {
	displayName: 32,
	pronouns: 50,
	bio: 150,
	premiumBio: 300,
	languages: 5,
	links: 10,
	linkLabel: 80,
	linkUrl: 2048,
} as const;

export function validZone(zone: string) {
	try {
		new Intl.DateTimeFormat("en", { timeZone: zone });
		return !/^[+-]/.test(zone);
	} catch {
		return false;
	}
}
export const profileLinksSchema = z
	.array(
		z.object({
			label: z.string().trim().min(1).max(PROFILE_LIMITS.linkLabel),
			url: z
				.string()
				.trim()
				.max(PROFILE_LIMITS.linkUrl)
				.refine((value) => {
					try {
						const u = new URL(value);
						return /^https?:\/\//i.test(value) && !u.username && !u.password;
					} catch {
						return false;
					}
				}),
		}),
	)
	.max(PROFILE_LIMITS.links);
export const levels = [
	"native",
	"fluent",
	"communicative",
	"learning",
	"basic",
] as const;
export const languagesSchema = z
	.array(
		z.object({
			locale: z
				.string()
				.trim()
				.refine((value) => {
					try {
						return Intl.getCanonicalLocales(value).length === 1;
					} catch {
						return false;
					}
				}),
			experience: z.enum(levels),
		}),
	)
	.max(PROFILE_LIMITS.languages)
	.refine(
		(rows) =>
			new Set(rows.map((row) => row.locale.toLowerCase())).size === rows.length,
	);
export const usernamePattern = /^[a-zA-Z0-9_]{3,32}$/;
export function validProfileUsername(value: string, initial: string) {
	return value.trim() === initial.trim() || usernamePattern.test(value.trim());
}
const username = z
	.string()
	.trim()
	.refine(
		(value) => value.length === 0 || usernamePattern.test(value),
		"Username must be 3-32 characters and contain only letters, numbers, and underscores.",
	);

const displayName = z
	.string()
	.trim()
	.max(
		PROFILE_LIMITS.displayName,
		`Display name must be at most ${PROFILE_LIMITS.displayName} characters.`,
	);

const bio = z
	.string()
	.trim()
	.max(PROFILE_LIMITS.bio, "Bio must be at most 150 characters.");

export const profileFieldsSchema = z.object({
	username,
	display_name: displayName,
	bio,
});

export const profileSettingsSchema = profileFieldsSchema
	.extend({
		isPremium: z.boolean().optional(),
		// Only changed handles must follow today's rules. The editor checks against its saved baseline.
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
		bio: z.string().trim().max(PROFILE_LIMITS.premiumBio).optional(),
		display_name: displayName.min(1),
		pronouns: z.string().trim().max(PROFILE_LIMITS.pronouns).optional(),
		timeZone: z
			.string()
			.trim()
			.refine((zone) => !zone || validZone(zone))
			.optional(),
		spokenLanguages: languagesSchema.optional(),
		paymentLinks: paymentLinksSchema.optional(),
		links: profileLinksSchema.optional(),
		avatar_url: z.string().optional(),
		cover_url: z.string().optional(),
		accent_color: z.string().optional(),
	})
	.refine(
		(value) =>
			value.isPremium || !value.bio || value.bio.length <= PROFILE_LIMITS.bio,
		{
			path: ["bio"],
			message: "Bio must be at most 150 characters.",
		},
	);
