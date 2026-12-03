import { type ReactNode, useMemo } from "react";
import { getUserAccentStylesFromHex } from "@/lib/colors";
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
	const { avatarBgStyle, avatarForegroundStyle, coverBgStyle } = useMemo(
		() => getUserAccentStylesFromHex(color),
		[color],
	);
	return (
		<div
			className={cn("@container relative isolate aspect-4/3 w-full", className)}
		>
			<svg
				aria-hidden="true"
				viewBox="0 0 360 270"
				preserveAspectRatio="none"
				className="absolute inset-0 size-full overflow-visible stroke-border/80"
				style={{ fill: avatarBgStyle.backgroundColor }}
			>
				<path
					d="M37 1h69c10 0 16 4 22 12l18 25h177a36 36 0 0 1 36 36V233a36 36 0 0 1-36 36H37a36 36 0 0 1-36-36V37A36 36 0 0 1 37 1Z"
					vectorEffect="non-scaling-stroke"
				/>
			</svg>
			<div
				aria-hidden="true"
				className="pointer-events-none absolute top-1.5 left-[18%] grid size-6 -translate-x-1/2 place-items-center"
				style={avatarForegroundStyle}
			>
				{tabIcon}
			</div>
			<div
				aria-hidden="true"
				className="absolute inset-x-4 top-8 bottom-4 -rotate-2 rounded-xl border border-border/60 bg-background shadow-sm"
			/>
			<div
				className="absolute inset-x-px top-10 bottom-px overflow-hidden rounded-[calc(10cqw-1px)] border border-border/70 shadow-sm"
				style={coverBgStyle}
			>
				{children}
			</div>
		</div>
	);
}
