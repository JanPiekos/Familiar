import { Link, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { IconArrowLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowLeft";
import UserAvatar from "@/components/layout/profile/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { ChatHeaderProps } from "./types";

export function ChatHeader({
	participant,
	onBack,
	headerAction,
}: ChatHeaderProps) {
	const { t } = useTranslation();
	const { locale } = useParams({ strict: false });
	return (
		<header className="flex shrink-0 items-center gap-2 border-b p-(--chat-inset)">
			<Button
				aria-label={t("ui.back")}
				type="button"
				variant="outline"
				size="icon-xl"
				className={headerAction ? undefined : "md:hidden"}
				onClick={onBack}
			>
				<IconArrowLeft aria-hidden="true" />
			</Button>
			{participant ? (
				<Link
					to="/{-$locale}/user/$username"
					params={{ locale, username: participant.username }}
					className="flex min-w-0 flex-1 items-center gap-2 rounded-xl focus-visible:outline-ring"
				>
					<UserAvatar user={participant} size={headerAction ? "sm" : "md"} />
					<span className="min-w-0">
						<strong className="block truncate text-base leading-tight">
							{participant.displayName || participant.username}
						</strong>
						<span className="block truncate text-xs text-muted-foreground">
							@{participant.username}
						</span>
					</span>
				</Link>
			) : (
				<div
					aria-hidden="true"
					className="flex min-w-0 flex-1 items-center gap-2"
				>
					<Skeleton
						className={
							headerAction
								? "size-8 shrink-0 rounded-full"
								: "size-10 shrink-0 rounded-full"
						}
					/>
					<div className="min-w-0 space-y-2">
						<Skeleton className="h-3 w-20 max-w-full rounded-full" />
						<Skeleton className="h-2.5 w-14 max-w-full rounded-full" />
					</div>
				</div>
			)}
			{headerAction}
		</header>
	);
}
