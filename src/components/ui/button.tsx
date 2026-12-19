import type { VariantProps } from "class-variance-authority";
import { buttonVariants } from "./button-variants";
import { Slot } from "radix-ui";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "src/lib/utils";

type ButtonProps = Omit<React.ComponentProps<"button">, "children"> &
	VariantProps<typeof buttonVariants> & {
		asChild?: boolean;
		onHold?: () => void;
		holdDuration?: number;
		onHoldCompleted?: (completed: boolean) => void;
		children?: React.ReactNode | ((completed: boolean) => React.ReactNode);
	};

function Button({
	className,
	variant = "default",
	size = "default",
	asChild = false,
	onHold,
	holdDuration = 3000,
	onHoldCompleted,
	onClick,
	onPointerDown,
	onPointerUp,
	onPointerLeave,
	children,
	...props
}: ButtonProps) {
	const Comp = asChild ? Slot.Root : "button";
	const [isHolding, setIsHolding] = useState(false);
	const [holdCompleted, setHoldCompleted] = useState(false);
	const holdCompletedRef = useRef(false);
	const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const visualTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const pointerDownTime = useRef(0);
	const isTap = useRef(true);

	const clearHoldTimers = useCallback(() => {
		if (visualTimer.current) {
			clearTimeout(visualTimer.current);
			visualTimer.current = null;
		}

		if (holdTimer.current) {
			clearTimeout(holdTimer.current);
			holdTimer.current = null;
		}
	}, []);

	const setHoldCompletedState = (completed: boolean) => {
		if (holdCompletedRef.current === completed) return;

		holdCompletedRef.current = completed;
		setHoldCompleted(completed);
		onHoldCompleted?.(completed);
	};

	useEffect(() => {
		return () => {
			clearHoldTimers();
		};
	}, [clearHoldTimers]);

	const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
		if (props.disabled || !onHold || e.button !== 0) {
			onPointerDown?.(e);
			return;
		}

		isTap.current = true;
		pointerDownTime.current = Date.now();
		setHoldCompletedState(false);
		clearHoldTimers();

		visualTimer.current = setTimeout(() => {
			setIsHolding(true);
		}, 150);

		holdTimer.current = setTimeout(() => {
			clearHoldTimers();
			setIsHolding(false);
			setHoldCompletedState(true);
			onHold();
		}, holdDuration);

		onPointerDown?.(e);
	};

	const cancelHold = () => {
		clearHoldTimers();
		setIsHolding(false);
	};

	const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
		if (!onHold) {
			onPointerUp?.(e);
			return;
		}

		cancelHold();
		const duration = Date.now() - pointerDownTime.current;
		isTap.current = duration <= 200;
		onPointerUp?.(e);
	};

	const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
		if (!onHold) {
			onPointerLeave?.(e);
			return;
		}

		cancelHold();
		isTap.current = false;
		onPointerLeave?.(e);
	};

	const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
		if (onHold) {
			e.preventDefault();
			e.stopPropagation();
			return;
		}

		onClick?.(e);
	};

	const getFillStyles = (v: string) => {
		switch (v) {
			case "destructive":
				return "bg-destructive !text-white [&_svg]:!text-white";
			case "secondary":
			case "outline":
			case "ghost":
				return "bg-foreground !text-background [&_svg]:!text-background";
			case "link":
			case "link_ghost":
				return "bg-accent !text-accent-foreground [&_svg]:!text-accent-foreground";
			default:
				return "bg-primary !text-primary-foreground [&_svg]:!text-primary-foreground";
		}
	};

	const renderedChildren =
		typeof children === "function" ? children(holdCompleted) : children;

	if (asChild) {
		return (
			<Comp
				data-slot="button"
				data-variant={variant}
				data-size={size}
				className={cn(buttonVariants({ variant, size, className }))}
				onClick={onClick}
				onPointerDown={onPointerDown}
				onPointerUp={onPointerUp}
				onPointerLeave={onPointerLeave}
				{...props}
			>
				{renderedChildren}
			</Comp>
		);
	}

	return (
		<Comp
			data-slot="button"
			data-variant={variant}
			data-size={size}
			className={cn(
				buttonVariants({ variant, size, className }),
				onHold && "relative overflow-hidden",
			)}
			onPointerDown={onHold ? handlePointerDown : onPointerDown}
			onPointerUp={onHold ? handlePointerUp : onPointerUp}
			onPointerLeave={onHold ? handlePointerLeave : onPointerLeave}
			onClick={onHold ? handleClick : onClick}
			{...props}
		>
			{onHold && (
				<span
					className={cn(
						"absolute inset-0 z-10 pointer-events-none border-transparent transition-all ease-linear",
						"inline-flex items-center justify-center gap-1.5 text-sm font-medium whitespace-nowrap rounded-full",
						getFillStyles(variant as string),
					)}
					style={{
						clipPath: isHolding ? "inset(0 0 0 0)" : "inset(0 100% 0 0)",
						transitionDuration: isHolding
							? `${holdDuration - 150}ms`
							: "0ms",
						transitionProperty: "clip-path",
						transitionTimingFunction: "linear",
					}}
				>
					{renderedChildren}
				</span>
			)}

			{renderedChildren}
		</Comp>
	);
}

export { Button };
