import { useLayoutEffect, useRef, useState } from "react";

/** Measure text blocks individually, or check whether a row of chips wraps. */
export function useSingleLineText<T extends HTMLElement>(
	layout: "text" | "row" = "text",
) {
	const textRef = useRef<T>(null);
	const [fits, setFits] = useState(false);

	useLayoutEffect(() => {
		const text = textRef.current;
		if (!text || typeof ResizeObserver === "undefined") return;

		const blocks = text.children.length ? Array.from(text.children) : [text];
		const update = () => {
			if (layout === "row") {
				const first = text.firstElementChild;
				const last = text.lastElementChild;
				setFits(
					!first ||
						!last ||
						first === last ||
						last.getBoundingClientRect().top <
							first.getBoundingClientRect().bottom,
				);
				return;
			}
			setFits(
				blocks.every((block) => {
					const lineHeight = Number.parseFloat(
						getComputedStyle(block).lineHeight,
					);
					return block.clientHeight <= lineHeight + 1;
				}),
			);
		};
		const observer = new ResizeObserver(update);
		if (layout === "row") {
			observer.observe(text);
		} else {
			for (const block of blocks) observer.observe(block);
		}
		update();

		return () => observer.disconnect();
	}, [layout]);

	return { textRef, fits };
}
