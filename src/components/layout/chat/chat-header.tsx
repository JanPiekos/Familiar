import { Link, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { IconArrowLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowLeft";
import UserAvatar from "@/components/layout/profile/avatar";
import { Button } from "@/components/ui/button";
import type { ChatHeaderProps } from "./types";

export function ChatHeader({ participant, onBack }: ChatHeaderProps) {
	const { t } = useTranslation();
	const { locale } = useParams({ strict: false });
	return (
		<header className="flex shrink-0 items-center gap-3 border-b px-4 py-3 sm:px-5">
			<Button
				aria-label={t("ui.back")}
				type="button"
				variant="outline"
				size="icon-xl"
				className="md:hidden"
				onClick={onBack}
			>
				<IconArrowLeft aria-hidden="true" />
			</Button>
			<Link
				to="/{-$locale}/user/$username"
				params={{ locale, username: participant.username }}
				className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-ring"
			>
				<UserAvatar user={participant} size="lg" />
				<span className="min-w-0">
					<strong className="block truncate text-base leading-tight">
						{participant.displayName || participant.username}
					</strong>
					<span className="block truncate text-xs text-muted-foreground">
						@{participant.username}
					</span>
				</span>
			</Link>
		</header>
	);
}
