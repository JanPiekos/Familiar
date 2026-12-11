import { useSyncExternalStore } from "react";
import { KI_PROFILE_ID } from "./profile-preview";

export const paperColors = ["butter", "rose", "mint", "sky", "lavender"] as const;
export type PaperColor = (typeof paperColors)[number];
const defaultPaperColor: PaperColor = "butter";

const preferenceKey = `familiar:thought-appearance:${KI_PROFILE_ID}`;

function readPreference(): PaperColor {
	try {
		const stored = window.localStorage.getItem(preferenceKey);
		return paperColors.find((color) => color === stored) ?? defaultPaperColor;
	} catch {
		return defaultPaperColor;
	}
}

function subscribe(notify: () => void) {
	function onStorage(event: StorageEvent) {
		if (event.key === preferenceKey || event.key === null) notify();
	}
	window.addEventListener("storage", onStorage);
	window.addEventListener(preferenceKey, notify);
	return () => {
		window.removeEventListener("storage", onStorage);
		window.removeEventListener(preferenceKey, notify);
	};
}

export function useThoughtPaperColor(): PaperColor {
	return useSyncExternalStore(subscribe, readPreference, () => defaultPaperColor);
}

export function saveThoughtPaperColor(color: PaperColor) {
	window.localStorage.setItem(preferenceKey, color);
	window.dispatchEvent(new Event(preferenceKey));
}
