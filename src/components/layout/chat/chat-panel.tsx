import { IconBubble2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBubble2";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import UserAvatar from "@/components/layout/profile/avatar";
import { cn } from "@/lib/utils";
import { ChatHeader } from "./chat-header";
import { MessageComposer } from "./message-composer";
import { MessageList } from "./message-list";
import type { ChatPanelProps } from "./types";

export function ChatPanel({
	participant,
	recipientId,
	conversationId,
	hasSelection,
	unreadCount,
	messages,
	isPending,
	error,
	onRetry,
	onSent,
	onBack,
}: ChatPanelProps) {
	const { t } = useTranslation();
	return (
		<section
			className={cn(
				"min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-surface md:rounded-3xl md:border",
				hasSelection ? "flex" : "hidden md:flex",
			)}
		>
			{hasSelection && participant && (
				<ChatHeader participant={participant} onBack={onBack} />
			)}
			{hasSelection && !participant && (
				<div className="px-4 pt-3 md:hidden">
					<Button variant="outline" onClick={onBack}>
						{t("ui.back")}
					</Button>
				</div>
			)}
			{hasSelection && messages.length > 0 ? (
				<MessageList messages={messages} unreadCount={unreadCount} />
			) : (
				<div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-y-auto p-6 text-center">
					{hasSelection && isPending ? (
						<Spinner aria-label={t("ui.loading")} />
					) : (
						<>
							{participant ? (
								<UserAvatar user={participant} size="2xl" />
							) : (
								<span className="grid size-16 place-items-center rounded-full bg-surface-2 text-foreground">
									<IconBubble2 aria-hidden="true" className="size-7" />
								</span>
							)}
							<h2 className="text-xl font-semibold tracking-tight">
								{!hasSelection
									? t("ui.your_messages")
									: error
										? t("ui.chat_load_failed")
										: participant
											? participant.displayName || participant.username
											: t("ui.chat_unavailable")}
							</h2>
							{(!hasSelection || (participant && !error)) && (
								<p className="max-w-72 text-sm text-muted-foreground">
									{hasSelection
										? t("ui.chat_first_message")
										: t("ui.select_a_conversation_to_start_chatting")}
								</p>
							)}
							{error && hasSelection && (
								<Button variant="secondary" onClick={onRetry}>
									{t("error_pages.retry")}
								</Button>
							)}
						</>
					)}
				</div>
			)}
			{participant &&
				(conversationId || (recipientId && !isPending && !error)) && (
					<MessageComposer
						conversationId={conversationId}
						recipientId={recipientId}
						onSent={onSent}
					/>
				)}
		</section>
	);
}
