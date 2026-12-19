import { Tooltip as TooltipPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "src/lib/utils";
import "./tooltip.css";

type TooltipGroup = {
	closeActive: (() => void) | null;
	closedAt: number;
	skipDelay: number;
	skipExit?: () => void;
	lastPosition?: { rect: DOMRect; side?: string; time: number };
};

const TooltipGroupContext =
	React.createContext<React.RefObject<TooltipGroup> | null>(null);
const TriggerContext = React.createContext<{
	open: boolean;
	change: (open: boolean) => void;
	transition: "normal" | "switch-in" | "switch-out";
	skipExit: () => void;
} | null>(null);

function TooltipProvider({
	delayDuration = 0,
	skipDelayDuration = 300,
	children,
	...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
	const inherited = React.useContext(TooltipGroupContext);
	const group = React.useRef<TooltipGroup>({
		closeActive: null,
		closedAt: -Infinity,
		skipDelay: skipDelayDuration,
	});
	React.useEffect(() => {
		group.current.skipDelay = skipDelayDuration;
	}, [skipDelayDuration]);
	if (inherited) return <>{children}</>;
	return (
		<TooltipGroupContext.Provider value={group}>
			<TooltipPrimitive.Provider
				delayDuration={delayDuration}
				skipDelayDuration={skipDelayDuration}
				{...props}
			>
				{children}
			</TooltipPrimitive.Provider>
		</TooltipGroupContext.Provider>
	);
}

function TooltipRoot({
	open: controlled,
	defaultOpen = false,
	onOpenChange,
	...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) {
	const [local, setLocal] = React.useState(defaultOpen);
	const [transition, setTransition] = React.useState<
		"normal" | "switch-in" | "switch-out"
	>("normal");
	const skipExit = React.useCallback(() => setTransition("switch-out"), []);
	const open = controlled ?? local;
	const group = React.useContext(TooltipGroupContext)!;
	const close = React.useCallback(() => {
		setLocal(false);
		onOpenChange?.(false);
	}, [onOpenChange]);

	React.useEffect(
		() => () => {
			if (group.current.closeActive === close) group.current.closeActive = null;
		},
		[group, close],
	);

	const change = React.useCallback(
		(next: boolean) => {
			const current = group.current;
			if (next) {
				if (current.closeActive === close && open) return;
				const switching = current.skipExit && current.skipExit !== skipExit;
				if (switching) current.skipExit?.();
				setTransition(switching ? "switch-in" : "normal");
				current.closeActive?.();
				current.closeActive = close;
			} else if (current.closeActive === close) {
				current.closeActive = null;
				current.closedAt = performance.now();
			}
			setLocal(next);
			onOpenChange?.(next);
		},
		[close, group, onOpenChange, open, skipExit],
	);
	const trigger = React.useMemo(
		() => ({ open, change, transition, skipExit }),
		[open, change, transition, skipExit],
	);
	return (
		<TriggerContext.Provider value={trigger}>
			<TooltipPrimitive.Root {...props} open={open} onOpenChange={change} />
		</TriggerContext.Provider>
	);
}

function Tooltip(props: React.ComponentProps<typeof TooltipPrimitive.Root>) {
	const shared = React.useContext(TooltipGroupContext);
	return shared ? (
		<TooltipRoot {...props} />
	) : (
		<TooltipProvider>
			<TooltipRoot {...props} />
		</TooltipProvider>
	);
}

function TooltipTrigger({
	onPointerEnter,
	onPointerDown,
	onClick,
	...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
	const state = React.useContext(TriggerContext)!;
	const group = React.useContext(TooltipGroupContext)!;
	const touch = React.useRef<"open" | "close" | null>(null);
	return (
		<TooltipPrimitive.Trigger
			{...props}
			data-slot="tooltip-trigger"
			onPointerEnter={(event) => {
				onPointerEnter?.(event);
				if (
					!event.defaultPrevented &&
					event.pointerType === "mouse" &&
					(group.current.closeActive ||
						performance.now() - group.current.closedAt <
							group.current.skipDelay)
				)
					state.change(true);
			}}
			onPointerDown={(event) => {
				onPointerDown?.(event);
				touch.current =
					event.pointerType === "touch" &&
					!event.currentTarget.matches("a[href],button,input,[role=button]")
						? state.open
							? "close"
							: "open"
						: null;
				if (touch.current) event.preventDefault();
			}}
			onClick={(event) => {
				onClick?.(event);
				if (touch.current) {
					const next = touch.current === "open";
					touch.current = null;
					event.preventDefault();
					state.change(next);
				}
			}}
		/>
	);
}

// Radix positions the outer wrapper. Animate the surface inside it so collision
// handling stays in charge of the destination, including near viewport edges.
function TooltipPosition() {
	const marker = React.useRef<HTMLSpanElement>(null);
	const group = React.useContext(TooltipGroupContext)!;
	const { skipExit, transition } = React.useContext(TriggerContext)!;
	const switching = transition === "switch-in";
	React.useLayoutEffect(() => {
		const surface = marker.current?.parentElement;
		if (!surface) return;
		group.current.skipExit = skipExit;
		const previous = switching ? group.current.lastPosition : undefined;
		group.current.lastPosition = undefined;
		let animation: Animation | undefined;
		let observer: MutationObserver | undefined;
		function move(element: HTMLElement) {
			// Radix suppresses animation while it measures the portal offscreen.
			if (element.style.animationName === "none") return;
			observer?.disconnect();
			if (
				!previous ||
				performance.now() - previous.time > group.current.skipDelay ||
				previous.side !== element.dataset.side
			)
				return;
			const target = element.getBoundingClientRect();
			const x =
				previous.rect.left +
				previous.rect.width / 2 -
				target.left -
				target.width / 2;
			const y =
				element.dataset.side === "top"
					? previous.rect.bottom - target.bottom
					: previous.rect.top - target.top;
			const distance = Math.hypot(x, y);
			if (distance < 1 || distance > 180) return;
			animation = element.animate(
				[{ translate: `${x}px ${y}px` }, { translate: "0 0" }],
				{ duration: 120, easing: "cubic-bezier(.2,.8,.2,1)" },
			);
		}
		if (
			previous &&
			typeof surface.animate === "function" &&
			!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches &&
			document.documentElement.dataset.a11yReduceMotion !== "true"
		) {
			observer = new MutationObserver(() => move(surface));
			observer.observe(surface, {
				attributes: true,
				attributeFilter: ["style"],
			});
			move(surface);
		}
		return () => {
			if (group.current.skipExit === skipExit)
				group.current.skipExit = undefined;
			if (surface.isConnected && surface.style.animationName !== "none") {
				group.current.lastPosition = {
					rect: surface.getBoundingClientRect(),
					side: surface.dataset.side,
					time: performance.now(),
				};
			}
			observer?.disconnect();
			animation?.cancel();
		};
	}, [group, skipExit, switching]);
	return <span ref={marker} hidden />;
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
	const { open, transition } = React.useContext(TriggerContext)!;
	if (!open && transition === "switch-out") return null;
	return (
		<TooltipPrimitive.Portal>
			<TooltipPrimitive.Content
				data-slot="tooltip-content"
				data-variant={variant}
				data-switching={transition === "switch-in" || undefined}
				sideOffset={sideOffset}
				arrowPadding={variant === "popover" ? 16 : undefined}
				className={cn(
					"z-50 w-fit origin-(--radix-tooltip-content-transform-origin) rounded-2xl bg-input px-3 py-1.5 text-secondary-foreground text-xs",
					variant === "popover" &&
						"max-w-[min(24rem,calc(100vw-2rem))] rounded-xl border border-border bg-popover px-3 py-2 text-left text-sm leading-relaxed text-popover-foreground shadow-lg [overflow-wrap:anywhere]",
					className,
				)}
				{...props}
			>
				<TooltipPosition />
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
