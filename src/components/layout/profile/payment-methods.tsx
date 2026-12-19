import { IconWallet1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconWallet1";
import { useTranslation } from "react-i18next";
import { getPaymentProviderIcon } from "@/components/icons/payment-provider-icon";
import { HorizontalScrollShadow } from "@/components/ui/drag-scroll";
import type { PaymentMethod } from "@/lib/payment-methods";
import { cn } from "@/lib/utils";

export function PaymentMethodList({
	methods,
	grid = false,
}: {
	methods: readonly PaymentMethod[];
	grid?: boolean;
}) {
	const occurrences = new Map<string, number>();
	const items = methods.map(({ label, host }) => {
		const key = `${host}/${label}`;
		const occurrence = occurrences.get(key) ?? 0;
		occurrences.set(key, occurrence + 1);
		const Icon = getPaymentProviderIcon(host) ?? IconWallet1;
		return (
			<li
				key={`${key}#${occurrence}`}
				className={cn(
					"icon-row-9 flex min-w-0 gap-3 text-sm leading-5",
					!grid &&
						"w-max min-w-32 max-w-[85%] shrink-0 lg:w-auto lg:min-w-0 lg:max-w-none",
				)}
			>
				<span className="row-icon flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-3">
					<Icon aria-hidden="true" className="size-4" />
				</span>
				<div className="row-copy min-w-0 [overflow-wrap:anywhere]">
					<p className="text-sm font-medium">{label}</p>
					<p className="text-xs text-muted-foreground">{host}</p>
				</div>
			</li>
		);
	});
	if (grid) {
		return <ul className="mt-3 grid gap-3 min-[22rem]:grid-cols-2">{items}</ul>;
	}
	return (
		<HorizontalScrollShadow
			hideScrollBar
			size={32}
			className="mt-3 min-w-0 max-w-full overscroll-x-contain data-[left-scroll=false]:data-[right-scroll=false]:mask-none! lg:overflow-visible lg:mask-none!"
		>
			<ul className="flex gap-4 lg:grid lg:gap-3">{items}</ul>
		</HorizontalScrollShadow>
	);
}

export function ProfilePaymentMethods({
	methods: data,
	grid,
}: {
	methods?: PaymentMethod[];
	grid?: boolean;
}) {
	const { t } = useTranslation();
	if (!data?.length) return null;
	const title = t("settings.payment_links.methods_title");
	return (
		<section aria-label={title} className="w-full border-t pt-3">
			<div className="flex flex-wrap items-baseline gap-2">
				<h3 className="text-sm font-semibold">{title}</h3>
			</div>
			<PaymentMethodList methods={data} grid={grid} />
		</section>
	);
}
