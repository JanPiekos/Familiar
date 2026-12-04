import { Tooltip as TooltipPrimitive } from "radix-ui";
import type * as React from "react";

import { cn } from "src/lib/utils";

function TooltipProvider({
	delayDuration = 0,
	...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
	return (
		<TooltipPrimitive.Provider
			data-slot="tooltip-provider"
			delayDuration={delayDuration}
			{...props}
		/>
	);
}

function Tooltip({
	...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) {
	return (
		<TooltipProvider>
			<TooltipPrimitive.Root data-slot="tooltip" {...props} />
		</TooltipProvider>
	);
}

function TooltipTrigger({
	...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
	return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

function TooltipContent({
	className,
	variant = "default",
	sideOffset = variant === "popover" ? 8 : 0,
	children,
	...props
}: React.ComponentProps<typeof TooltipPrimitive.Content> & {
	variant?: "default" | "popover";
}) {
	return (
		<TooltipPrimitive.Portal>
			<TooltipPrimitive.Content
				data-slot="tooltip-content"
				data-variant={variant}
				sideOffset={sideOffset}
				arrowPadding={variant === "popover" ? 16 : undefined}
				className={cn(
					"fade-in-0 zoom-in-95 data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-50 w-fit origin-(--radix-tooltip-content-transform-origin) animate-in rounded-2xl bg-input px-3 py-1.5 text-secondary-foreground text-xs data-[state=closed]:animate-out",
					variant === "popover" && "max-w-[min(24rem,calc(100vw-2rem))] rounded-xl border border-border bg-popover px-3 py-2 text-left text-sm leading-relaxed text-popover-foreground shadow-lg [overflow-wrap:anywhere]",
					className,
				)}
				{...props}
			>
				{children}
				{variant === "popover" ? (
					<TooltipPrimitive.Arrow
						aria-hidden="true"
						width={12}
						height={6}
						className="-translate-y-px fill-popover [filter:drop-shadow(0_1px_0_var(--border))]"
					/>
				) : (
					<TooltipPrimitive.Arrow className="z-50 size-2.5 translate-y-[calc(-50%-2px)] rotate-45 rounded-[2px] bg-input fill-input" />
				)}
			</TooltipPrimitive.Content>
		</TooltipPrimitive.Portal>
	);
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
