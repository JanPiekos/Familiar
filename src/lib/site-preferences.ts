import { useSyncExternalStore } from "react";
import type { BeforeSend } from "@vercel/analytics/react";
import { compareVersions } from "./release-notes";

export const cookieSettingsEvent = "familiar:cookie-settings";

function preference(key: string) {
	const listeners = new Set<() => void>();
	let fallback: string | undefined;

	function read() {
		if (fallback !== undefined) return fallback;
		try {
			return window.localStorage.getItem(key);
		} catch {
			return null;
		}
	}

	function notify() {
		for (const listener of listeners) listener();
	}

	function onStorage(event: StorageEvent) {
		if (event.key === key || event.key === null) {
			fallback = undefined;
			notify();
		}
	}

	function subscribe(listener: () => void) {
		if (!listeners.size) window.addEventListener("storage", onStorage);
		listeners.add(listener);
		return () => {
			listeners.delete(listener);
			if (!listeners.size) window.removeEventListener("storage", onStorage);
		};
	}

	function save(value: string) {
		try {
			window.localStorage.setItem(key, value);
			fallback = undefined;
		} catch {
			// A browser may disable persistence. Remember the choice for this page.
			fallback = value;
		}
		notify();
	}

	return { read, subscribe, save };
}

const analytics = preference("familiar.analytics.v1");
const seen = preference("familiar.release.seen");
const serverValue = () => undefined;

export function useSitePreferences() {
	const choice = useSyncExternalStore(
		analytics.subscribe,
		analytics.read,
		serverValue,
	);
	const version = useSyncExternalStore(seen.subscribe, seen.read, serverValue);
	return { choice, version };
}

export function setAnalytics(choice: "accepted" | "declined") {
	analytics.save(choice);
}

// The analytics script can outlive its React component after opting out.
export const checkAnalyticsConsent: BeforeSend = (event) =>
	analytics.read() === "accepted" ? event : null;

export function isNewRelease(version: string, seenVersion: string | null) {
	return (
		!seenVersion ||
		!/^\d+\.\d+\.\d+$/.test(seenVersion) ||
		compareVersions(version, seenVersion) > 0
	);
}

export function markReleaseSeen(version: string) {
	if (isNewRelease(version, seen.read())) seen.save(version);
}
