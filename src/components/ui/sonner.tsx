import { IconCircleCheck } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCircleCheck";
import { IconCircleInfo } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCircleInfo";
import { IconCircleX } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCircleX";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconExclamationTriangle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconExclamationTriangle";
import { IconLoadingCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLoadingCircle";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
	const { theme = "system" } = useTheme();

	return (
		<Sonner
			theme={theme as ToasterProps["theme"]}
			className="toaster group"
			icons={{
				close: <IconCrossMedium className="size-4" />,
				success: <IconCircleCheck className="size-4" />,
				info: <IconCircleInfo className="size-4" />,
				warning: <IconExclamationTriangle className="size-4" />,
				error: <IconCircleX className="size-4" />,
				loading: <IconLoadingCircle className="size-4 animate-spin" />,
			}}
			style={
				{
					"--normal-bg": "var(--popover)",
					"--normal-text": "var(--popover-foreground)",
					"--normal-border": "var(--border)",
					"--border-radius": "var(--radius)",
				} as React.CSSProperties
			}
			{...props}
		/>
	);
};

export { Toaster };
