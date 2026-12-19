import { IconRotate360Left } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconRotate360Left";
import { IconArrowLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowLeft";
import { IconBubble2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBubble2";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import UserAvatar from "@/components/layout/profile/avatar";
import { cn } from "@/lib/utils";
import { ConversationControls } from "./conversation-controls";
import { ChatHeader } from "./chat-header";
import { ChatMessagesSkeleton } from "./chat-skeletons";
import { MessageComposer } from "./message-composer";
import { MessageList } from "./message-list";
import type { ChatPanelProps } from "./types";

export function ChatPanel(props: ChatPanelProps) {
	const {
		hasSelection,
		headerAction,
		participant,
		conversationId,
		recipientId,
		isPending,
		error,
		conversation,
		onBack,
		onSent,
	} = props;
	return (
		<section
			className={cn(
				"chat-surface min-h-0 min-w-0 flex-1 flex-col overflow-hidden",
				headerAction
					? "h-(--quick-chat-height) max-h-full"
					: "bg-surface md:rounded-(--chat-radius) md:border",
				hasSelection ? "flex" : "hidden md:flex",
			)}
		>
			{hasSelection && <PanelHeader {...props} />}
			<PanelMessages {...props} />
			{participant &&
				(conversationId || (recipientId && !isPending && !error)) && (
					<ConversationControls
						conversation={conversation}
						participantId={participant.userId}
						onBack={onBack}
					>
						<MessageComposer
							conversationId={conversationId}
							recipientId={recipientId}
							onSent={onSent}
						/>
					</ConversationControls>
				)}
		</section>
	);
}

function PanelHeader({
	participant,
	isPending,
	onBack,
	headerAction,
}: ChatPanelProps) {
	const { t } = useTranslation();
	if (participant || isPending)
		return (
			<ChatHeader
				participant={participant}
				onBack={onBack}
				headerAction={headerAction}
			/>
		);
	return (
		<div className="px-(--chat-inset) pt-(--chat-inset) md:hidden">
			<Button variant="outline" onClick={onBack}>
				<IconArrowLeft aria-hidden="true" />
				{t("ui.back")}
			</Button>
		</div>
	);
}

function PanelMessages(props: ChatPanelProps) {
	const { hasSelection, messages, unreadCount, isPending, error } = props;
	if (hasSelection && messages.length)
		return <MessageList messages={messages} unreadCount={unreadCount} />;
	if (hasSelection && isPending && !error) return <ChatMessagesSkeleton />;
	return <EmptyChat {...props} />;
}

function EmptyChat({
	participant,
	hasSelection,
	error,
	onRetry,
}: ChatPanelProps) {
	const { t } = useTranslation();
	return (
		<div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-y-auto p-6 text-center">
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
					<IconRotate360Left aria-hidden="true" />
					{t("error_pages.retry")}
				</Button>
			)}
		</div>
	);
}
