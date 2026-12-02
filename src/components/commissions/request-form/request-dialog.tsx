import { ScrollShadow } from "@heroui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { QuickMath } from "../editor/quick-math";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import { useCommission } from "@/hooks/commissions/use-commissions";
import { useFormTemplate } from "@/hooks/commissions/use-form-templates";
import { useUserById } from "@/hooks/user/use-user";
import { calculateCommissionPricing } from "@/lib/commission-utils";
import type { TCommission } from "@/types/commissions";
import type { TUserResponse } from "@/types/user";
import type { FormFieldDto } from "@/types/commissions/templates";
import { CommissionRequestFields } from "./fields";
import { CommissionRequestFooter } from "./footer";
import { CommissionRequestHeader } from "./header";
import { CommissionRequestIntroBox } from "./intro-box";
import { type FormValues, formSchema } from "./types";

interface CommissionRequestModalProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onBack: () => void;
	commissionId: string;
	initialLicenses?: string[];
	previewFields?: FormFieldDto[];
	isPreview?: boolean;
}

export function CommissionRequestModal({
	open,
	onOpenChange,
	onBack,
	commissionId,
	initialLicenses = ["personal"],
	previewFields,
	isPreview = false,
}: CommissionRequestModalProps) {
	const form = useForm<FormValues>({
		resolver: zodResolver(formSchema),
		defaultValues: {
			name: "",
			email: "",
			username: "",
			discord: "",
			twitter: "",
			instagram: "",
			telegram: "",
			licenses: initialLicenses,
			sharing: "yes",
			sharingOther: "",
			customOption: "",
			extraInfo: "",
			termsAccepted: false,
			marketing: false,
		},
	});

	const { control, handleSubmit } = form;

	const { data: commission } = useCommission(commissionId);
	const { user: artist } = useUserById(commission?.artistId || "");
	const { data: formTemplate } = useFormTemplate(
		commission?.formTemplateId || undefined,
	);

	const templateFieldsToUse = previewFields || formTemplate?.fields;

	const { basePrice, originalPrice } = calculateCommissionPricing(
		commission?.basePrice || 0,
		0, //TODO: add when discount is implemented
	);

	function onSubmit(data: FormValues) {
		console.log(data);
		// Handle submission
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				showCloseButton={false}
				className="h-[96vh] flex-col overflow-visible p-0"
			>
				<Form {...form}>
					<form
						onSubmit={handleSubmit(onSubmit)}
						className="flex h-full flex-col overflow-hidden sm:rounded-3xl"
					>
						<CommissionRequestHeader
							onBack={onBack}
							artistName={artist?.displayName || ""}
							isPreview={isPreview}
						/>

						<ScrollShadow className="flex-1 overflow-y-auto">
							<div className="space-y-8 p-6">
								{commission && (
									<CommissionRequestIntroBox
										artist={artist as TUserResponse}
										commission={commission as TCommission}
										basePrice={basePrice}
									/>
								)}

								<CommissionRequestFields
									control={control}
									artistName={artist?.displayName || ""}
									previewFields={templateFieldsToUse}
								/>
							</div>
						</ScrollShadow>

						<CommissionRequestFooter
							onBack={onBack}
							totalPrice={basePrice}
							isPreview={isPreview}
						/>
					</form>
					<QuickMath
						basePrice={basePrice}
						originalPrice={originalPrice}
						items={[]}
						total={basePrice}
					/>
				</Form>
			</DialogContent>
		</Dialog>
	);
}
