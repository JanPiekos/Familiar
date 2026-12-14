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
					className,
				)}
			>
				<header className="flex shrink-0 items-center gap-4 border-b px-5 py-4 sm:px-6">
					<div className="min-w-0 flex-1 space-y-1">
						<DialogTitle className="text-xl leading-tight tracking-tight">{title}</DialogTitle>
						<DialogDescription className="text-pretty leading-relaxed">
							{description}
						</DialogDescription>
					</div>
					<Button
						type="button"
						variant="ghost"
						size="icon-xl"
						className="shrink-0"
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
				<footer data-slot="dialog-footer" className="shrink-0 border-t bg-background">{footer}</footer>
			</DialogContent>
		</Dialog>
	);
}
