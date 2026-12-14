import { IconBubble2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBubble2";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { useIsTablet } from "@/hooks/ui/use-mobile";

import { ChatInboxSkeleton } from "./chat-skeletons";

const QuickInbox = lazy(() => import("./quick-inbox"));

export function QuickChat({ viewerId }: { viewerId: string }) {
	const { t } = useTranslation();
	const compact = useIsTablet();
	const [open, setOpen] = useState(false);
	const trigger = useRef<HTMLButtonElement>(null);
	const panel = useRef<HTMLDivElement>(null);
	const switchingMenus = useRef(false);

	useEffect(() => {
		if (!open) return;
		switchingMenus.current = false;
		const dismissForOtherMenu = (event: Event) => {
			const target = event.target;
			if (!(target instanceof Element) || panel.current?.contains(target))
				return;
			const otherTrigger = target.closest(
				'[aria-haspopup]:not([aria-haspopup="false"])',
			);
			if (!otherTrigger || otherTrigger === trigger.current) return;
			switchingMenus.current = true;
			setOpen(false);
		};
		// A menu can claim the pointer or focus before Radix reports an outside interaction.
		document.addEventListener("pointerdown", dismissForOtherMenu, true);
		document.addEventListener("focusin", dismissForOtherMenu, true);
		return () => {
			document.removeEventListener("pointerdown", dismissForOtherMenu, true);
			document.removeEventListener("focusin", dismissForOtherMenu, true);
		};
	}, [open]);

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button
					ref={trigger}
					type="button"
					size="icon-xl"
					variant="secondary"
					aria-label={t("header.navigation.messages")}
				>
					<IconBubble2 aria-hidden="true" />
				</Button>
			</PopoverTrigger>
			<PopoverContent
				ref={panel}
				side={compact ? "top" : "bottom"}
				align={compact ? "center" : "end"}
				collisionPadding={8}
				sideOffset={8}
				aria-label={t("ui.chat_inbox")}
				onCloseAutoFocus={(event) => {
					if (switchingMenus.current) event.preventDefault();
				}}
				className="chat-surface grid max-h-(--quick-chat-height) w-[min(24rem,calc(100vw-1rem))] grid-rows-[minmax(0,1fr)] overflow-hidden rounded-(--chat-radius) bg-popover p-0 shadow-xl [--quick-chat-height:min(34rem,var(--radix-popover-content-available-height))]"
				onOpenAutoFocus={(event) => {
					if (compact) {
						event.preventDefault();
						(event.currentTarget as HTMLElement).focus();
					}
				}}
			>
				<Suspense fallback={<ChatInboxSkeleton />}>
					<QuickInbox viewerId={viewerId} onExpand={() => setOpen(false)} />
				</Suspense>
			</PopoverContent>
		</Popover>
	);
}
