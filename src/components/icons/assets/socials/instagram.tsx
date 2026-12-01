import type React from "react";
import type { IconProps } from "../../icons-props";
import { getIconClassName } from "../../icons-props";

export const OutlineInstagram: React.FC<IconProps> = ({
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
		<title>Instagram</title>
		<path
			fillRule="evenodd"
			clipRule="evenodd"
			d="M15.474 21.38c-.355-2.53-.947-4.826-1.78-6.997-2.038.988-4.317 2.715-7.452 5.794a10.054 10.054 0 0 1-1.516-1.314c3.293-3.247 5.807-5.188 8.19-6.324a32.278 32.278 0 0 0-.99-1.964c-2.805.884-6.003 1.35-9.926 1.417 0-.687.07-1.357.203-2.005 3.461-.074 6.262-.474 8.686-1.187-1.125-1.805-2.444-3.587-3.96-5.421a9.95 9.95 0 0 1 1.882-.86c1.53 1.88 2.87 3.727 4.016 5.616 2.156-.852 4.067-2.002 5.974-3.466.49.455.935.959 1.326 1.503-1.984 1.535-4.007 2.779-6.298 3.716.337.63.654 1.267.949 1.913 2.267-.718 4.498-.793 7.173-.8a10.118 10.118 0 0 1 0 2c-2.585.01-4.502.082-6.394.652a33.277 33.277 0 0 1 1.8 6.793 9.965 9.965 0 0 1-1.883.934Z"
			fill="currentColor"
		/>
		<path
			fillRule="evenodd"
			clipRule="evenodd"
			d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm0 2c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10Z"
			fill="currentColor"
		/>
	</svg>
);

export const SolidInstagram: React.FC<IconProps> = ({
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
		<title>Instagram</title>
		<path
			fillRule="evenodd"
			clipRule="evenodd"
			d="M17.357 20.446A9.998 9.998 0 0 0 21.95 13c-2.585.01-4.501.082-6.394.652a33.279 33.279 0 0 1 1.8 6.793Zm-3.662-6.063c-2.038.988-4.318 2.715-7.453 5.794A9.954 9.954 0 0 0 12 22c1.222 0 2.392-.22 3.474-.62-.355-2.53-.946-4.826-1.78-6.997Zm1.083-2.582c2.267-.718 4.498-.793 7.173-.8a9.945 9.945 0 0 0-1.824-4.829c-1.983 1.535-4.006 2.778-6.298 3.716.337.63.654 1.267.95 1.913Zm-2.85-1.226c.353.647.682 1.3.988 1.963-2.383 1.136-4.897 3.078-8.19 6.325A9.966 9.966 0 0 1 2 12v-.008c3.923-.067 7.122-.533 9.927-1.417Zm.9-2.44c2.155-.852 4.066-2.002 5.973-3.466A9.965 9.965 0 0 0 12 2a9.989 9.989 0 0 0-3.189.52c1.53 1.879 2.87 3.726 4.017 5.615ZM6.93 3.38c1.515 1.833 2.834 3.615 3.959 5.42-2.424.713-5.224 1.113-8.686 1.187A10.013 10.013 0 0 1 6.93 3.38Z"
			fill="currentColor"
		/>
	</svg>
);
