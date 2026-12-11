import { ScrollShadow } from "@heroui/react";
import { Slot } from "radix-ui";
import { type ComponentProps, type PointerEvent, useRef } from "react";

type Gesture = {
	id: number;
	x: number;
	y: number;
	scrollLeft: number;
	active: boolean;
};

/** Adds mouse dragging to a horizontal viewport. Touch uses native scrolling. */
export function DragScroll({
	asChild,
	...props
}: ComponentProps<"div"> & { asChild?: boolean }) {
	const gesture = useRef<Gesture | null>(null);
	const suppressClick = useRef(false);
	const Viewport = asChild ? Slot.Root : "div";

	function checkOverflow(row: HTMLElement) {
		const overflows = row.scrollWidth > row.clientWidth + 1;
		row.toggleAttribute("data-can-drag", overflows);
		return overflows;
	}

	function finish(event: PointerEvent<HTMLElement>) {
		const current = gesture.current;
		if (!current || current.id !== event.pointerId) return;
		gesture.current = null;
		delete event.currentTarget.dataset.dragging;
		if (!current.active) return;
		suppressClick.current = true;
		if (event.currentTarget.hasPointerCapture(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
	}

	return (
		<Viewport
			{...props}
			data-drag-scroll=""
			onPointerEnter={(event) => checkOverflow(event.currentTarget)}
			onPointerDown={(event) => {
				suppressClick.current = false;
				if (event.pointerType !== "mouse" || event.button !== 0) return;
				const target = event.target;
				if (
					!(target instanceof Element) ||
					target.closest("[data-drag-scroll]") !== event.currentTarget ||
					target.closest(
						"input, textarea, select, [contenteditable=true], [role=slider], [draggable=true], [data-slot=sortable-item-handle]",
					)
				)
					return;
				if (!checkOverflow(event.currentTarget)) return;
				gesture.current = {
					id: event.pointerId,
					x: event.clientX,
					y: event.clientY,
					scrollLeft: event.currentTarget.scrollLeft,
					active: false,
				};
			}}
			onPointerMove={(event) => {
				const current = gesture.current;
				if (!current || current.id !== event.pointerId) return;
				const dx = event.clientX - current.x;
				if (!current.active) {
					if (
						Math.abs(dx) < 6 ||
						Math.abs(dx) < Math.abs(event.clientY - current.y)
					)
						return;
					current.active = true;
					event.currentTarget.dataset.dragging = "true";
					event.currentTarget.setPointerCapture(event.pointerId);
				}
				event.preventDefault();
				event.currentTarget.scrollLeft = current.scrollLeft - dx;
			}}
			onPointerUp={finish}
			onPointerCancel={finish}
			onLostPointerCapture={finish}
			onPointerLeave={(event) => {
				if (!gesture.current?.active) finish(event);
			}}
			onDragStart={(event) => {
				if (gesture.current) event.preventDefault();
			}}
			onClickCapture={(event) => {
				if (suppressClick.current && event.detail > 0) {
					event.preventDefault();
					event.stopPropagation();
				}
				suppressClick.current = false;
			}}
		/>
	);
}

export function HorizontalScrollShadow(
	props: Omit<ComponentProps<typeof ScrollShadow>, "orientation">,
) {
	return (
		<DragScroll asChild>
			<ScrollShadow {...props} orientation="horizontal" />
		</DragScroll>
	);
}
