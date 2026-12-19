import { buttonVariants } from "@/components/ui/button-variants";
import { IconPeopleAdded } from "@central-icons-react/round-filled-radius-3-stroke-2/IconPeopleAdded";
import { IconUserAdd } from "@central-icons-react/round-filled-radius-3-stroke-2/IconUserAdd";
import { IconUserRemove } from "@central-icons-react/round-filled-radius-3-stroke-2/IconUserRemove";
import { IconUserAdded } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUserAdded";
import { IconUserDuo } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUserDuo";
import { type ComponentProps, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MorphingButtonContent } from "@/components/ui/morphing-button-content";
import { Skeleton } from "@/components/ui/skeleton";
import { useRelationship } from "@/hooks/user/use-relationship";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth";
import { useRelationshipActions } from "./relationship-confirmation";

type FollowButtonProps = Pick<
	ComponentProps<typeof Button>,
	"size" | "className"
> & {
	userId: string;
	username?: string;
	onDialogChange?: (open: boolean) => void;
};

export function ProfileFollowButton({
	userId,
	username,
	onDialogChange,
	className,
	...props
}: FollowButtonProps) {
	const { t } = useTranslation();
	const { user, isPending: authPending } = useAuth();
	const { data, isPending, refetch } = useRelationship(userId);
	if (data?.blocking) return null;
	if (authPending || (user && isPending)) {
		return (
			<Skeleton
				aria-hidden="true"
				className={cn(
					buttonVariants({ size: props.size, variant: null }),
					"pointer-events-none w-24",
					className,
				)}
			/>
		);
	}
	if (user && !data) {
		return (
			<Button
				type="button"
				variant="secondary"
				className={className}
				{...props}
				onClick={() => void refetch()}
			>
				{t("community.retry")}
			</Button>
		);
	}
	return (
		<FollowControl
			{...props}
			className={className}
			userId={userId}
			username={username}
			onDialogChange={onDialogChange}
			signedIn={!!user}
			following={!!user && !!data?.following}
			followsYou={!!user && !!data?.followsYou}
		/>
	);
}

function useFollowLabels(following: boolean, followsYou: boolean) {
	const { t } = useTranslation();
	const status = followsYou
		? t(following ? "community.mutuals" : "community.follows")
		: t("community.following");
	const action = t(following ? "community.unfollow" : "community.followBack");
	const StatusIcon = !following
		? IconPeopleAdded
		: followsYou
			? IconUserDuo
			: IconUserAdded;
	const ActionIcon = following ? IconUserRemove : IconUserAdd;
	return { status, action, StatusIcon, ActionIcon };
}

function FollowControl({
	userId,
	username,
	onDialogChange,
	className,
	signedIn,
	following,
	followsYou,
	...props
}: FollowButtonProps & {
	signedIn: boolean;
	following: boolean;
	followsYou: boolean;
}) {
	const { t } = useTranslation();
	const update = useRelationshipActions(userId, username, onDialogChange);
	const [hovered, setHovered] = useState(false);
	const [focused, setFocused] = useState(false);
	const showAction = hovered || focused;
	const { status, action, StatusIcon, ActionIcon } = useFollowLabels(
		following,
		followsYou,
	);
	const hasRelationship = following || followsYou;
	return (
		<>
			<Button
				ref={update.triggerRef}
				onPointerEnter={(event) =>
					setHovered(
						event.pointerType !== "touch" &&
							window.matchMedia("(hover: hover)").matches,
					)
				}
				onPointerLeave={() => setHovered(false)}
				onFocus={(event) =>
					setFocused(event.currentTarget.matches(":focus-visible"))
				}
				onBlur={() => setFocused(false)}
				aria-haspopup={following ? "dialog" : undefined}
				type="button"
				variant={
					!following ? "default" : showAction ? "destructive" : "outline"
				}
				className={cn(
					className,
					following &&
						"bg-clip-border transition-[background-color,color,box-shadow] active:translate-y-0!",
				)}
				aria-label={hasRelationship ? action : undefined}
				aria-description={hasRelationship ? status : undefined}
				disabled={update.isPending}
				{...props}
				onClick={() => {
					if (!signedIn) return toast.info(t("community.signIn"));
					if (following) update.request("unfollow");
					else update.follow();
				}}
			>
				{hasRelationship ? (
					<MorphingButtonContent
						fixedIcon
						active={showAction}
						from={{ label: status, icon: <StatusIcon mode="raw" /> }}
						to={{ label: action, icon: <ActionIcon mode="raw" /> }}
					/>
				) : (
					<>
						<IconUserAdd aria-hidden="true" />
						{t("community.follow")}
					</>
				)}
			</Button>
			{update.dialog}
		</>
	);
}
