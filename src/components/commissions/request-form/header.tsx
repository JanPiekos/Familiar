import { IconArrowLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowLeft";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { Button } from "@/components/ui/button";
import {
	DialogClose,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { useTranslation } from "react-i18next";

interface CommissionRequestHeaderProps {
	onBack: () => void;
	artistName: string;
	isPreview?: boolean;
}

export function CommissionRequestHeader({
	onBack,
	artistName,
	isPreview = false,
}: CommissionRequestHeaderProps) {
	const { t } = useTranslation();
	return (
		<div className="z-20 flex shrink-0 items-center justify-between border-b bg-background p-4">
			<div className="flex items-center gap-2">
				<Button aria-label={t("ui.back")} variant="ghost" size="icon" onClick={onBack} type="button">
					<IconArrowLeft />
				</Button>
				<DialogTitle className="flex items-center gap-2">
					{t("ui.commission_request_b8445a", "Commission Request")}
					{isPreview && (
						<span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary uppercase tracking-wider">
							{t("ui.preview", "Preview")}
						</span>
					)}
				</DialogTitle>
				<DialogDescription className="sr-only">
					{t(
						"ui.fill_out_the_form_to_request_a_commission_from",
						"Fill out the form to request a commission from",
					)}{" "}
					{artistName}
				</DialogDescription>
			</div>
			<DialogClose asChild>
				<Button aria-label={t("ui.close")} variant={"ghost"} size={"icon"} type="button">
					<IconCrossMedium />
				</Button>
			</DialogClose>
		</div>
	);
}
