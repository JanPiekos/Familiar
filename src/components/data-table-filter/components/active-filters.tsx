import { useEffect, useId, useRef, useState } from "react";
import { Button } from "src/components/ui/button";
import { Separator } from "src/components/ui/separator";
import { IconCrossLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossLarge";
import type {
	Column,
	ColumnDataType,
	DataTableFilterActions,
	FilterModel,
	FilterStrategy,
	FiltersState,
} from "../core/types";
import { getColumn } from "../lib/helpers";
import { type Locale, t } from "../lib/i18n";
import { FilterOperator } from "./filter-operator";
import { FilterSubject } from "./filter-subject";
import { FilterValue } from "./filter-value";

interface ActiveFiltersProps<TData> {
	columns: Column<TData>[];
	filters: FiltersState;
	actions: DataTableFilterActions;
	strategy: FilterStrategy;
	locale?: Locale;
}

export function ActiveFilters<TData>({
	columns,
	filters,
	actions,
	strategy,
	locale = "en",
}: ActiveFiltersProps<TData>) {
	return (
		<>
			{filters.map((filter) => {
				const id = filter.columnId;

				const column = getColumn(columns, id);

				// Skip if no filter value
				if (!filter.values) return null;

				return (
					<ActiveFilter
						key={`active-filter-${filter.columnId}`}
						filter={filter}
						column={column}
						actions={actions}
						strategy={strategy}
						locale={locale}
					/>
				);
			})}
		</>
	);
}

interface ActiveFilterProps<TData, TType extends ColumnDataType> {
	filter: FilterModel<TType>;
	column: Column<TData, TType>;
	actions: DataTableFilterActions;
	strategy: FilterStrategy;
	locale?: Locale;
}

// Generic render function for a filter with type-safe value
export function ActiveFilter<TData, TType extends ColumnDataType>({
	filter,
	column,
	actions,
	strategy,
	locale = "en",
}: ActiveFilterProps<TData, TType>) {
	const groupId = useId();
	return (
		<div
			data-slot="button-group"
			data-boolean={column.isBoolean || undefined}
			className="flex h-11 items-center rounded-full border border-border bg-background text-sm data-boolean:max-w-[100cqw] lg:h-10"
		>
			<FilterSubject column={column} />
			<Separator orientation="vertical" />
			{column.isBoolean ? (
				<div
					role="radiogroup"
					aria-label={column.displayName}
					className="grid h-full shrink-0 auto-cols-fr grid-flow-col"
				>
					{column.getOptions().map(({ value, label }) => (
						<label
							key={value}
							className="relative grid min-w-12 place-items-center px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors select-none hover:bg-muted hover:text-foreground has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-current @max-[22rem]:min-w-11 @max-[22rem]:px-2 @max-[22rem]:text-xs"
						>
							<input
								type="radio"
								name={groupId}
								value={value}
								checked={filter.values[0] === value}
								onChange={() =>
									actions.setFilterValue(column as Column<TData, "option">, [
										value,
									])
								}
								className="absolute inset-0 size-full cursor-pointer opacity-0"
							/>
							{label}
						</label>
					))}
				</div>
			) : (
				<>
					<FilterOperator
						filter={filter}
						column={column}
						actions={actions}
						locale={locale}
					/>
					<Separator orientation="vertical" />
					<FilterValue
						filter={filter}
						column={column}
						actions={actions}
						strategy={strategy}
						locale={locale}
					/>
				</>
			)}
			<Separator orientation="vertical" />
			<Button
				variant="ghost"
				className="h-full w-11 rounded-l-none! hover:text-foreground lg:w-10"
				size="icon-2xl"
				aria-label={`${column.displayName}: ${t("clear", locale)}`}
				onClick={() => actions.removeFilter(filter.columnId)}
			>
				<IconCrossLarge className="size-4 -translate-x-0.5" />
			</Button>
		</div>
	);
}

export function ActiveFiltersMobileContainer({
	children,
}: {
	children: React.ReactNode;
}) {
	const scrollContainerRef = useRef<HTMLDivElement>(null);
	const [showLeftBlur, setShowLeftBlur] = useState(false);
	const [showRightBlur, setShowRightBlur] = useState(true);

	// Check if there's content to scroll and update blur states
	const checkScroll = () => {
		if (scrollContainerRef.current) {
			const { scrollLeft, scrollWidth, clientWidth } =
				scrollContainerRef.current;

			// Show left blur if scrolled to the right
			setShowLeftBlur(scrollLeft > 0);

			// Show right blur if there's more content to scroll to the right
			// Add a small buffer (1px) to account for rounding errors
			setShowRightBlur(scrollLeft + clientWidth < scrollWidth - 1);
		}
	};

	// Log blur states for debugging
	// useEffect(() => {
	//   console.log('left:', showLeftBlur, '  right:', showRightBlur)
	// }, [showLeftBlur, showRightBlur])

	// Set up ResizeObserver to monitor container size
	// biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
	useEffect(() => {
		if (scrollContainerRef.current) {
			const resizeObserver = new ResizeObserver(() => {
				checkScroll();
			});
			resizeObserver.observe(scrollContainerRef.current);
			return () => {
				resizeObserver.disconnect();
			};
		}
	}, []);

	// Update blur states when children change
	// biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
	useEffect(() => {
		checkScroll();
	}, [children]);

	return (
		<div className="relative w-full overflow-x-hidden">
			{/* Left blur effect */}
			{showLeftBlur && (
				<div className="absolute left-0 top-0 bottom-0 w-16 z-10 pointer-events-none bg-gradient-to-r from-background to-transparent animate-in fade-in-0" />
			)}

			{/* Scrollable container */}
			<div
				ref={scrollContainerRef}
				className="flex gap-2 overflow-x-scroll no-scrollbar"
				onScroll={checkScroll}
			>
				{children}
			</div>

			{/* Right blur effect */}
			{showRightBlur && (
				<div className="absolute right-0 top-0 bottom-0 w-16 z-10 pointer-events-none bg-gradient-to-l from-background to-transparent animate-in fade-in-0 " />
			)}
		</div>
	);
}
