import { createFileRoute } from "@tanstack/react-router";
import { IconBasket1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBasket1";
import { useTranslation } from "react-i18next";
import { EmptyPage } from "@/components/layout/empty-page";

export const Route = createFileRoute("/{-$locale}/_main/basket")({
	component: BasketPage,
});

function BasketPage() {
	const { t } = useTranslation();
	return (
		<EmptyPage
			icon={IconBasket1}
			title={t("ui.my_basket")}
			description={t("states.empty.under_construction")}
		/>
	);
}
