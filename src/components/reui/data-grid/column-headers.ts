import type { Column } from "@tanstack/react-table";
import { cn } from "@/lib/utils";

/** Label for headers / column visibility: `meta.headerTitle`, string `columnDef.header`, or `column.id`. */
export function getColumnHeaderLabel<TData, TValue>(
	column: Column<TData, TValue>,
): string {
	const meta = column.columnDef.meta as { headerTitle?: string } | undefined;
	if (typeof meta?.headerTitle === "string") return meta.headerTitle;
	const defHeader = column.columnDef.header;
	if (typeof defHeader === "string") return defHeader;
	return String(column.id);
}

export function getColumnHeaderLabelClassName(className?: string) {
	return cn(
		"text-secondary-foreground/80 inline-flex h-full items-center gap-1.5 font-normal [&_svg]:opacity-60 text-[0.8125rem] leading-[calc(1.125/0.8125)] [&_svg]:size-3.5",
		className,
	);
}

export function getColumnHeaderButtonClassName() {
	return cn(
		"text-secondary-foreground/80 hover:bg-secondary data-[state=open]:bg-secondary hover:text-foreground data-[state=open]:text-foreground -ms-2 px-2 font-normal h-6 rounded-lg",
	);
}
