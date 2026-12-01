import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
	OutlineBookmark,
	OutlineDribbble,
	OutlineHeart,
} from "@/components/icons/icons";

export function useAvailableFeeds(isMe: boolean) {
	const { t } = useTranslation();

	const availableFeeds = useMemo(() => {
		const feeds = [];
		feeds.push({
			id: "portfolio",
			label: t("components.profile.tabs.portfolio", "Portfolio"),
			icon: OutlineDribbble,
		});
		if (isMe) {
			feeds.push({
				id: "saved",
				label: t("components.profile.tabs.saved", "Saved"),
				icon: OutlineBookmark,
			});
			feeds.push({
				id: "liked",
				label: t("components.profile.tabs.liked", "Liked"),
				icon: OutlineHeart,
			});
		}
		return feeds;
	}, [isMe, t]);

	return availableFeeds;
}
