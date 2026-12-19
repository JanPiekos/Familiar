import { useEffect, useRef, useState, type SyntheticEvent } from "react";

// /preview may temporarily redirect to a tiny thumbnail while the requested
// size renders. Keep the current image visible until a sharper one loads.
export function useImageSource(src?: string | null, fallback?: string) {
	const [replacement, setReplacement] = useState<{
		source: string;
		url: string;
	}>();
	const active = useRef<{ source: string; cancel: () => void } | undefined>(
		undefined,
	);
	useEffect(
		() => () => {
			if (active.current && active.current.source === src) {
				active.current.cancel();
				active.current = undefined;
			}
		},
		[src],
	);
	const url =
		src && replacement?.source === src ? replacement.url : src || undefined;
	function improve(
		width: number,
		height: number,
		failed = false,
		rendered = 0,
	) {
		if (!src || active.current?.source === src) return;
		const targetSource = src;
		const target = fallback || src;
		const match = /\/media\/[^/?]+\/preview\?size=(\d+)$/.exec(target);
		if (!match) return;
		const requested = Number(match[1]);
		// An original can legitimately be smaller than its preview bucket.
		let best = Math.max(width, height);
		const goal = Math.min(requested, Math.max(512, rendered));
		if (!failed && best >= goal) return;
		const waits = [900, 2500, 6000];
		let timer: ReturnType<typeof setTimeout>,
			cancelled = false;
		active.current = {
			source: src,
			cancel: () => {
				cancelled = true;
				clearTimeout(timer);
			},
		};
		function attempt(index: number) {
			if (cancelled || index >= waits.length) return;
			timer = setTimeout(
				() => {
					const probe = new Image();
					probe.onerror = () => attempt(index + 1);
					probe.onload = () => {
						if (cancelled) return;
						const size = Math.max(probe.naturalWidth, probe.naturalHeight);
						if (size > best) {
							best = size;
							setReplacement({ source: targetSource, url: probe.src });
						}
						if (best < goal) attempt(index + 1);
					};
					probe.src = `${target}&retry=${index + 1}`;
				},
				failed && index === 0 ? 0 : waits[index],
			);
		}
		attempt(0);
	}
	return {
		src: url,
		onLoad: ({ currentTarget: img }: SyntheticEvent<HTMLImageElement>) => {
			const width = Math.max(img.clientWidth, img.clientHeight);
			// Browsers report density-corrected natural sizes for srcSet candidates.
			if (
				img.srcset &&
				width &&
				Math.max(img.naturalWidth, img.naturalHeight) >= width
			)
				return;
			improve(img.naturalWidth, img.naturalHeight, false, width);
		},
		onError: () => improve(0, 0, true),
	};
}
