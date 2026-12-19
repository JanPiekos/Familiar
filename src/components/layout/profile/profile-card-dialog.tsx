import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";

export function ProfileCardDialog({
	title,
	name,
	children,
}: {
	title: string;
	name: string;
	children: ReactNode;
}) {
	const { t } = useTranslation();
	return (
		<DialogContent
			showCloseButton={false}
			className="block w-[calc(100%-2rem)] max-w-lg! overflow-hidden rounded-3xl bg-card p-0 text-foreground [color-scheme:light] dark:[color-scheme:dark]"
		>
			<DialogTitle className="sr-only">{title}</DialogTitle>
			<DialogDescription className="sr-only">
				{t("components.profile.details.description", { name })}
			</DialogDescription>
			<div className="relative max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain">
				<DialogClose asChild>
					<Button
						type="button"
						variant="on-media"
						size="icon-lg"
						className="absolute end-3.5 top-3.5 z-10 pointer-coarse:size-10"
						aria-label={t("ui.close")}
					>
						<IconCrossMedium aria-hidden="true" />
					</Button>
				</DialogClose>

				{children}
			</div>
		</DialogContent>
	);
}
