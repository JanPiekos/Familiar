import { type PointerEvent, useCallback, useEffect, useRef } from "react";

/** Place the magnifier outside the image's cropping and animation layers. */
export function useImageZoomCursor(src?: string | null) {
	const active = useRef<{
		surface: HTMLElement;
		cursor: HTMLSpanElement;
	} | null>(null);

	const hide = useCallback(() => {
		if (!active.current) return;
		active.current.surface.removeAttribute("data-zoom-cursor-active");
		active.current.cursor.remove();
		active.current = null;
		window.removeEventListener("blur", hide);
	}, []);

	useEffect(() => {
		if (src) return hide;
	}, [src, hide]);

	function track(event: PointerEvent<HTMLElement>) {
		if (event.pointerType !== "mouse") {
			hide();
			return;
		}
		const surface = event.currentTarget;
		if (active.current?.surface !== surface) {
			hide();
			if (window.matchMedia("(forced-colors: active)").matches) return;
			const cursor = document.createElement("span");
			cursor.setAttribute("aria-hidden", "true");
			cursor.dataset.imageZoomCursor = surface.dataset.zoomDirection;
			document.body.append(cursor);
			surface.setAttribute("data-zoom-cursor-active", "");
			active.current = { surface, cursor };
			window.addEventListener("blur", hide);
		}
		// The centre of the lens in both 24px cursor assets is at (11, 11).
		active.current.cursor.style.transform = `translate3d(${event.clientX - 11}px, ${event.clientY - 11}px, 0)`;
	}

	return {
		hide,
		handlers: {
			onPointerEnter: track,
			onPointerMove: track,
			onPointerLeave: hide,
			onPointerCancel: hide,
		},
	};
}
