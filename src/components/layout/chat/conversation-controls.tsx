import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { respondToRequest } from "@/api/chat/chat";
import type { TChatConversation } from "@/api/chat/chat-types";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { Button } from "@/components/ui/button";
import { useChatSettings } from "@/hooks/chat/use-chat-settings";
import { useRelationship } from "@/hooks/user/use-relationship";
export function ConversationControls({
	conversation,
	participantId,
	onBack,
	children,
}: {
	conversation?: TChatConversation | null;
	participantId: string;
	onBack: () => void;
	children: ReactNode;
}) {
	const { t } = useTranslation();
	const client = useQueryClient();
	const settings = useChatSettings();
	const [declining, setDeclining] = useState<string>();
	const relationship = useRelationship(participantId);
	const respond = useMutation({
		mutationFn: ({
			id,
			action,
		}: {
			id: string;
			action: "accept" | "decline";
		}) => respondToRequest(id, action),
		onSuccess: async (_, { action }) => {
			if (action === "decline") {
				setDeclining(undefined);
				onBack();
			}
			await client.invalidateQueries({ queryKey: ["chat", "conversations"] });
		},
		onError: () => toast.error(t("community.failed")),
	});
	const disabled =
		relationship.data?.blocking ||
		(!conversation?.commissionRequestId && settings.data?.dmPolicy === "OFF");
	if (!disabled && !conversation?.messageRequest) return children;
	return (
		<div className="space-y-3 border-t p-4 text-center text-sm">
			<p className="text-muted-foreground">
				{t(
					disabled
						? "community.disabled"
						: conversation?.messageRequest === "SENT"
							? "community.waiting"
							: "community.received",
				)}
			</p>
			{conversation?.messageRequest === "RECEIVED" && (
				<div className="flex justify-center gap-2">
					<ConfirmDialog
						trigger={
							<Button
								type="button"
								variant="destructive_ghost"
								disabled={respond.isPending}
							>
								{t("community.decline")}
							</Button>
						}
						open={declining === conversation.id}
						onOpenChange={(open) =>
							setDeclining(open ? conversation.id : undefined)
						}
						title={t("community.declineTitle")}
						description={t("community.declineDetail")}
						confirmText={t("community.decline")}
						isPending={respond.isPending}
						onConfirm={() =>
							respond.mutate({ id: conversation.id, action: "decline" })
						}
					/>
					<Button
						disabled={respond.isPending || disabled}
						onClick={() =>
							respond.mutate({ id: conversation.id, action: "accept" })
						}
					>
						{t("community.accept")}
					</Button>
				</div>
			)}
		</div>
	);
}
