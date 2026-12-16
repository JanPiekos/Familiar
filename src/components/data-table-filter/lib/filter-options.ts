import type { Column, ColumnOptionExtended, FilterModel } from "../core/types";

export type FilterOptionState = ColumnOptionExtended & {
	initialSelected: boolean;
	isFolder?: boolean;
	selectedChildrenCount?: number;
};

export function getInitialOptions<TData, TType extends "option" | "multiOption">(
	column: Column<TData, TType>,
	filter?: FilterModel<TType>,
): FilterOptionState[] {
	const counts = column.getFacetedUniqueValues();
	const selectedValues = new Set<string>(filter?.values);

	const options = column.getOptions();
	// Keep child counts so the menu can calculate folder totals.
	const allSingles = options.every(
		(option) => !option.parentId && counts?.get(option.value) === 1,
	);

	return options.map((option) => {
		const selected = selectedValues.has(option.value);

		return {
			...option,
			selected,
			initialSelected: selected,
			count: !counts || allSingles ? undefined : (counts.get(option.value) ?? 0),
		};
	});
}
