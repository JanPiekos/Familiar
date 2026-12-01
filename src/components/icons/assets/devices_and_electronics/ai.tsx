import type React from "react";
import type { IconProps } from "../../icons-props";
import { getIconClassName } from "../../icons-props";

export const OutlineAI: React.FC<IconProps> = ({
	className,
	size = 24,
	style,
}) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 24 24"
		fill="none"
		xmlns="http://www.w3.org/2000/svg"
		style={style}
		className={getIconClassName(className)}
	>
		<title>Ai</title>
		<path
			fillRule="evenodd"
			clipRule="evenodd"
			d="M17 8a1 1 0 0 0 1-1V6h1a1 1 0 1 0 0-2h-1V3a1 1 0 1 0-2 0v1h-1a1 1 0 1 0 0 2h1v1a1 1 0 0 0 1 1Zm3 11a1 1 0 0 0-1-1h-1v-1a1 1 0 1 0-2 0v1h-1a1 1 0 1 0 0 2h1v1a1 1 0 1 0 2 0v-1h1a1 1 0 0 0 1-1Z"
			fill="currentColor"
		/>
		<path
			fillRule="evenodd"
			clipRule="evenodd"
			d="M8.594 7.198c.255-1.6 2.557-1.6 2.813 0a4.09 4.09 0 0 0 3.394 3.395c1.6.255 1.6 2.557 0 2.813a4.09 4.09 0 0 0-3.395 3.395c-.255 1.6-2.557 1.6-2.812 0a4.09 4.09 0 0 0-3.395-3.395c-1.6-.256-1.6-2.558 0-2.813a4.09 4.09 0 0 0 3.395-3.395ZM10 9.282a6.098 6.098 0 0 1-2.717 2.717A6.098 6.098 0 0 1 10 14.717a6.098 6.098 0 0 1 2.718-2.718A6.098 6.098 0 0 1 10 9.282Z"
			fill="currentColor"
		/>
	</svg>
);
