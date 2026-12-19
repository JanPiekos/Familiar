import { Calligraph } from "calligraph";
import { useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { useAccessibility } from "@/lib/accessibility";
import { cn } from "@/lib/utils";

const iconSlot =
	"col-start-1 row-start-1 grid place-items-center transition-[scale,filter,opacity] duration-200 ease-in-out";
const hiddenIcon = "scale-50 opacity-0 blur-[3px]";

export function MorphingIcon({
	active,
	from,
	to,
}: {
	active: boolean;
	from: ReactNode;
	to: ReactNode;
}) {
	return (
		<span
			className="inline-grid shrink-0 place-items-center"
			aria-hidden="true"
		>
			<span className={cn(iconSlot, active && hiddenIcon)}>{from}</span>
			<span className={cn(iconSlot, !active && hiddenIcon)}>{to}</span>
		</span>
	);
}

type ButtonState = { label: string; icon: ReactNode };

export function MorphingButtonContent({
	active,
	from,
	to,
	fixedIcon = false,
}: {
	active: boolean;
	from: ButtonState;
	to: ButtonState;
	fixedIcon?: boolean;
}) {
	const prefersReducedMotion = useReducedMotion();
	const { reduceMotion } = useAccessibility();
	const animate = !prefersReducedMotion && !reduceMotion;

	return (
		<span
			className={cn(
				"inline-grid place-items-center gap-x-1.5",
				fixedIcon && "grid-cols-[auto_auto]",
			)}
		>
			{/* Overlap complete pairs to reserve the wider translation without stretching the icon gap. */}
			{[from, to].map(({ icon, label }, index) => {
				const selected = index === Number(active);
				return (
					<span
						key={index === 0 ? "from" : "to"}
						aria-hidden={!selected}
						className={cn(
							"row-start-1 grid place-items-center gap-x-1.5",
							fixedIcon
								? "col-span-full grid-cols-subgrid"
								: "col-start-1 grid-cols-[auto_auto]",
						)}
					>
						<span
							aria-hidden="true"
							className={cn(iconSlot, !selected && hiddenIcon)}
						>
							{icon}
						</span>
						<span className="relative">
							<span className={cn((animate || !selected) && "opacity-0")}>
								{label}
							</span>
							{animate && index === 0 && (
								<span
									aria-hidden="true"
									className="absolute inset-0 flex items-center justify-center"
								>
									<Calligraph
										autoSize={false}
										animation="snappy"
										drift={{ x: 0, y: 0 }}
									>
										{active ? to.label : from.label}
									</Calligraph>
								</span>
							)}
						</span>
					</span>
				);
			})}
		</span>
	);
}
