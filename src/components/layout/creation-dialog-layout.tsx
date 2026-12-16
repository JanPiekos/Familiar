import { type ReactNode, useRef } from "react";
import { useTranslation } from "react-i18next";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function CreationDialogLayout({
	open,
	onOpenChange,
	onCloseAutoFocus,
	title,
	description,
	isBusy,
	children,
	footer,
	className,
	bodyClassName,
	compact = false,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onCloseAutoFocus?: (event: Event) => void;
	title: string;
	description: ReactNode;
	isBusy: boolean;
	children: ReactNode;
	footer: ReactNode;
	className?: string;
	bodyClassName?: string;
	compact?: boolean;
}) {
	const { t } = useTranslation();
	const content = useRef<HTMLDivElement>(null);
	const changeOpen = (next: boolean) => {
		if (!isBusy) onOpenChange(next);
	};
	return (
		<Dialog open={open} onOpenChange={changeOpen}>
			<DialogContent
				ref={content}
				onCloseAutoFocus={onCloseAutoFocus}
				tabIndex={-1}
				showCloseButton={false}
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					content.current?.focus({ preventScroll: true });
				}}
				onEscapeKeyDown={(event) => {
					if (isBusy) event.preventDefault();
				}}
				onPointerDownOutside={(event) => {
					if (isBusy) event.preventDefault();
				}}
				className={cn(
					"flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl flex-col gap-0 overflow-hidden rounded-[1.75rem] bg-background p-0 sm:max-w-3xl",
					compact && "max-w-md rounded-3xl sm:max-w-md",
					className,
				)}
			>
				<header
					className={
						compact
							? "relative shrink-0 px-5 pt-4"
							: "flex shrink-0 items-center gap-4 border-b px-5 py-4 sm:px-6"
					}
				>
					<div className="min-w-0 flex-1 space-y-1">
						<DialogTitle
							className={cn(
								"text-xl leading-tight tracking-tight",
								compact && "flex min-h-10 items-center pe-11",
							)}
						>
							{title}
						</DialogTitle>
						<DialogDescription
							className={cn(
								"text-pretty leading-relaxed",
								compact && "text-foreground/75",
							)}
						>
							{description}
						</DialogDescription>
					</div>
					<Button
						type="button"
						variant="ghost"
						size="icon-xl"
						className={
							compact
								? "absolute end-4 top-4 text-muted-foreground"
								: "shrink-0"
						}
						disabled={isBusy}
						aria-label={t("ui.close", "Close")}
						onClick={() => changeOpen(false)}
					>
						<IconCrossMedium aria-hidden="true" />
					</Button>
				</header>
				<div
					className={cn(
						"min-h-0 overflow-y-auto overscroll-contain",
						bodyClassName,
					)}
				>
					{children}
				</div>
				<footer
					data-slot="dialog-footer"
					className={cn("shrink-0 bg-background", !compact && "border-t")}
				>
					{footer}
				</footer>
			</DialogContent>
		</Dialog>
	);
}
