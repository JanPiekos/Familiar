import { Checkbox as CheckboxPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "src/lib/utils";
import { IconCheckmark1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCheckmark1";

function Checkbox({
	className,
	...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
	return (
		<CheckboxPrimitive.Root
			data-slot="checkbox"
			className={cn(
				"peer border-input dark:bg-input/30 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground dark:data-[state=checked]:bg-primary data-[state=checked]:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-4 shrink-0 rounded-sm border transition-shadow outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
				className,
			)}
			{...props}
		>
			<CheckboxPrimitive.Indicator
				data-slot="checkbox-indicator"
				className="grid place-content-center transition-none"
			>
				<IconCheckmark1 className="size-3 text-current" />
			</CheckboxPrimitive.Indicator>
		</CheckboxPrimitive.Root>
	);
}

/** Selection mark for menu options that already handle pointer and keyboard input. */
function OptionCheck({ checked }: { checked: boolean }) {
	return checked ? (
		<IconCheckmark1 aria-hidden="true" className="ms-auto size-4 shrink-0" />
	) : null;
}

export { Checkbox, OptionCheck };
