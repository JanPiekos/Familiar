import { IconCheckmark2Small } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCheckmark2Small";
import { IconDoubleCheckmark2Small } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconDoubleCheckmark2Small";
import { Fragment, type ReactNode, useMemo } from "react";
import { VisibleMessage, useReadReceiptCutoff } from "./message-visibility";
import type { TChatMessage } from "@/api/chat/chat-types";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Marker, MarkerContent } from "@/components/ui/marker";
import { Message, MessageContent, MessageGroup } from "@/components/ui/message";
import {
	MessageScroller,
	MessageScrollerButton,
	MessageScrollerContent,
	MessageScrollerItem,
	MessageScrollerProvider,
	MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { cn } from "@/lib/utils";
import {
	formatMessageTime,
	getMessageDateLabel,
	messageBubbleCorners,
} from "./helpers";
import { MessageAttachmentBubble } from "./message-attachments";
import { useTranslation } from "react-i18next";

type MessageListProps = {
	messages: TChatMessage[];
	unreadCount?: number;
};

export function MessageList({ messages, unreadCount = 0 }: MessageListProps) {
	const { t } = useTranslation();
	const readThrough = useReadReceiptCutoff(messages[0]?.conversationId ?? "");
	const orderedMessages = useMemo(() => {
		return [...messages].reverse();
	}, [messages]);

	const timelineItems = useMemo(() => {
		return createTimelineItems(orderedMessages, unreadCount);
	}, [orderedMessages, unreadCount]);

	return (
		<MessageScrollerProvider autoScroll>
			<MessageScroller className="min-h-0 flex-1">
				<MessageScrollerViewport>
					<MessageScrollerContent className="flex w-full flex-col gap-0.5 p-(--chat-inset) pb-1">
						{timelineItems.map((item, itemIndex) => {
							if (item.type === "date") {
								return (
									<MessageScrollerItem key={item.id} messageId={item.id}>
										<DatePill>{item.label}</DatePill>
									</MessageScrollerItem>
								);
							}

							if (item.type === "unread") {
								return (
									<MessageScrollerItem key={item.id} messageId={item.id}>
										<Marker variant="separator" className="my-4 text-primary">
											<MarkerContent>
												{t("ui.new_messages", "New messages")}
											</MarkerContent>
										</Marker>
									</MessageScrollerItem>
								);
							}

							const firstMessage = item.messages[0];
							const lastMessage = item.messages[item.messages.length - 1];

							if (!firstMessage || !lastMessage) {
								return null;
							}

							return (
								<MessageScrollerItem
									key={item.id}
									messageId={item.id}
									scrollAnchor={lastMessage.isMine}
									className={
										itemIndex < timelineItems.length - 1 ? "mb-4" : undefined
									}
								>
									<MessageGroup>
										{item.messages.map((message, index) => (
											<Fragment key={message.id}>
												<ChatMessageRows
													message={message}
													seen={
														message.isMine &&
														readThrough !== undefined &&
														Date.parse(message.createdAt) <= readThrough
													}
													isFirstInGroup={index === 0}
													isLastInGroup={index === item.messages.length - 1}
												/>
												{unreadCount > 0 && message.id === messages[0]?.id && (
													<VisibleMessage message={message} />
												)}
											</Fragment>
										))}
									</MessageGroup>
								</MessageScrollerItem>
							);
						})}
					</MessageScrollerContent>
				</MessageScrollerViewport>

				<MessageScrollerButton />
			</MessageScroller>
		</MessageScrollerProvider>
	);
}

function DatePill({ children }: { children: string }) {
	return (
		<div className="my-4 flex justify-center select-none">
			<span className="rounded-full bg-surface-2 px-3 py-1 text-xs font-medium text-muted-foreground">
				{children}
			</span>
		</div>
	);
}

type ChatMessageRowsProps = {
	message: TChatMessage;
	seen: boolean;
	isFirstInGroup: boolean;
	isLastInGroup: boolean;
};

function ChatMessageRows({
	message,
	seen,
	isFirstInGroup,
	isLastInGroup,
}: ChatMessageRowsProps) {
	const { t } = useTranslation();
	const body = message.body ?? "";
	const attachments = getOrderedAttachments(message);
	const hasBody = body.trim().length > 0;
	const hasAttachments = attachments.length > 0;

	if (!hasBody && !hasAttachments) {
		return null;
	}

	const Check = seen ? IconDoubleCheckmark2Small : IconCheckmark2Small;
	const status = seen ? t("community.seen") : t("community.sent");
	const time = (
		<time
			dateTime={message.createdAt}
			className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap tabular-nums"
		>
			{formatMessageTime(message.createdAt)}
			{message.isMine && (
				<span
					role="img"
					aria-label={status}
					title={status}
					className="flex h-4 items-center"
				>
					<Check mode="raw" aria-hidden="true" className="size-5" />
				</span>
			)}
		</time>
	);

	return (
		<Fragment>
			{hasBody ? (
				<ChatTextMessageRow
					message={message}
					time={time}
					isFirstInGroup={isFirstInGroup}
					isLastInGroup={!hasAttachments && isLastInGroup}
				/>
			) : null}

			{attachments.map((attachment, index) => {
				const isFirstAttachment = index === 0;
				const isLastAttachment = index === attachments.length - 1;
				const isRowFirstInGroup =
					!hasBody && isFirstAttachment && isFirstInGroup;
				const isRowLastInGroup = isLastAttachment && isLastInGroup;

				return (
					<MessageAttachmentBubble
						key={`${message.id}-${attachment.fullSizeId ?? index}`}
						attachment={attachment}
						index={index}
						align={message.isMine ? "end" : "start"}
						time={time}
						isFirstInGroup={isRowFirstInGroup}
						isLastInGroup={isRowLastInGroup}
					/>
				);
			})}
		</Fragment>
	);
}

type ChatTextMessageRowProps = {
	message: TChatMessage;
	time: ReactNode;
	isFirstInGroup: boolean;
	isLastInGroup: boolean;
};

function ChatTextMessageRow({
	message,
	time,
	isFirstInGroup,
	isLastInGroup,
}: ChatTextMessageRowProps) {
	const align = message.isMine ? "end" : "start";

	return (
		<Message
			align={align}
			className={cn(!isFirstInGroup && "pt-0.5", !isLastInGroup && "pb-0")}
		>
			<MessageContent
				className={cn("max-w-[min(34rem,85%)]", message.isMine && "items-end")}
			>
				<Bubble
					align={align}
					variant={message.isMine ? "default" : "secondary"}
				>
					<BubbleContent
						className={cn(
							"block whitespace-pre-wrap break-words px-3.5 py-2 text-sm leading-relaxed",
							messageBubbleCorners(
								message.isMine,
								isFirstInGroup,
								isLastInGroup,
							),
							message.isMine
								? "bg-primary! text-primary-foreground!"
								: "bg-surface-2! text-foreground!",
						)}
					>
						<span className="cursor-text select-text selection:bg-[Highlight] selection:text-[HighlightText]">
							{message.body}
						</span>
						<span
							className={cn(
								"ml-2 inline-flex translate-y-[1px] select-none items-center align-baseline text-[11px] leading-none",
								message.isMine
									? "text-primary-foreground/70"
									: "text-muted-foreground",
							)}
						>
							{time}
						</span>
					</BubbleContent>
				</Bubble>
			</MessageContent>
		</Message>
	);
}

type TimelineItem =
	| {
			type: "date";
			id: string;
			label: string;
	  }
	| {
			type: "unread";
			id: string;
	  }
	| {
			type: "group";
			id: string;
			messages: TChatMessage[];
	  };

function createTimelineItems(messages: TChatMessage[], unreadCount: number) {
	const timelineItems: TimelineItem[] = [];
	const unreadStartIndex =
		unreadCount > 0 && messages.length > 0
			? Math.max(0, messages.length - unreadCount)
			: -1;

	let currentGroup: Extract<TimelineItem, { type: "group" }> | null = null;

	function pushCurrentGroup() {
		if (!currentGroup || currentGroup.messages.length === 0) {
			currentGroup = null;
			return;
		}

		currentGroup.id = getMessageGroupId(currentGroup.messages);
		timelineItems.push(currentGroup);
		currentGroup = null;
	}

	messages.forEach((message, index) => {
		const prevMessage = messages[index - 1];
		const messageDateLabel = getMessageDateLabel(message);
		const prevMessageDateLabel = prevMessage
			? getMessageDateLabel(prevMessage)
			: null;
		const showDate = prevMessageDateLabel !== messageDateLabel;
		const showUnreadMarker = unreadStartIndex === index;

		if (showDate) {
			pushCurrentGroup();
			timelineItems.push({
				type: "date",
				id: `date-${messageDateLabel}-${message.createdAt}`,
				label: messageDateLabel,
			});
		}

		if (showUnreadMarker) {
			pushCurrentGroup();
			timelineItems.push({
				type: "unread",
				id: "unread-messages-marker",
			});
		}

		if (
			currentGroup &&
			canAppendToMessageGroup(currentGroup.messages, message)
		) {
			currentGroup.messages.push(message);
			return;
		}

		pushCurrentGroup();
		currentGroup = {
			type: "group",
			id: message.id,
			messages: [message],
		};
	});

	pushCurrentGroup();

	return timelineItems;
}

function canAppendToMessageGroup(
	groupMessages: TChatMessage[],
	nextMessage: TChatMessage,
) {
	const previousMessage = groupMessages[groupMessages.length - 1];

	if (!previousMessage) {
		return false;
	}

	// Group by message direction instead of raw senderId. In this chat UI there are
	// only two visual sides: my messages and the other participant's messages.
	// Some API responses can have missing/different senderId values for incoming
	// messages, which made consecutive incoming bubbles split into separate groups.
	if (
		getMessageGroupSenderKey(previousMessage) !==
		getMessageGroupSenderKey(nextMessage)
	) {
		return false;
	}

	return (
		getMessageDateLabel(previousMessage) === getMessageDateLabel(nextMessage)
	);
}

function getMessageGroupSenderKey(message: TChatMessage) {
	return message.isMine ? "mine" : "other";
}

function getMessageGroupId(messages: TChatMessage[]) {
	const firstMessage = messages[0];
	const lastMessage = messages[messages.length - 1] ?? firstMessage;

	if (!firstMessage || !lastMessage) {
		return "empty-message-group";
	}

	return `group-${firstMessage.id}-${lastMessage.id}`;
}

function getOrderedAttachments(message: TChatMessage) {
	const attachments = message.attachments ?? [];

	return [...attachments].sort((firstAttachment, secondAttachment) => {
		const firstPosition = Number.isFinite(firstAttachment.position)
			? firstAttachment.position
			: 0;
		const secondPosition = Number.isFinite(secondAttachment.position)
			? secondAttachment.position
			: 0;

		return firstPosition - secondPosition;
	});
}
