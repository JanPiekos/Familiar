import { buttonVariants } from "@/components/ui/button-variants";
import { IconCircleCheck } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCircleCheck";
import { IconCircleInfo } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCircleInfo";
import { IconCircleX } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCircleX";
import { IconExclamationTriangle } from "@central-icons-react/round-filled-radius-3-stroke-2/IconExclamationTriangle";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconLoadingCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLoadingCircle";
import { useTranslation } from "react-i18next";
import { Toaster as Sonner, type ToasterProps } from "sonner";

import { cn } from "@/lib/utils";
import { useTheme } from "@/providers/theme";

const icons = {
	success: <IconCircleCheck aria-hidden className="size-4.5" />,
	info: <IconCircleInfo aria-hidden className="size-4.5" />,
	warning: <IconExclamationTriangle aria-hidden className="size-4.5" />,
	error: <IconCircleX aria-hidden className="size-4.5" />,
	loading: (
		<IconLoadingCircle
			aria-hidden
			className="size-4.5 motion-safe:animate-spin"
		/>
	),
	close: <IconCrossMedium aria-hidden className="size-3.5" />,
};

const toastClasses = {
	toast:
		"familiar-toast icon-row-8 pointer-events-auto grid min-h-11 grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center rounded-[1.375rem] bg-elevated px-4 py-1.5 text-sm leading-5 text-elevated-foreground shadow-surface-4 has-data-[icon]:ps-1.5 has-data-[close-button]:pe-1.5",
	icon: "row-icon relative col-start-1 row-start-1 me-2.5 grid size-8 place-items-center rounded-full",
	content:
		"row-copy col-start-2 col-end-4 row-start-1 flex min-w-0 flex-col gap-0.5",
	title: "text-sm leading-5 font-semibold",
	description: "text-[0.8125rem] leading-[1.125rem]",
	closeButton: cn(
		buttonVariants({ variant: "ghost", size: "icon" }),
		"row-icon col-start-4 row-start-1 ms-2 text-muted-foreground",
	),
	cancelButton: cn(
		buttonVariants({ variant: "secondary", size: "sm" }),
		"col-start-2 row-start-2 me-1.5 mt-1 justify-self-start",
	),
	actionButton: cn(
		buttonVariants({ size: "sm" }),
		"col-start-3 row-start-2 mt-1 justify-self-start",
	),
	info: "[--toast-tone:var(--info)]",
	success: "[--toast-tone:var(--success)]",
	warning: "[--toast-tone:var(--warning)]",
	error: "[--toast-tone:var(--destructive)]",
};

const bottomOffset =
	"max(1rem + env(safe-area-inset-bottom, 0px), var(--mobile-dock-space, 0px))";

function Toaster({
	className,
	toastOptions,
	icons: iconOverrides,
	...props
}: ToasterProps) {
	const { userTheme } = useTheme();
	const { t } = useTranslation();

	return (
		<Sonner
			theme={userTheme === "oled" ? "dark" : userTheme}
			position="bottom-center"
			offset={{ bottom: bottomOffset }}
			mobileOffset={{ bottom: bottomOffset }}
			gap={8}
			expand
			closeButton
			containerAriaLabel={t(
				"settings.navigation.notifications.title",
				"Notifications",
			)}
			className={cn("toaster", className)}
			icons={{ ...icons, ...iconOverrides }}
			toastOptions={{
				unstyled: true,
				closeButtonAriaLabel: t("ui.close", "Close"),
				...toastOptions,
				classNames: { ...toastClasses, ...toastOptions?.classNames },
			}}
			{...props}
		/>
	);
}

export { Toaster };
