import { IconWallet1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconWallet1";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { publicPaymentMethods } from "@/api/profile-payment-methods";
import { paymentProviderLogo } from "@/lib/payment-provider-logo";
import { cn } from "@/lib/utils";
import {
	PAYMENT_DEMO_PROFILE_ID,
	type PaymentMethod,
} from "@/lib/payment-methods";

export function PaymentMethodList({
	methods,
}: {
	methods: readonly PaymentMethod[];
}) {
	return (
		<ul className="mt-3 grid gap-3">
			{methods.map(({ label, host }, index) => {
				const logo = paymentProviderLogo(host);
				return (
					<li key={index} className="flex min-w-0 items-center gap-3">
						<span
							className={cn(
								"flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-3",
								logo && "dark:bg-zinc-200",
							)}
						>
							{logo ? (
								<img
									src={logo}
									alt=""
									width={20}
									height={20}
									className="size-5 object-contain"
								/>
							) : (
								<IconWallet1 aria-hidden="true" className="size-4" />
							)}
						</span>
						<div className="min-w-0 [overflow-wrap:anywhere]">
							<p className="text-sm font-medium">{label}</p>
							<p className="text-xs text-muted-foreground">{host}</p>
						</div>
					</li>
				);
			})}
		</ul>
	);
}

export function ProfilePaymentMethods({ profileId }: { profileId: string }) {
	return profileId === PAYMENT_DEMO_PROFILE_ID ? (
		<PublicPaymentMethods />
	) : null;
}

function PublicPaymentMethods() {
	const { t } = useTranslation();
	const { data } = useQuery(publicPaymentMethods);
	if (!data?.length) return null;

	const title = t("settings.payment_links.methods_title");
	return (
		<section aria-label={title} className="w-full border-t pt-3">
			<div className="flex flex-wrap items-baseline gap-2">
				<h3 className="text-sm font-semibold">{title}</h3>
				<span className="text-xs text-muted-foreground">
					{t("settings.payment_links.demo")}
				</span>
			</div>
			<PaymentMethodList methods={data} />
		</section>
	);
}
