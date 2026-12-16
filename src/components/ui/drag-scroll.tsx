import { ScrollShadow } from "@heroui/react";
import { Slot } from "radix-ui";
import { type ComponentProps, type PointerEvent, useRef } from "react";

type Gesture = {
	id: number;
	x: number;
	y: number;
	offset: number;
	active: boolean;
};

/** Adds mouse dragging along the scroll axis. Touch uses native scrolling. */
export function DragScroll({
	asChild,
	orientation = "horizontal",
	...props
}: ComponentProps<"div"> & {
	asChild?: boolean;
	orientation?: "horizontal" | "vertical";
}) {
	const gesture = useRef<Gesture | null>(null);
	const suppressClick = useRef(false);
	const Viewport = asChild ? Slot.Root : "div";
	const vertical = orientation === "vertical";
	const scrollOffset = vertical ? "scrollTop" : "scrollLeft";

	function checkOverflow(viewport: HTMLElement) {
		const overflows = vertical
			? viewport.scrollHeight > viewport.clientHeight + 1
			: viewport.scrollWidth > viewport.clientWidth + 1;
		viewport.toggleAttribute("data-can-drag", overflows);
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
					offset: event.currentTarget[scrollOffset],
					active: false,
				};
			}}
			onPointerMove={(event) => {
				const current = gesture.current;
				if (!current || current.id !== event.pointerId) return;
				const dx = event.clientX - current.x;
				const dy = event.clientY - current.y;
				const distance = vertical ? dy : dx;
				if (!current.active) {
					const cross = vertical ? dx : dy;
					if (Math.abs(distance) < 6 || Math.abs(distance) < Math.abs(cross))
						return;
					current.active = true;
					event.currentTarget.dataset.dragging = "true";
					event.currentTarget.setPointerCapture(event.pointerId);
				}
				event.preventDefault();
				event.currentTarget[scrollOffset] = current.offset - distance;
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

export function DragScrollShadow({
	orientation = "horizontal",
	...props
}: ComponentProps<typeof ScrollShadow>) {
	return (
		<DragScroll asChild orientation={orientation}>
			<ScrollShadow {...props} orientation={orientation} />
		</DragScroll>
	);
}

export function HorizontalScrollShadow(
	props: Omit<ComponentProps<typeof ScrollShadow>, "orientation">,
) {
	return <DragScrollShadow {...props} orientation="horizontal" />;
}
