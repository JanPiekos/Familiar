import { IconFolder1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFolder1";
import { IconHeart } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconHeart";
import { IconImages1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImages1";
import { IconPaintBrush } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPaintBrush";
import { IconStar } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconStar";
import { useMemo, useSyncExternalStore } from "react";

import { isHexColor } from "@/lib/colors";

export const folderIcons = {
	folder: IconFolder1,
	brush: IconPaintBrush,
	image: IconImages1,
	star: IconStar,
	heart: IconHeart,
};
export type FolderIconId = keyof typeof folderIcons;

export type FolderAppearance = { icon: FolderIconId; color: string | null };
export const defaultFolderAppearance: FolderAppearance = {
	icon: "folder",
	color: null,
};

const changeEvent = "familiar:folder-icon-changed";
const sessionChoices = new Map<string, string>();

function readChoice(key: string) {
	const sessionChoice = sessionChoices.get(key);
	if (sessionChoice) return sessionChoice;
	try {
		return window.localStorage.getItem(key) ?? "folder";
	} catch {
		return "folder";
	}
}

function subscribe(notify: () => void) {
	window.addEventListener(changeEvent, notify);
	window.addEventListener("storage", notify);
	return () => {
		window.removeEventListener(changeEvent, notify);
		window.removeEventListener("storage", notify);
	};
}

export function useFolderAppearance(folderId: string): FolderAppearance {
	const key = `familiar:folder-icon:${folderId}`;
	const choice = useSyncExternalStore(
		subscribe,
		() => readChoice(key),
		() => "folder",
	);
	return useMemo(() => {
		// Earlier versions stored just the icon name.
		const [icon, color] = choice.split(":");
		return {
			icon:
				icon && Object.hasOwn(folderIcons, icon)
					? (icon as FolderIconId)
					: "folder",
			color: color && isHexColor(color) ? color : null,
		};
	}, [choice]);
}

export function saveFolderAppearance(
	folderId: string,
	{ icon, color }: FolderAppearance,
) {
	const key = `familiar:folder-icon:${folderId}`;
	const choice = color ? `${icon}:${color}` : icon;
	try {
		if (choice === "folder") window.localStorage.removeItem(key);
		else window.localStorage.setItem(key, choice);
		sessionChoices.delete(key);
	} catch {
		sessionChoices.set(key, choice);
	}
	window.dispatchEvent(new Event(changeEvent));
}
