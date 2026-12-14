import { IconCheckmark1 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCheckmark1";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconLoadingCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLoadingCircle";
import { type ReactElement, type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export interface ConfirmDialogProps {
	open: boolean;
	trigger?: ReactElement;
	onOpenChange: (open: boolean) => void;
	title: ReactNode;
	description: ReactNode;
	onConfirm: () => void;
	confirmText?: string;
	confirmIcon?: ReactNode;
	cancelText?: string;
	restoreFocus?: () => void;
	isPending?: boolean;
	variant?:
		| "default"
		| "destructive"
		| "outline"
		| "secondary"
		| "ghost"
		| "link";
}

export function ConfirmDialog({
	open,
	trigger,
	onOpenChange,
	title,
	description,
	onConfirm,
	restoreFocus,
	confirmIcon = <IconCheckmark1 aria-hidden="true" />,
	confirmText,
	cancelText,
	isPending = false,
	variant = "destructive",
}: ConfirmDialogProps) {
	const { t } = useTranslation();
	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			{trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
			<AlertDialogContent
				onEscapeKeyDown={(event) => {
					if (isPending) event.preventDefault();
				}}
				className="gap-6 rounded-3xl p-5 pt-4 data-[size=default]:sm:max-w-md"
				onCloseAutoFocus={
					restoreFocus
						? (event) => {
								event.preventDefault();
								restoreFocus();
							}
						: undefined
				}
				onOpenAutoFocus={(event) => {
					if (isPending && event.target instanceof HTMLElement) {
						event.preventDefault();
						event.target.focus({ preventScroll: true });
					}
				}}
			>
				<AlertDialogHeader className="relative block w-full min-w-0 text-left">
					<AlertDialogTitle className="flex min-h-10 items-center pe-11 text-xl wrap-anywhere">
						{title}
					</AlertDialogTitle>
					<AlertDialogCancel
						size="icon-xl"
						variant="ghost"
						className="absolute -end-1 top-0 text-muted-foreground hover:text-foreground"
						aria-label={t("ui.close", "Close")}
						disabled={isPending}
					>
						<IconCrossMedium aria-hidden="true" />
					</AlertDialogCancel>
					<AlertDialogDescription className="mt-2 text-base wrap-anywhere">
						{description}
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel size="xl" variant="outline" disabled={isPending}>
						<IconCrossMedium aria-hidden="true" />
						{cancelText ?? t("ui.cancel", "Cancel")}
					</AlertDialogCancel>
					<Button
						type="button"
						size="xl"
						variant={variant}
						onClick={onConfirm}
						disabled={isPending}
					>
						{isPending ? (
							<IconLoadingCircle aria-hidden="true" className="animate-spin" />
						) : (
							confirmIcon
						)}
						{confirmText ?? t("ui.confirm", "Confirm")}
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}

/** For immediate actions. Async mutations control ConfirmDialog until they succeed. */
export function ConfirmAction({
	children,
	onConfirm,
	...props
}: Omit<
	ConfirmDialogProps,
	"open" | "trigger" | "onOpenChange" | "isPending"
> & {
	children: ReactElement;
}) {
	const [open, setOpen] = useState(false);
	return (
		<ConfirmDialog
			{...props}
			trigger={children}
			open={open}
			onOpenChange={setOpen}
			onConfirm={() => {
				setOpen(false);
				onConfirm();
			}}
		/>
	);
}
