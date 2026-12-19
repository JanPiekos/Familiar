import { dateFormatter, relativeFormatter } from "@/lib/formatters";
import type { InboxNotification } from "@/api/notifications";

export type ActivityGroup = {
	key: string;
	items: InboxNotification[];
	actorIds: string[];
};
type ActivityDay = { date: Date; groups: ActivityGroup[] };

// Inbox pages are newest first. Preserve that order and never group across local midnight.
export function groupNotifications(
	notices: InboxNotification[],
	groupSimilar: boolean,
) {
	const days = new Map<string, ActivityDay>();
	const seen = new Set<string>();
	const groups = new Map<string, ActivityGroup>();
	const actors = new Map<string, Set<string>>();
	for (const item of notices) {
		if (seen.has(item.id)) continue;
		seen.add(item.id);
		const date = new Date(item.createdAt);
		const day = date.toDateString();
		let section = days.get(day);
		if (!section) {
			section = { date, groups: [] };
			days.set(day, section);
		}
		let key = item.id;
		if (groupSimilar && item.actorUserIds.length) {
			if (item.type === "FOLLOW") key = `${day}-follow`;
			if (item.type === "LIKE" && item.targetType === "POST")
				key = `${day}-like-${[...item.actorUserIds].sort().join(",")}`;
		}
		let group = groups.get(key);
		if (!group) {
			group = { key, items: [], actorIds: [] };
			groups.set(key, group);
			section.groups.push(group);
		}
		group.items.push(item);
		let members = actors.get(key);
		if (!members) {
			members = new Set();
			actors.set(key, members);
		}
		for (const id of item.actorUserIds) {
			if (members.has(id)) continue;
			members.add(id);
			group.actorIds.push(id);
		}
	}
	return [...days.values()];
}

export function activityTime(value: string, now: Date, locale: string) {
	const elapsed = Math.max(0, now.getTime() - Date.parse(value));
	const time = relativeFormatter(locale);
	if (elapsed < 60000) return time.format(0, "second");
	if (elapsed < 3600000)
		return time.format(-Math.floor(elapsed / 60000), "minute");
	if (elapsed < 86400000)
		return time.format(-Math.floor(elapsed / 3600000), "hour");
	return dateFormatter(locale, {
		month: "short",
		day: "numeric",
	}).format(new Date(value));
}
