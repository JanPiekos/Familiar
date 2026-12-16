import type React from "react";
import { SkeletonBox } from "skullet/react";

import { cn } from "@/lib/utils";

// Keep the layout's responsive dimensions, including grid cells and aspect ratios.
function SkeletonFill() {
	return (
		<SkeletonBox
			className="absolute inset-0"
			width="100%"
			height="100%"
			radius="inherit"
		/>
	);
}

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			aria-hidden="true"
			data-slot="skeleton"
			className={cn("relative rounded-md", className)}
			{...props}
		>
			<SkeletonFill />
		</div>
	);
}

function SkeletonText({ className, ...props }: React.ComponentProps<"span">) {
	return (
		<span
			aria-hidden="true"
			className={cn("relative block", className)}
			{...props}
		>
			<span className="invisible">{"\u00a0"}</span>
			<span
				data-slot="skeleton"
				className="absolute inset-x-0 top-1/2 h-[0.75em] -translate-y-1/2 rounded-md"
			>
				<SkeletonFill />
			</span>
		</span>
	);
}

export { Skeleton, SkeletonText };
