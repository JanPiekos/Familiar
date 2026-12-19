import { Numbers } from "@sfinterface/numbers";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { useAccessibility } from "@/lib/accessibility";

export const AnimatedCount = memo(function AnimatedCount({
	value,
	format,
	animate = true,
	showZero = false,
}: {
	value: number;
	format?: Intl.NumberFormatOptions;
	animate?: boolean;
	showZero?: boolean;
}) {
	const { i18n } = useTranslation();
	const { reduceMotion } = useAccessibility();
	const hidden = value === 0 && !showZero;
	if (!animate || reduceMotion)
		return hidden ? null : value.toLocaleString(i18n.language, format);

	// Keep the digit strip mounted so the first increment can roll from zero.
	return (
		<Numbers
			aria-hidden={hidden || undefined}
			className="motion-safe:transition-opacity motion-safe:duration-150 aria-hidden:opacity-0 motion-safe:aria-hidden:duration-75"
			value={value}
			locale={i18n.language}
			format={format}
			duration={320}
		/>
	);
});
