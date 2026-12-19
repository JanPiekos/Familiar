import { dateFormatter } from "@/lib/formatters";
import appI18n from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { TChatConversation, TChatMessage } from "@/api/chat/chat-types";

export function messageBubbleCorners(
	isMine: boolean,
	first: boolean,
	last: boolean,
) {
	return cn(
		"rounded-[20px]",
		!first && (isMine ? "rounded-tr-md" : "rounded-tl-md"),
		!last && (isMine ? "rounded-br-md" : "rounded-bl-md"),
	);
}

export function getConversationUser(conversation: TChatConversation) {
	return {
		userId: conversation.otherParticipant.userId,
		username: conversation.otherParticipant.username,
		displayName: conversation.otherParticipant.displayName,
		avatarPath: conversation.otherParticipant.avatarPath ?? "",
		createdAt: "",
		roles: [],
	};
}

export function getMessageDateLabel(message: TChatMessage) {
	return dateFormatter(appI18n.resolvedLanguage ?? "en", {
		day: "numeric",
		month: "short",
		year: "numeric",
	}).format(new Date(message.createdAt));
}

export function formatMessageTime(value: string | null | undefined) {
	if (!value) {
		return "";
	}

	return dateFormatter(appI18n.resolvedLanguage ?? "en", {
		hour: "2-digit",
		minute: "2-digit",
	}).format(new Date(value));
}
