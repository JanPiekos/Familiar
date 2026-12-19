import { IconBookmark as FilledBookmark } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBookmark";
import { IconImages1 as FilledImages } from "@central-icons-react/round-filled-radius-3-stroke-2/IconImages1";
import { IconBookmark } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBookmark";
import { IconImages1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImages1";
import { useTranslation } from "react-i18next";

export function useAvailableFeeds(isMe: boolean) {
	const { t } = useTranslation();
	const feeds = [
		{
			id: "portfolio",
			label: t("components.profile.tabs.portfolio"),
			icon: IconImages1,
			activeIcon: FilledImages,
		},
	];
	if (isMe)
		feeds.push({
			id: "bookmarks",
			label: t("community.bookmarks"),
			icon: IconBookmark,
			activeIcon: FilledBookmark,
		});
	return feeds;
}
