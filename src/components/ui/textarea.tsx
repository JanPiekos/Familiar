import { IconTextareaDrag } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTextareaDrag";
import type * as React from "react";
import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "src/lib/utils";

function Textarea({
	className,
	resizable = false,
	...props
}: React.ComponentProps<"textarea"> & { resizable?: boolean }) {
	const { t } = useTranslation();
	const uid = useId();
	const drag = useRef<{ y: number; height: number } | null>(null);
	const [height, setHeight] = useState<number>();
	const field = (
		<textarea
			id={props.id ?? uid}
			data-slot="input-group-control"
			className={cn(
				"border border-input bg-transparent outline-none transition-[color] selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:font-medium file:text-foreground file:text-sm placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-transparent text-primary",
				"flex resize-none field-sizing-content min-h-16 w-full rounded-xl px-3 py-2 text-base md:text-sm",
				className,
			)}
			{...props}
			style={height === undefined ? props.style : { ...props.style, height }}
		/>
	);
	if (!resizable) return field;

	function resize(handle: HTMLElement, pixels: number) {
		const area = handle.previousElementSibling as HTMLTextAreaElement;
		const style = getComputedStyle(area);
		setHeight(
			Math.round(
				Math.min(
					parseFloat(style.maxHeight) || Infinity,
					Math.max(parseFloat(style.minHeight) || 1, pixels),
				),
			),
		);
	}

	return (
		<div className="relative flex w-full min-w-0 flex-1 [&>textarea]:pe-7">
			{field}
			{!props.disabled && (
				<button
					type="button"
					className="absolute end-1.5 bottom-1.5 grid size-6 touch-none cursor-ns-resize place-items-center rounded text-muted-foreground hover:text-foreground focus-visible:ring-2"
					aria-label={t("ui.resize_textarea")}
					aria-controls={props.id ?? uid}
					aria-keyshortcuts="ArrowUp ArrowDown"
					onPointerDown={(event) => {
						if (!event.isPrimary || event.button !== 0) return;
						const handle = event.currentTarget;
						drag.current = {
							y: event.clientY,
							height:
								handle.previousElementSibling!.getBoundingClientRect().height,
						};
						handle.setPointerCapture(event.pointerId);
					}}
					onPointerMove={(event) => {
						if (
							drag.current &&
							event.currentTarget.hasPointerCapture(event.pointerId)
						)
							resize(
								event.currentTarget,
								drag.current.height + event.clientY - drag.current.y,
							);
					}}
					onLostPointerCapture={() => {
						drag.current = null;
					}}
					onKeyDown={(event) => {
						if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
						event.preventDefault();
						resize(
							event.currentTarget,
							event.currentTarget.previousElementSibling!.getBoundingClientRect()
								.height + (event.key === "ArrowUp" ? -16 : 16),
						);
					}}
					onClick={(event) => {
						if (event.detail === 0)
							resize(
								event.currentTarget,
								event.currentTarget.previousElementSibling!.getBoundingClientRect()
									.height + 16,
							);
					}}
				>
					<IconTextareaDrag className="size-4" aria-hidden="true" />
				</button>
			)}
		</div>
	);
}

export { Textarea };
