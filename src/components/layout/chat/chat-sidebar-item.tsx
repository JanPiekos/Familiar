import { useTranslation } from "react-i18next";
import UserAvatar from "@/components/layout/profile/avatar";
import { cn } from "@/lib/utils";
import { formatMessageTime, getConversationUser } from "./helpers";
import type { ChatSidebarItemProps } from "./types";

export function ChatSidebarItem({
	conversation,
	isActive,
	onSelect,
}: ChatSidebarItemProps) {
	const { t } = useTranslation();
	const user = getConversationUser(conversation);
	const unreadCount = conversation.unreadCount;
	const lastMessage =
		conversation.lastMessagePreview ||
		(conversation.lastMessageAt
			? t("ui.file_attachment")
			: t("ui.no_messages_yet"));
	const updatedAt = conversation.lastMessageAt ?? conversation.createdAt;
	const detailColor = isActive
		? "text-primary-foreground/80"
		: unreadCount
			? "text-foreground"
			: "text-muted-foreground";

	return (
		<button
			type="button"
			data-slot="conversation-row"
			onClick={onSelect}
			aria-current={isActive ? "true" : undefined}
			aria-label={t("ui.value0_value1_unread_messages", {
				defaultValue: "{{value0}}, {{value1}} unread messages",
				value0: user.displayName || user.username,
				value1: unreadCount,
			})}
			title={user.displayName || user.username}
			className={cn(
				"group/user-btn relative flex w-full cursor-pointer items-center gap-3 rounded-full p-1.5 pe-4 text-left transition-colors outline-none focus-visible:ring-ring/50 focus-visible:ring-[3px]",
				isActive
					? "bg-primary text-primary-foreground"
					: "text-foreground hover:bg-surface-2/70",
			)}
		>
			<div className="pointer-events-none flex w-full justify-between gap-3">
				<UserAvatar user={user} size="lg" />
				<div className="min-w-0 flex-1 self-center">
					<p
						className={cn(
							"truncate text-sm font-medium",
							unreadCount > 0 && "font-bold",
						)}
					>
						{user.displayName || user.username}
					</p>
					<p className={cn("mt-0.5 truncate text-xs", detailColor)}>
						{lastMessage}
					</p>
				</div>
				<div className="flex shrink-0 flex-col items-end justify-between py-1.5">
					<span className={cn("text-xs", detailColor)}>
						{formatMessageTime(updatedAt)}
					</span>

					{unreadCount > 0 && (
						<span
							className={cn(
								"grid min-w-5 place-items-center rounded-full px-1 text-[11px] leading-5 font-semibold tabular-nums",
								isActive
									? "bg-primary-foreground text-primary"
									: "bg-primary text-primary-foreground",
							)}
						>
							{unreadCount}
						</span>
					)}
				</div>
			</div>
		</button>
	);
}
