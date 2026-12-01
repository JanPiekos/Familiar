import type React from "react";
import type { IconProps } from "../../icons-props";
import { getIconClassName } from "../../icons-props";

export const OutlineClose: React.FC<IconProps> = ({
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
		<title>Close</title>
		<path
			fillRule="evenodd"
			clipRule="evenodd"
			d="M17.657 6.343a1 1 0 0 0-1.414 0L12 10.586 7.757 6.344a1 1 0 1 0-1.414 1.414L10.585 12l-4.242 4.242a1 1 0 0 0 1.414 1.415L12 13.414l4.243 4.243a1 1 0 0 0 1.414-1.414L13.414 12l4.243-4.243a1 1 0 0 0 0-1.414Z"
			fill="currentColor"
		/>
	</svg>
);
