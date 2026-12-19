import type {
	TChatConversation,
	TChatMessage,
	TChatParticipant,
} from "@/api/chat/chat-types";

export type ChatSidebarProps = {
	requests?: {
		isLoading: boolean;
		isFetchingNextPage: boolean;
		hasNextPage: boolean;
		error: Error | null;
		fetchNextPage: () => unknown;
		refetch: () => unknown;
	};
	headerAction?: React.ReactNode;
	conversations: TChatConversation[];
	activeConversationId: string | null;
	searchQuery: string;
	isAuthPending?: boolean;
	isThreadOpen?: boolean;
	onLoadMore?: () => void;
	isLoadingMore?: boolean;
	onRetry?: () => void;
	isPending: boolean;
	error: Error | null;
	onSearchChange: (query: string) => void;
	onSelectConversation: (conversationId: string) => void;
};

export type ChatSidebarListProps = {
	conversations: TChatConversation[];
	activeConversationId: string | null;
	onSelectConversation: (conversationId: string) => void;
};

export type ChatSidebarItemProps = {
	conversation: TChatConversation;
	isActive: boolean;
	onSelect: () => void;
};

export type ChatPanelProps = {
	conversation?: TChatConversation | null;
	headerAction?: React.ReactNode;
	participant?: TChatParticipant;
	recipientId?: string;
	unreadCount: number;
	hasSelection: boolean;
	onSent: (id: string) => void;
	onRetry: () => void;
	conversationId: string | null;
	messages: TChatMessage[];
	isPending: boolean;
	error: Error | null;
	onBack: () => void;
};

export type ChatHeaderProps = {
	headerAction?: React.ReactNode;
	participant?: TChatParticipant;
	onBack: () => void;
};
