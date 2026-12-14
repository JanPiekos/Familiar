import { IconUserAdd } from "@central-icons-react/round-filled-radius-3-stroke-2/IconUserAdd";
import { IconUserAdded } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUserAdded";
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
	const showUnfollow = hovered || focused;
	if (data?.blocking) return null;
	const following = data?.following;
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
					!following ? "default" : showUnfollow ? "destructive" : "outline"
				}
				className={cn(
					className,
					following &&
						"bg-clip-border transition-[background-color,color,box-shadow] active:translate-y-0!",
				)}
				aria-label={following ? t("community.unfollow") : undefined}
				disabled={!!user && (isPending || update.isPending || !data)}
				{...props}
				title={data?.followsYou ? t("community.follows") : undefined}
				onClick={() => {
					if (!user) return toast.info(t("community.signIn"));
					if (following) update.request("unfollow");
					else update.follow();
				}}
			>
				{following ? (
					<MorphingButtonContent
						fixedIcon
						active={showUnfollow}
						from={{
							label: t("community.following"),
							icon: <IconUserAdded mode="raw" />,
						}}
						to={{
							label: t("community.unfollow"),
							icon: <IconUserRemove mode="raw" />,
						}}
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
