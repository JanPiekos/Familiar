export const PROFILE_BADGE_IDS = [
	"premium",
	"verified",
	"pioneer",
	"artist",
	"helper",
	"bug",
] as const;
export type ProfileBadgeId = (typeof PROFILE_BADGE_IDS)[number];
export const PROFILE_BADGE_LIMIT = 3;
export const PROFILE_BADGE_PREVIEW_LIMIT = 6;
export const PROFILE_BADGE_CATEGORIES = [
	"membership",
	"community",
	"achievements",
] as const;
export type ProfileBadgeCategory = (typeof PROFILE_BADGE_CATEGORIES)[number];

export type BadgeAccount = {
	userId: string;
	isPremium: boolean;
	isVerified: boolean;
};

export function isProfileBadgeId(value: unknown): value is ProfileBadgeId {
	return (
		typeof value === "string" &&
		PROFILE_BADGE_IDS.includes(value as ProfileBadgeId)
	);
}

// These four awards are sample choices until the third-party API supports badges.
// Account-status badges always follow the actual account flags.
export function availableProfileBadges(
	account: Pick<BadgeAccount, "isPremium" | "isVerified">,
): ProfileBadgeId[] {
	return PROFILE_BADGE_IDS.filter((id) =>
		id === "premium"
			? account.isPremium
			: id === "verified"
				? account.isVerified
				: true,
	);
}

export function defaultProfileBadges(
	account: Pick<BadgeAccount, "isPremium" | "isVerified">,
): ProfileBadgeId[] {
	return availableProfileBadges(account).filter(
		(id) => id === "premium" || id === "verified",
	);
}

export function normalizeProfileBadges(
	value: readonly unknown[],
	available: readonly ProfileBadgeId[],
): ProfileBadgeId[] {
	const allowed = new Set(available);
	return [...new Set(value)]
		.filter(
			(id): id is ProfileBadgeId => isProfileBadgeId(id) && allowed.has(id),
		)
		.slice(0, PROFILE_BADGE_LIMIT);
}

export function equalProfileBadges(
	a: readonly ProfileBadgeId[] = [],
	b: readonly ProfileBadgeId[] = [],
) {
	return a.length === b.length && a.every((id, index) => id === b[index]);
}

export const PROFILE_BADGES_CHANGED = "familiar:profile-badges-changed";
export const profileBadgeStorageKey = (userId: string) =>
	`familiar:profile-badges:v1:${encodeURIComponent(userId)}`;

export function readProfileBadgePreference(userId: string): string | null {
	if (!userId || typeof window === "undefined") return null;
	try {
		return window.localStorage.getItem(profileBadgeStorageKey(userId));
	} catch {
		return null;
	}
}

export function parseProfileBadgePreference(
	raw: string | null,
	account: Pick<BadgeAccount, "isPremium" | "isVerified">,
): ProfileBadgeId[] {
	if (raw !== null) {
		try {
			const value: unknown = JSON.parse(raw);
			if (Array.isArray(value))
				return normalizeProfileBadges(value, availableProfileBadges(account));
		} catch {
			/* Ignore corrupt or obsolete browser data. */
		}
	}
	return defaultProfileBadges(account);
}

export function saveProfileBadgePreference(
	account: BadgeAccount,
	ids: readonly ProfileBadgeId[],
) {
	if (!account.userId || typeof window === "undefined")
		throw new Error("Badge preferences require an account and browser.");
	const available = new Set(availableProfileBadges(account));
	if (
		ids.length > PROFILE_BADGE_LIMIT ||
		new Set(ids).size !== ids.length ||
		ids.some((id) => !available.has(id))
	) {
		throw new Error("Choose up to three available badges without duplicates.");
	}
	// Persist before notifying readers, so a failed write never appears saved.
	window.localStorage.setItem(
		profileBadgeStorageKey(account.userId),
		JSON.stringify(ids),
	);
	window.dispatchEvent(new Event(PROFILE_BADGES_CHANGED));
	return [...ids];
}
