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

export function getStringFilterValues(value: unknown): string[] {
	if (typeof value === "string") {
		return value ? [value] : [];
	}

	if (!Array.isArray(value)) {
		return [];
	}

	return value.filter((item): item is string => typeof item === "string");
}

function normalizeMultiOptionOperator(operator: string | undefined): string {
	return String(operator ?? "")
		.trim()
		.replace(/([a-z\d])([A-Z])/g, "$1 $2")
		.replace(/[_-]+/g, " ")
		.replace(/\s+/g, " ")
		.toLowerCase();
}

/**
 * Applies the operators emitted by the Bazza multi-option filter. It accepts
 * both its internal camelCase keys and the translated labels rendered by the
 * filter bar so changing locale or adapter shape does not invert the result.
 */
export function matchesMultiOptionFilter(
	itemValues: readonly string[],
	selectedValues: readonly string[],
	operator: string | undefined,
): boolean {
	if (selectedValues.length === 0) return true;

	const values = new Set(itemValues);
	const includesAny = selectedValues.some((value) => values.has(value));
	const includesAll = selectedValues.every((value) => values.has(value));

	switch (normalizeMultiOptionOperator(operator)) {
		case "exclude":
		case "excludes":
		case "exclude all of":
		case "excludes all of":
		case "exclude if any of":
		case "excludes if any of":
		case "does not contain":
		case "is not":
		case "is none of":
			return !includesAny;

		case "exclude if all":
		case "excludes if all":
			return !includesAll;

		case "include all of":
		case "includes all of":
		case "contains":
		case "is all of":
			return includesAll;

		case "include":
		case "includes":
		case "include any of":
		case "includes any of":
		case "is":
		case "is any of":
		default:
			return includesAny;
	}
}
