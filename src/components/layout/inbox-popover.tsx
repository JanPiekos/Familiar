import { type ReactNode, useEffect, useEffectEvent, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { useIsTablet } from "@/hooks/ui/use-mobile";

export function InboxBadge({ count }: { count: number }) {
	if (count <= 0) return null;
	return (
		<span
			aria-hidden="true"
			className="pointer-events-none absolute -end-0.75 -top-1.25 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.6875rem] leading-none font-semibold text-primary-foreground tabular-nums ring-2 ring-background [text-box-trim:none]"
		>
			{count > 99 ? "99+" : count}
		</span>
	);
}

export function InboxPopover({
	open,
	onOpenChange,
	triggerLabel,
	unread,
	label,
	icon,
	children,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	triggerLabel: string;
	unread: number;
	label: string;
	icon: ReactNode;
	children: ReactNode;
}) {
	const compact = useIsTablet();
	const trigger = useRef<HTMLButtonElement>(null);
	const panel = useRef<HTMLDivElement>(null);
	const switchingMenus = useRef(false);
	const closeForMenu = useEffectEvent(() => onOpenChange(false));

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
			closeForMenu();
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
		<Popover open={open} onOpenChange={onOpenChange}>
			<PopoverTrigger asChild>
				<Button
					ref={trigger}
					type="button"
					size="icon-xl"
					variant="secondary"
					aria-label={triggerLabel}
					className="relative"
				>
					{icon}
					<InboxBadge count={unread} />
				</Button>
			</PopoverTrigger>
			<PopoverContent
				ref={panel}
				side={compact ? "top" : "bottom"}
				align={compact ? "center" : "end"}
				collisionPadding={8}
				sideOffset={8}
				aria-label={label}
				onCloseAutoFocus={(event) => {
					if (switchingMenus.current) event.preventDefault();
				}}
				className="chat-surface grid max-h-(--quick-chat-height) w-[min(24rem,calc(100vw-1rem))] grid-rows-[minmax(0,1fr)] overflow-hidden rounded-(--chat-radius) bg-popover p-0 shadow-xl [--quick-chat-height:min(34rem,var(--radix-popover-content-available-height))]"
				onOpenAutoFocus={(event) => {
					const content = event.currentTarget as HTMLElement;
					const initial = compact ? content : content.querySelector("input");
					if (initial) {
						event.preventDefault();
						initial.focus({ preventScroll: true });
					}
				}}
			>
				{children}
			</PopoverContent>
		</Popover>
	);
}
