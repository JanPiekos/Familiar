import type React from "react";
import type { IconProps } from "../../icons-props";
import { getIconClassName } from "../../icons-props";

export const OutlineStar: React.FC<IconProps> = ({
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
		<title>Star</title>
		<path
			fillRule="evenodd"
			clipRule="evenodd"
			d="M9.7 3.519c.862-2.03 3.739-2.03 4.601 0l1.558 3.666 3.848.322c2.177.183 3.09 2.874 1.471 4.343l-2.943 2.67.964 4.437c.486 2.241-2.05 3.9-3.908 2.556L12 19.133l-3.29 2.38c-1.86 1.344-4.395-.315-3.909-2.556l.964-4.436-2.943-2.671c-1.619-1.469-.706-4.16 1.471-4.343l3.848-.322L9.7 3.519Zm2.76.782a.5.5 0 0 0-.92 0L9.864 8.245a1.5 1.5 0 0 1-1.255.908L4.46 9.5a.5.5 0 0 0-.294.869l3.157 2.865a1.5 1.5 0 0 1 .457 1.429l-1.024 4.718a.5.5 0 0 0 .781.512l3.584-2.592a1.5 1.5 0 0 1 1.758 0l3.584 2.592a.5.5 0 0 0 .781-.512l-1.024-4.718a1.5 1.5 0 0 1 .457-1.429l3.157-2.865a.5.5 0 0 0-.294-.869l-4.149-.347a1.5 1.5 0 0 1-1.255-.908L12.46 4.3Z"
			fill="currentColor"
		/>
	</svg>
);

export const SolidStar: React.FC<IconProps> = ({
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
		<title>Star</title>
		<path
			fillRule="evenodd"
			clipRule="evenodd"
			d="M10.61 2.938c.504-1.252 2.276-1.252 2.781 0L15.33 7.74a.5.5 0 0 0 .422.311l4.867.397c1.32.108 1.862 1.747.868 2.622l-3.692 3.247a.5.5 0 0 0-.158.483l1.18 5.367c.295 1.341-1.216 2.34-2.334 1.544l-4.192-2.984a.5.5 0 0 0-.58 0L7.52 21.712c-1.118.796-2.63-.204-2.335-1.545l1.18-5.367a.5.5 0 0 0-.158-.483L2.514 11.07c-.994-.875-.451-2.514.868-2.622l4.867-.397a.5.5 0 0 0 .423-.311l1.937-4.802Z"
			fill="currentColor"
		/>
	</svg>
);
