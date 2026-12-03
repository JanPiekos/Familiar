import { IconFolder1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFolder1";
import { IconHeart } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconHeart";
import { IconImages1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImages1";
import { IconPaintBrush } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPaintBrush";
import { IconStar } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconStar";
import { useSyncExternalStore } from "react";

export const folderIcons = {
	folder: IconFolder1,
	brush: IconPaintBrush,
	image: IconImages1,
	star: IconStar,
	heart: IconHeart,
};
export type FolderIconId = keyof typeof folderIcons;

const changeEvent = "familiar:folder-icon-changed";
const sessionIcons = new Map<string, FolderIconId>();

function storageKey(folderId: string) {
	return `familiar:folder-icon:${folderId}`;
}

function defaultIcon(): FolderIconId {
	return "folder";
}

function readFolderIcon(folderId: string): FolderIconId {
	const sessionIcon = sessionIcons.get(folderId);
	if (sessionIcon) return sessionIcon;
	try {
		const value = window.localStorage.getItem(storageKey(folderId));
		if (value && Object.hasOwn(folderIcons, value))
			return value as FolderIconId;
	} catch {
		// Browser storage can be unavailable in private browsing.
	}
	return defaultIcon();
}

function subscribe(notify: () => void) {
	window.addEventListener(changeEvent, notify);
	window.addEventListener("storage", notify);
	return () => {
		window.removeEventListener(changeEvent, notify);
		window.removeEventListener("storage", notify);
	};
}

export function useFolderIcon(folderId: string) {
	return useSyncExternalStore(
		subscribe,
		() => readFolderIcon(folderId),
		defaultIcon,
	);
}

export function saveFolderIcon(folderId: string, icon: FolderIconId) {
	const key = storageKey(folderId);
	try {
		if (icon === "folder") window.localStorage.removeItem(key);
		else window.localStorage.setItem(key, icon);
		sessionIcons.delete(folderId);
	} catch {
		sessionIcons.set(folderId, icon);
	}
	window.dispatchEvent(new Event(changeEvent));
}
