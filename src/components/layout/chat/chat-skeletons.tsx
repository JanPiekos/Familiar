import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { CHAT_SIDEBAR_SKELETON_ROWS } from "./constants";

export function ChatListSkeleton() {
	const { t } = useTranslation();
	return (
		<div role="status" className="min-h-0 overflow-hidden">
			<span className="sr-only">{t("ui.loading")}</span>
			<div
				aria-hidden="true"
				className="flex flex-col gap-1 p-1.5"
			>
				{CHAT_SIDEBAR_SKELETON_ROWS.map((row) => (
					<div
						key={row.name + row.message}
						className="flex items-center gap-3 p-1.5 pe-4"
					>
						<Skeleton className="size-12 shrink-0 rounded-full" />
						<div className="min-w-0 flex-1 space-y-2">
							<Skeleton
								className={cn("h-3 max-w-full rounded-full", row.name)}
							/>
							<Skeleton
								className={cn("h-2.5 max-w-full rounded-full", row.message)}
							/>
						</div>
						<div className="flex h-12 shrink-0 flex-col items-end justify-between py-1.5">
							<Skeleton className={cn("h-2.5 rounded-full", row.time)} />
							{row.unread && <Skeleton className="size-4 rounded-full" />}
						</div>
					</div>
				))}
			</div>
		</div>
	);
}

export function ChatInboxSkeleton() {
	return (
		<div className="flex min-h-0 flex-1 flex-col overflow-hidden">
			<div
				aria-hidden="true"
				className="flex shrink-0 flex-col gap-2 border-b px-(--chat-inset) pt-(--chat-inset)"
			>
				<div className="flex h-11 items-center justify-between">
					<Skeleton className="h-4 w-12 rounded-full" />
					<Skeleton className="h-11 w-30 rounded-full" />
				</div>
				<Skeleton className="h-10 w-full rounded-full" />
				<div className="grid h-10 grid-cols-2 place-items-center">
					<Skeleton className="h-3 w-9 rounded-full" />
					<Skeleton className="h-3 w-14 rounded-full" />
				</div>
			</div>
			<ChatListSkeleton />
		</div>
	);
}

export function ChatMessagesSkeleton() {
	const { t } = useTranslation();
	return (
		<div
			role="status"
			className="min-h-0 flex-1 overflow-hidden p-(--chat-inset)"
		>
			<span className="sr-only">{t("ui.loading")}</span>
			<div aria-hidden="true" className="flex flex-col gap-4">
				<Skeleton className="my-4 h-6 w-20 self-center rounded-full" />
				<Skeleton className="h-10 w-2/5 max-w-56 rounded-[20px]" />
				<div className="flex flex-col items-end gap-1">
					<Skeleton className="h-10 w-3/5 max-w-72 rounded-[20px] rounded-br-md" />
					<Skeleton className="h-9 w-1/3 max-w-40 rounded-[20px] rounded-tr-md" />
				</div>
				<Skeleton className="h-12 w-1/2 max-w-64 rounded-[20px]" />
			</div>
		</div>
	);
}
