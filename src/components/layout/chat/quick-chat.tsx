import { IconBubble2 as FilledIconBubble2 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBubble2";
import { IconBubble2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBubble2";
import { Link } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useGetChatConversations } from "@/hooks/chat/use-chat";
import { useChatUnread } from "@/hooks/chat/use-chat-unread";
import { localizePath } from "@/lib/i18n";
import { InboxBadge, InboxPopover } from "../inbox-popover";
import { ChatInboxSkeleton } from "./chat-skeletons";
import { defaultPage } from "./constants";

const QuickInbox = lazy(() => import("./quick-inbox"));

export function QuickChat({
	viewerId,
	active = false,
}: {
	viewerId: string;
	active?: boolean;
}) {
	const { t, i18n } = useTranslation();
	const [open, setOpen] = useState(false);
	const inbox = useGetChatConversations(defaultPage, viewerId);
	const unread = useChatUnread(viewerId, inbox, defaultPage.size);
	const messages = t("header.navigation.messages");
	const triggerLabel = unread
		? `${messages} (${unread > 99 ? "99+" : unread})`
		: messages;

	if (active) {
		return (
			<Button variant="default" size="icon-xl" className="relative" asChild>
				<Link
					to={localizePath("/chat", i18n.language)}
					aria-label={triggerLabel}
					aria-current="page"
				>
					<FilledIconBubble2 aria-hidden="true" />
					<InboxBadge count={unread} />
				</Link>
			</Button>
		);
	}

	return (
		<InboxPopover
			open={open}
			onOpenChange={setOpen}
			triggerLabel={triggerLabel}
			unread={unread}
			label={t("ui.chat_inbox")}
			icon={<IconBubble2 aria-hidden="true" />}
		>
			<Suspense fallback={<ChatInboxSkeleton />}>
				<QuickInbox
					inbox={inbox}
					viewerId={viewerId}
					onExpand={() => setOpen(false)}
				/>
			</Suspense>
		</InboxPopover>
	);
}
