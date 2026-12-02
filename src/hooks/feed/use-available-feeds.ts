import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { IconBookmark } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBookmark";
import { IconDribbble } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconDribbble";
import { IconHeart } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconHeart";

export function useAvailableFeeds(isMe: boolean) {
	const { t } = useTranslation();

	const availableFeeds = useMemo(() => {
		const feeds = [];
		feeds.push({
			id: "portfolio",
			label: t("components.profile.tabs.portfolio", "Portfolio"),
			icon: IconDribbble,
		});
		if (isMe) {
			feeds.push({
				id: "saved",
				label: t("components.profile.tabs.saved", "Saved"),
				icon: IconBookmark,
			});
			feeds.push({
				id: "liked",
				label: t("components.profile.tabs.liked", "Liked"),
				icon: IconHeart,
			});
		}
		return feeds;
	}, [isMe, t]);

	return availableFeeds;
}
