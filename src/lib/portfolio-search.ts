import { multiOptionFilterOperators } from "@/components/data-table-filter/core/operators";
import type { MultiOptionFilterOperator } from "@/components/data-table-filter/core/types";

export interface PortfolioSearch {
	q?: string;
	tags?: string[];
	folders?: string[];
	tagMode?: MultiOptionFilterOperator;
	folderMode?: MultiOptionFilterOperator;
}

function readList(value: unknown) {
	const values = Array.isArray(value) ? value : [value];
	return [
		...new Set(
			values.filter(
				(item): item is string =>
					typeof item === "string" && item.trim() !== "",
			),
		),
	];
}

function isOperator(value: unknown): value is MultiOptionFilterOperator {
	return (
		typeof value === "string" &&
		Object.hasOwn(multiOptionFilterOperators, value)
	);
}

export function readPortfolioSearch(
	search: Record<string, unknown> = {},
): PortfolioSearch {
	const result: PortfolioSearch = {};
	if (typeof search.q === "string" && search.q) result.q = search.q;
	const tags = readList(search.tags);
	const folders = readList(search.folders);
	if (tags.length) {
		result.tags = tags;
		if (isOperator(search.tagMode)) result.tagMode = search.tagMode;
	}
	if (folders.length) {
		result.folders = folders;
		if (isOperator(search.folderMode)) result.folderMode = search.folderMode;
	}
	return result;
}
