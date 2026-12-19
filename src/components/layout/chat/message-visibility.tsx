import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { getReceipt } from "@/api/chat/chat";
import type { TChatMessage } from "@/api/chat/chat-types";
import { useAuth } from "@/providers/auth";
import { usePostConversationRead } from "@/hooks/chat/use-chat";
import { useChatSettings } from "@/hooks/chat/use-chat-settings";

export function useReadReceiptCutoff(id: string) {
	const { user } = useAuth();
	const { data: settings } = useChatSettings();
	const { data } = useQuery({
		queryKey: ["chat", "receipt", user?.userId, id],
		queryFn: () => getReceipt(id),
		enabled: !!user && !!id && !!settings?.readReceiptsEnabled,
		refetchInterval: 15000,
		gcTime: 0,
	});
	if (
		!user ||
		!id ||
		!settings?.readReceiptsEnabled ||
		!data?.lastReadMessageCreatedAt
	)
		return;
	return Date.parse(data.lastReadMessageCreatedAt);
}

export function VisibleMessage({ message }: { message: TChatMessage }) {
	const marker = useRef<HTMLSpanElement>(null);
	const { mutate } = usePostConversationRead();
	const { id, conversationId } = message;
	useEffect(() => {
		const node = marker.current;
		if (
			!node ||
			!id ||
			!conversationId ||
			typeof IntersectionObserver === "undefined"
		)
			return;
		let visible = false,
			submitted = false;
		function check() {
			if (!visible || submitted || document.visibilityState !== "visible")
				return;
			submitted = true;
			mutate(
				{ conversationId, lastMessageId: id },
				{
					onError: () => {
						submitted = false;
					},
				},
			);
		}
		const observer = new IntersectionObserver((entries) => {
			visible = entries[0].isIntersecting;
			check();
		});
		observer.observe(node);
		document.addEventListener("visibilitychange", check);
		return () => {
			observer.disconnect();
			document.removeEventListener("visibilitychange", check);
		};
	}, [id, conversationId, mutate]);
	return (
		<span
			aria-hidden="true"
			ref={marker}
			className="pointer-events-none block h-px w-full -mt-px"
		/>
	);
}
