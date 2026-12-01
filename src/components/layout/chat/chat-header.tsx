import { useTranslation } from "react-i18next";
import { IconArrowLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowLeft";
import { IconCircleInfo } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCircleInfo";
import { IconDotGrid1x3Vertical } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconDotGrid1x3Vertical";
import User from "@/components/layout/profile/user";
import { Button } from "@/components/ui/button";
import { getConversationUser } from "./helpers";
import type { ChatHeaderProps } from "./types";

export function ChatHeader({ conversation, onBack }: ChatHeaderProps) {
	const { t } = useTranslation();
	const user = getConversationUser(conversation);

	return (
		<header className="flex items-center justify-between border-b p-4">
			<div className="flex items-center gap-3">
				<Button
					aria-label={t("ui.back")}
					type="button"
					variant="ghost"
					size="icon"
					className="shrink-0 rounded-full md:hidden"
					onClick={onBack}
				>
					<IconArrowLeft data-icon="inline-start" />
				</Button>

				<div className="pointer-events-none">
					<User
						user={user}
						avatarSize="default"
						showAvatar={false}
						status={undefined}
						buttonClassName="h-auto w-auto p-0 hover:bg-transparent"
						nonDropdownButtonClassName="!opacity-100"
					/>
				</div>
			</div>

			<div className="flex items-center gap-2">
				<Button
					aria-label={t("ui.view_details")}
					disabled
					type="button"
					variant="ghost"
					size="icon"
					className="rounded-full"
				>
					<IconCircleInfo data-icon="inline-start" />
				</Button>

				<Button
					aria-label={t("ui.more_options")}
					disabled
					type="button"
					variant="ghost"
					size="icon"
					className="rounded-full"
				>
					<IconDotGrid1x3Vertical data-icon="inline-start" />
				</Button>
			</div>
		</header>
	);
}
