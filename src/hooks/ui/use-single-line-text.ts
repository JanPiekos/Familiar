import { useLayoutEffect, useRef, useState } from "react";

/** Measure a text element or each text block in a wrapper. */
export function useSingleLineText<T extends HTMLElement>() {
	const textRef = useRef<T>(null);
	const [fits, setFits] = useState(false);

	useLayoutEffect(() => {
		const text = textRef.current;
		if (!text || typeof ResizeObserver === "undefined") return;

		const blocks = text.children.length ? Array.from(text.children) : [text];
		const update = () => {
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
		for (const block of blocks) observer.observe(block);
		update();

		return () => observer.disconnect();
	}, []);

	return { textRef, fits };
}
