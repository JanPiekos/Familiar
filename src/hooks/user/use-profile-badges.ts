import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
	availableProfileBadges,
	parseProfileBadgePreference,
	PROFILE_BADGES_CHANGED,
	profileBadgeStorageKey,
	readProfileBadgePreference,
	saveProfileBadgePreference,
	type BadgeAccount,
	type ProfileBadgeId,
} from "@/lib/profile-badges";

const serverSnapshot = () => null;

export function useProfileBadges(account?: BadgeAccount | null) {
	const userId = account?.userId ?? "";
	const isPremium = account?.isPremium === true;
	const isVerified = account?.isVerified === true;
	const subscribe = useCallback(
		(notify: () => void) => {
			const onStorage = (event: StorageEvent) => {
				if (event.key === null || event.key === profileBadgeStorageKey(userId))
					notify();
			};
			window.addEventListener("storage", onStorage);
			window.addEventListener(PROFILE_BADGES_CHANGED, notify);
			return () => {
				window.removeEventListener("storage", onStorage);
				window.removeEventListener(PROFILE_BADGES_CHANGED, notify);
			};
		},
		[userId],
	);
	const snapshot = useCallback(
		() => readProfileBadgePreference(userId),
		[userId],
	);
	const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
	const available = useMemo(
		() => availableProfileBadges({ isPremium, isVerified }),
		[isPremium, isVerified],
	);
	const selected = useMemo(
		() => parseProfileBadgePreference(raw, { isPremium, isVerified }),
		[raw, isPremium, isVerified],
	);
	const save = useCallback(
		(ids: readonly ProfileBadgeId[]) =>
			saveProfileBadgePreference({ userId, isPremium, isVerified }, ids),
		[userId, isPremium, isVerified],
	);
	const collection = useMemo(
		() => [...selected, ...available.filter((id) => !selected.includes(id))],
		[selected, available],
	);
	return { available, selected, collection, save };
}
