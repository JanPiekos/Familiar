import { useSyncExternalStore } from "react";

const changeEvent = "familiar:inbox-preference";
const sessionValues = new Map<string, boolean>();

function subscribe(notify: () => void) {
	window.addEventListener(changeEvent, notify);
	window.addEventListener("storage", notify);
	return () => {
		window.removeEventListener(changeEvent, notify);
		window.removeEventListener("storage", notify);
	};
}

export function useInboxPreference(
	viewer: string,
	key: "grouped" | "previews",
) {
	const storageKey = `familiar.notifications.${viewer}.${key}`;
	const value = useSyncExternalStore(
		subscribe,
		() => {
			const fallback = sessionValues.get(storageKey);
			if (fallback !== undefined) return fallback;
			try {
				return localStorage.getItem(storageKey) !== "false";
			} catch {
				return true;
			}
		},
		() => true,
	);

	function setValue(next: boolean) {
		try {
			localStorage.setItem(storageKey, String(next));
			sessionValues.delete(storageKey);
		} catch {
			// Keep the inbox and settings in sync even when storage is disabled.
			sessionValues.set(storageKey, next);
		}
		window.dispatchEvent(new Event(changeEvent));
		return !sessionValues.has(storageKey);
	}
	return [value, setValue] as const;
}
