import { IconPeopleAdded } from "@central-icons-react/round-filled-radius-3-stroke-2/IconPeopleAdded";
import { IconUserAdd } from "@central-icons-react/round-filled-radius-3-stroke-2/IconUserAdd";
import { IconUserAdded } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUserAdded";
import { IconUserDuo } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUserDuo";
import { IconUserRemove } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUserRemove";
import { type ComponentProps, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MorphingButtonContent } from "@/components/ui/morphing-button-content";
import { useRelationship } from "@/hooks/user/use-relationship";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth";
import { useRelationshipActions } from "./relationship-confirmation";

export function ProfileFollowButton({
	userId,
	username,
	onDialogChange,
	className,
	...props
}: Pick<ComponentProps<typeof Button>, "size" | "className"> & {
	userId: string;
	username?: string;
	onDialogChange?: (open: boolean) => void;
}) {
	const { t } = useTranslation();
	const { user } = useAuth();
	const { data, isPending } = useRelationship(userId);
	const update = useRelationshipActions(userId, username, onDialogChange);
	const [hovered, setHovered] = useState(false);
	const [focused, setFocused] = useState(false);
	const showAction = hovered || focused;
	if (data?.blocking) return null;
	const following = !!user && data?.following;
	const followsYou = !!user && data?.followsYou;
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
				aria-label={following || followsYou ? action : undefined}
				aria-description={following || followsYou ? status : undefined}
				disabled={!!user && (isPending || update.isPending || !data)}
				{...props}
				onClick={() => {
					if (!user) return toast.info(t("community.signIn"));
					if (following) update.request("unfollow");
					else update.follow();
				}}
			>
				{following || followsYou ? (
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
