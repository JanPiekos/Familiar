import { IconCheckmark1 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCheckmark1";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconLoadingCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLoadingCircle";
import {
	type ComponentProps,
	type ReactElement,
	type ReactNode,
	useState,
} from "react";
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
	children?: ReactNode;
	cancelIcon?: ReactNode;
	confirmDisabled?: boolean;
	onOpenAutoFocus?: ComponentProps<
		typeof AlertDialogContent
	>["onOpenAutoFocus"];
	onCloseAutoFocus?: ComponentProps<
		typeof AlertDialogContent
	>["onCloseAutoFocus"];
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

export function ConfirmTarget({
	icon,
	image,
	name,
}: {
	icon: ReactNode;
	image?: string;
	name: string;
}) {
	return (
		<div
			data-slot="confirm-target"
			className="flex items-center gap-3 rounded-2xl bg-surface-2 p-2 pe-4"
		>
			<div
				aria-hidden="true"
				className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-background text-muted-foreground"
			>
				{icon}
				{image && (
					<img
						key={image}
						alt=""
						src={image}
						className="absolute inset-0 size-full bg-background object-cover"
						onError={(event) => {
							event.currentTarget.hidden = true;
						}}
					/>
				)}
			</div>
			<span
				className="line-clamp-2 text-sm font-medium wrap-anywhere"
				dir="auto"
			>
				{name}
			</span>
		</div>
	);
}

export function ConfirmDialog({
	children,
	cancelIcon = <IconCrossMedium aria-hidden="true" />,
	confirmDisabled,
	onOpenAutoFocus,
	onCloseAutoFocus,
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
	const disabled = isPending || !open;
	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			{trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
			<AlertDialogContent
				onEscapeKeyDown={(event) => {
					if (isPending) event.preventDefault();
				}}
				className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden rounded-3xl p-0 outline-none data-[size=default]:sm:max-w-md"
				onCloseAutoFocus={
					restoreFocus
						? (event) => {
								event.preventDefault();
								restoreFocus();
							}
						: onCloseAutoFocus
				}
				onOpenAutoFocus={(event) => {
					onOpenAutoFocus?.(event);
					if (isPending && event.target instanceof HTMLElement) {
						event.preventDefault();
						event.target.focus({ preventScroll: true });
					}
				}}
			>
				<div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-4 pb-1">
					<AlertDialogHeader className="relative block w-full min-w-0 justify-items-start text-left">
						<AlertDialogTitle className="flex min-h-10 w-full items-center pe-11 text-xl leading-snug wrap-anywhere">
							{title}
						</AlertDialogTitle>
						<AlertDialogCancel
							size="icon-xl"
							variant="ghost"
							className="absolute -end-1 top-0 text-muted-foreground hover:text-foreground"
							aria-label={t("ui.close", "Close")}
							disabled={disabled}
						>
							<IconCrossMedium aria-hidden="true" />
						</AlertDialogCancel>
						<AlertDialogDescription className="mt-1 text-sm leading-relaxed wrap-anywhere text-muted-foreground">
							{description}
						</AlertDialogDescription>
					</AlertDialogHeader>
					{children && (
						<div className="mt-4 grid min-w-0 gap-3">{children}</div>
					)}
				</div>
				<AlertDialogFooter className="shrink-0 flex-row flex-wrap justify-end p-5 [&_button]:max-w-full [&_button]:whitespace-normal max-sm:[&_button]:grow">
					<AlertDialogCancel size="xl" variant="outline" disabled={disabled}>
						{cancelIcon}
						{cancelText ?? t("ui.cancel", "Cancel")}
					</AlertDialogCancel>
					<Button
						type="button"
						size="xl"
						variant={variant}
						onClick={onConfirm}
						disabled={disabled || confirmDisabled}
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
	"open" | "trigger" | "onOpenChange" | "isPending" | "children"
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
