import { Surface } from "@heroui/react";
import { useTranslation } from "react-i18next";
import type { TCommission } from "@/types/commissions";
import type { TUserProfile, TUserResponse } from "@/types/user";
import UserAvatar from "@/components/layout/profile/avatar";

interface CommissionRequestIntroBoxProps {
	artist: TUserResponse;
	commission: TCommission;
	basePrice: number;
}

export function CommissionRequestIntroBox({
	artist,
	commission,
	basePrice,
}: CommissionRequestIntroBoxProps) {
	const { t } = useTranslation();

	return (
		<div className="flex flex-col gap-4">
			<div className="flex gap-4">
				<UserAvatar user={artist as TUserProfile} />
				<Surface
					variant={"secondary"}
					className="flex flex-col gap-2 rounded-xl border border-secondary p-3 text-sm leading-relaxed"
				>
					<div className="flex flex-col pb-2">
						<h4 className="font-semibold text-lg">{commission.title}</h4>
						<div className="flex gap-2 text-sm">
							{/* TODO: add translate */}
							<span className="text-muted-foreground">
								{t("commission_request_from", "From")}
							</span>
							<span className="font-semibold">
								{commission.currencyCode} {basePrice.toFixed(2)}
							</span>
						</div>
					</div>
				</Surface>
			</div>
		</div>
	);
}
