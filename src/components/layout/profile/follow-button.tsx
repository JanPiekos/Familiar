import { IconUserAdd } from "@central-icons-react/round-filled-radius-3-stroke-2/IconUserAdd";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export function ProfileFollowButton(
	props: Pick<ComponentProps<typeof Button>, "size" | "className">,
) {
	const { t } = useTranslation();
	// Enable both profile surfaces when the follow mutation is available.
	return (
		<Button
			type="button"
			disabled
			title={t("components.profile.actions.follow_unavailable")}
			{...props}
		>
			<IconUserAdd aria-hidden="true" />
			{t("components.profile.actions.follow")}
		</Button>
	);
}
