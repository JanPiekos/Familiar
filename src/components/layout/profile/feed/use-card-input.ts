import { type RefObject, useEffect } from "react";

// Escape restores focus to More. Once the mouse moves, hover should own the
// reveal again, even if the browser still considers that button focus-visible.
export function useCardInput(container: RefObject<HTMLElement | null>) {
	useEffect(() => {
		const setInput = (input: "pointer" | "keyboard") => {
			const element = container.current;
			if (element && element.dataset.cardInput !== input)
				element.dataset.cardInput = input;
		};
		const pointer = () => setInput("pointer");
		const keyboard = (event: KeyboardEvent) => {
			if (!event.altKey && !event.ctrlKey && !event.metaKey) setInput("keyboard");
		};
		document.addEventListener("pointermove", pointer, true);
		document.addEventListener("pointerdown", pointer, true);
		document.addEventListener("keydown", keyboard, true);
		return () => {
			document.removeEventListener("pointermove", pointer, true);
			document.removeEventListener("pointerdown", pointer, true);
			document.removeEventListener("keydown", keyboard, true);
		};
	}, [container]);
}
