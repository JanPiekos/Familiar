import { IconBubble2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBubble2";
import { IconTasks } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTasks";
import { useNavigate, useParams } from "@tanstack/react-router";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { usePostConversationDirect } from "@/hooks/chat/use-chat";
import { useAuth } from "@/providers/auth";
import type { TUserProfile } from "@/types/user";
import { TRoles } from "@/types/user/roles";

type ActionSize = ComponentProps<typeof Button>["size"];

export function ProfileMessageButton({
	userId,
	iconOnly,
	size,
	className,
}: {
	userId: string;
	iconOnly?: boolean;
	size: ActionSize;
	className?: string;
}) {
	const { t } = useTranslation();
	const { user } = useAuth();
	const navigate = useNavigate();
	const { locale } = useParams({ strict: false });
	const createConversation = usePostConversationDirect();
	const label = t("components.profile.actions.message");
	return (
		<Button
			type="button"
			size={size}
			variant="secondary"
			className={className}
			aria-label={label}
			disabled={createConversation.isPending}
			title={iconOnly ? label : undefined}
			onClick={() => {
				if (!user) {
					toast.info(t("components.profile.actions.sign_in_to_message"));
					return;
				}
				createConversation.mutate(userId, {
					onSuccess: (conversation) => {
						if (!conversation.id) {
							toast.error(t("components.profile.actions.message_failed"));
							return;
						}
						void navigate({ to: "/{-$locale}/chat/conversation/$conversationId", params: { locale, conversationId: conversation.id } });
					},
					onError: () => toast.error(t("components.profile.actions.message_failed")),
				});
			}}
		>
			<IconBubble2 aria-hidden="true" />
			{!iconOnly && label}
		</Button>
	);
}

export function ProfileQueueButton({
	user,
	size,
	className,
}: {
	user: TUserProfile;
	size: ActionSize;
	className?: string;
}) {
	const { t } = useTranslation();
	if (!user.isVerified || !user.roles?.includes(TRoles.Artist)) return null;
	const label = t("components.profile.actions.queue");
	return (
		<Tooltip delayDuration={150}>
			<TooltipTrigger asChild>
				<span className="inline-flex shrink-0 cursor-not-allowed rounded-full">
					<Button
						type="button"
						disabled
						variant="secondary"
						size={size}
						className={className}
						aria-label={label}
					>
						<IconTasks aria-hidden="true" />
					</Button>
				</span>
			</TooltipTrigger>
			<TooltipContent variant="popover">{label}</TooltipContent>
		</Tooltip>
	);
}

export function ProfileFollowStats({
	user,
	compact = false,
}: {
	user: TUserProfile;
	compact?: boolean;
}) {
	const { t, i18n } = useTranslation();
	return (
		<dl
			className={cn(
				"flex min-w-0 flex-wrap gap-x-3 gap-y-1",
				compact
					? "mt-3"
					: "justify-end pb-1 text-center lg:max-xl:flex-col lg:max-xl:items-end",
			)}
		>
			{(
				[
					["following", user.followingCount],
					["followers", user.followersCount],
				] as const
			).map(([key, count]) => (
				<div
					key={key}
					className={cn(
						"flex",
						compact
							? "flex-row-reverse items-baseline gap-1"
							: "flex-col-reverse lg:max-xl:flex-row-reverse lg:max-xl:items-baseline lg:max-xl:gap-1.5",
					)}
				>
					<dt className="text-xs leading-4 text-muted-foreground">
						{t(`components.profile.actions.${key}`)}
					</dt>
					<dd className="text-sm leading-5 font-semibold tabular-nums">
						{count?.toLocaleString(i18n.language) ?? "—"}
					</dd>
				</div>
			))}
		</dl>
	);
}
