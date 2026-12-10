import { Label as LabelPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "src/lib/utils";

function Label({
	className,
	...props
}: React.ComponentProps<typeof LabelPrimitive.Root>) {
	return (
		<LabelPrimitive.Root
			data-slot="label"
			className={cn(
				"icon-row-4 flex items-center gap-2 text-sm leading-none font-medium has-[>svg]:leading-5 select-none group-data-[disabled=true]:cursor-not-allowed group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
				className,
			)}
			{...props}
		/>
	);
}

export { Label };
