import type { Column, ColumnDataType } from "../core/types";

interface FilterSubjectProps<TData, TType extends ColumnDataType> {
	column: Column<TData, TType>;
}

export function FilterSubject<TData, TType extends ColumnDataType>({
	column,
}: FilterSubjectProps<TData, TType>) {
	return (
		<span className="inline-flex h-full min-w-0 cursor-default items-center gap-1.5 rounded-s-full bg-surface-2/50 px-4 text-sm text-muted-foreground @max-[22rem]:px-3 @max-[22rem]:text-xs">
			{column.icon && (
				<column.icon aria-hidden="true" className="size-4 shrink-0" />
			)}
			<span
				className={
					column.isBoolean
						? "line-clamp-2 leading-4 text-balance"
						: "whitespace-nowrap"
				}
			>
				{column.displayName}
			</span>
		</span>
	);
}
