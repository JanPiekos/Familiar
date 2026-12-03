import { type CSSProperties, type ReactNode, useMemo } from "react";
import { generateTailwindPalette, getReadableTextColor } from "@/lib/colors";
import { cn } from "@/lib/utils";
export function FolderCardArtwork({
	children,
	className,
	tabIcon,
	color,
}: {
	children: ReactNode;
	className?: string;
	tabIcon: ReactNode;
	color?: string | null;
}) {
	const shades = useMemo(() => {
		if (!color) return undefined;
		const { palette } = generateTailwindPalette(color, { baseShade: 500 });
		return {
			"--folder-tab": palette[300],
			"--folder-tab-dark": palette[700],
			"--folder-ink": getReadableTextColor(palette[300]),
			"--folder-ink-dark": getReadableTextColor(palette[700]),
			"--folder-face": palette[100],
			"--folder-face-dark": palette[900],
		} as CSSProperties;
	}, [color]);
	return (
		<div
			style={shades}
			className={cn("@container relative isolate aspect-4/3 w-full", className)}
		>
			<svg
				aria-hidden="true"
				viewBox="0 0 360 270"
				preserveAspectRatio="none"
				className="absolute inset-0 size-full overflow-visible fill-(--folder-tab,var(--input)) stroke-border/80 dark:fill-(--folder-tab-dark,var(--input))"
			>
				<path
					d="M37 1h69c10 0 16 4 22 12l18 25h177a36 36 0 0 1 36 36V233a36 36 0 0 1-36 36H37a36 36 0 0 1-36-36V37A36 36 0 0 1 37 1Z"
					vectorEffect="non-scaling-stroke"
				/>
			</svg>
			<div
				aria-hidden="true"
				className="pointer-events-none absolute top-1.5 left-[18%] grid size-6 -translate-x-1/2 place-items-center text-(--folder-ink,var(--foreground)) dark:text-(--folder-ink-dark,var(--foreground))"
			>
				{tabIcon}
			</div>
			<div
				aria-hidden="true"
				className="absolute inset-x-4 top-8 bottom-4 -rotate-2 rounded-xl border border-border/60 bg-background shadow-sm"
			/>
			<div className="absolute inset-x-px top-10 bottom-px overflow-hidden rounded-[calc(10cqw-1px)] border border-border/70 bg-(--folder-face,var(--muted)) shadow-sm dark:bg-(--folder-face-dark,var(--muted))">
				{children}
			</div>
		</div>
	);
}
