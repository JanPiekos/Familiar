import { memo } from "react";
import { Button } from "src/components/ui/button";
import { cn } from "src/lib/utils";
import { IconFilter2 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFilter2";
import type { DataTableFilterActions } from "../core/types";
import { type Locale, t } from "../lib/i18n";

interface FilterActionsProps {
	hasFilters: boolean;
	actions?: DataTableFilterActions;
	locale?: Locale;
}

export const FilterActions = memo(__FilterActions);
function __FilterActions({
	hasFilters,
	actions,
	locale = "en",
}: FilterActionsProps) {
	return (
		<Button
			size="2xl"
			aria-label={t("clear", locale)}
			className={cn("lg:h-10", !hasFilters && "hidden")}
			variant="destructive"
			onClick={actions?.removeAllFilters}
		>
			<IconFilter2 />
			<span className="hidden md:block">{t("clear", locale)}</span>
		</Button>
	);
}
