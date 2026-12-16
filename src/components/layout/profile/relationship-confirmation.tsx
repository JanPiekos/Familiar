import { IconUserRemove } from "@central-icons-react/round-filled-radius-3-stroke-2/IconUserRemove";
import { IconCircleBanSign } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCircleBanSign";
import { IconUnblock } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUnblock";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { useRelationshipChange } from "@/hooks/user/use-relationship";

const icons = {
	block: IconCircleBanSign,
	unblock: IconUnblock,
	unfollow: IconUserRemove,
};
type Action = keyof typeof icons;

export function useRelationshipActions(
	userId: string,
	username?: string,
	onDialogChange?: (open: boolean) => void,
) {
	const { t } = useTranslation();
	const update = useRelationshipChange(userId);
	const triggerRef = useRef<HTMLButtonElement>(null);
	// Keep the chosen action fixed across refetches and the close animation.
	const [prompt, setPrompt] = useState<{
		action: Action;
		id: string;
		open: boolean;
	}>();
	const action = prompt?.action;
	const Icon = action && icons[action];
	const close = () => {
		setPrompt((current) => current && { ...current, open: false });
	};
	const onError = () => toast.error(t("community.failed"));

	return {
		triggerRef,
		isPending: update.isPending,
		follow: () => update.mutate({ follow: true }, { onError }),
		request: (action: Action) => {
			setPrompt({ action, id: userId, open: true });
			onDialogChange?.(true);
		},
		dialog: prompt && action && Icon && prompt.id === userId && (
			<ConfirmDialog
				open={prompt.open}
				restoreFocus={() => {
					// Keep the preview mounted until the closing dialog hands focus back.
					triggerRef.current?.focus({ preventScroll: true });
					onDialogChange?.(false);
				}}
				onOpenChange={(open) => {
					if (!open) close();
				}}
				title={
					username
						? t(`community.${action}Title`, { name: username })
						: t(`community.${action}User`)
				}
				description={t(`community.${action}Detail`)}
				confirmText={t(`community.${action}`)}
				confirmIcon={<Icon aria-hidden="true" mode="raw" />}
				isPending={update.isPending}
				onConfirm={() =>
					update.mutate(
						action === "unfollow"
							? { follow: false }
							: { block: action === "block" },
						{ onSuccess: close, onError },
					)
				}
			/>
		),
	};
}
