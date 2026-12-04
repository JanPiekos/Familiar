import { IconWallet1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconWallet1";
import { useTranslation } from "react-i18next";

// Scope the public demo to @ki's account even if its handle changes.
const DEMO_PROFILE_ID = "675b7a6f-ee6f-4838-8f3e-9a0707851759";

export const EXAMPLE_PAYMENT_METHOD = {
	id: 0,
	label: "PayPal",
	host: "paypal.me",
};

export function PaymentMethodList({
	methods,
}: {
	methods: ReadonlyArray<{ id: number; label: string; host: string }>;
}) {
	return (
		<ul className="mt-3 grid gap-3">
			{methods.map(({ id, label, host }) => (
				<li key={id} className="flex min-w-0 items-center gap-3">
					<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-3">
						<IconWallet1 aria-hidden="true" className="size-4" />
					</span>
					<div className="min-w-0 [overflow-wrap:anywhere]">
						<p className="text-sm font-medium">{label}</p>
						<p className="text-xs text-muted-foreground">{host}</p>
					</div>
				</li>
			))}
		</ul>
	);
}

export function ProfilePaymentMethods({ profileId }: { profileId: string }) {
	const { t } = useTranslation();
	if (profileId !== DEMO_PROFILE_ID) return null;

	const title = t("settings.payment_links.methods_title");
	return (
		<section aria-label={title} className="w-full border-t pt-3">
			<div className="flex flex-wrap items-baseline gap-2">
				<h3 className="text-sm font-semibold">{title}</h3>
				<span className="text-xs text-muted-foreground">
					{t("settings.payment_links.demo")}
				</span>
			</div>
			<PaymentMethodList methods={[EXAMPLE_PAYMENT_METHOD]} />
		</section>
	);
}
