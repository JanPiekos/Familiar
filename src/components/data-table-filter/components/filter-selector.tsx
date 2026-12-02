import { IconArrowRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowRight";
import { IconChevronLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronLeft";
import { IconChevronRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronRight";
import { IconFilter1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFilter1";
import React, {
	isValidElement,
	memo,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { Button } from "src/components/ui/button";
import { Checkbox } from "src/components/ui/checkbox";
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "src/components/ui/command";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "src/components/ui/popover";
import { cn } from "src/lib/utils";
import type {
	Column,
	ColumnDataType,
	DataTableFilterActions,
	FilterStrategy,
	FiltersState,
} from "../core/types";
import { isAnyOf } from "../lib/array";
import { getColumn } from "../lib/helpers";
import { type Locale, t } from "../lib/i18n";
import { FilterValueController, FloatingBackButton } from "./filter-value";

interface FilterSelectorProps<TData> {
	filters: FiltersState;
	columns: Column<TData>[];
	actions: DataTableFilterActions;
	strategy: FilterStrategy;
	locale?: Locale;
	backButtonMode?: "inside" | "floating";
	compact?: boolean;
}

export const FilterSelector = memo(
	FilterSelectorInner,
) as typeof FilterSelectorInner;

function FilterSelectorInner<TData>({
	filters,
	columns,
	actions,
	strategy,
	locale = "en",
	backButtonMode = "inside",
	compact = false,
}: FilterSelectorProps<TData>) {
	const [open, setOpen] = useState(false);
	const [value, setValue] = useState("");
	const [property, setProperty] = useState<string | undefined>(undefined);
	const inputRef = useRef<HTMLInputElement>(null);

	const column = property ? getColumn(columns, property) : undefined;
	const filter = property
		? filters.find((f) => f.columnId === property)
		: undefined;

	const isDateProperty = column?.type === "date";

	useEffect(() => {
		if (property && inputRef) {
			inputRef.current?.focus();
			setValue("");
		}
	}, [property]);

	useEffect(() => {
		if (open) return;

		const propertyTimeoutId = window.setTimeout(() => {
			setProperty(undefined);
		}, 100);

		const valueTimeoutId = window.setTimeout(() => {
			setValue("");
		}, 150);

		return () => {
			window.clearTimeout(propertyTimeoutId);
			window.clearTimeout(valueTimeoutId);
		};
	}, [open]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: need filters to be updated
	const content = useMemo(
		() =>
			property && column ? (
				<FilterValueController
					filter={filter!}
					column={column as Column<TData, ColumnDataType>}
					actions={actions}
					strategy={strategy}
					locale={locale}
					backButtonMode={backButtonMode}
					onBack={() => setProperty(undefined)}
				/>
			) : (
				<>
					{backButtonMode === "floating" && property && (
						<FloatingBackButton onClick={() => setProperty(undefined)} locale={locale} />
					)}
					<Command
						loop
						filter={(value, search, keywords) => {
							const extendValue = `${value} ${keywords?.join(" ")}`;
							return extendValue.toLowerCase().includes(search.toLowerCase())
								? 1
								: 0;
						}}
					>
						<CommandInput
							value={value}
							onValueChange={setValue}
							ref={inputRef}
							placeholder={t("search", locale)}
						/>
						<CommandEmpty>{t("noresults", locale)}</CommandEmpty>
						<CommandList className="max-h-fit">
							<CommandGroup>
								{backButtonMode === "inside" && property && (
									<CommandItem
										onSelect={() => setProperty(undefined)}
										className="cursor-pointer text-muted-foreground font-medium mb-1"
									>
										<IconChevronLeft className="size-4" />
										{t("back", locale) || "Back"}
									</CommandItem>
								)}
								{columns.map((column) => (
									<FilterableColumn
										key={column.id}
										column={column}
										setProperty={setProperty}
									/>
								))}
								<QuickSearchFilters
									search={value}
									filters={filters}
									columns={columns}
									actions={actions}
								/>
							</CommandGroup>
						</CommandList>
					</Command>
				</>
			),
		[
			property,
			column,
			filter,
			filters,
			columns,
			actions,
			value,
			strategy,
			locale,
			backButtonMode,
		],
	);

	return (
		<Popover
			open={open}
			onOpenChange={(value) => {
				setOpen(value);
				if (!value) setTimeout(() => setProperty(undefined), 100);
			}}
		>
			<PopoverTrigger asChild>
				<Button
					size="2xl"
					className={cn("lg:h-10", compact && "size-11 p-0 lg:size-10")}
					variant="outline"
					aria-label={t("filter", locale)}
				>
					<IconFilter1
						className="size-5"
						data-icon={compact ? undefined : "inline-start"}
					/>
					{!compact && t("filter", locale)}
				</Button>
			</PopoverTrigger>
			<PopoverContent
				align="end"
				side="bottom"
				className={cn(
					"p-0 origin-(--radix-popover-content-transform-origin) overflow-visible",
					isDateProperty ? "w-auto min-w-[20rem] max-w-none" : "w-fit",
				)}
			>
				{content}
			</PopoverContent>
		</Popover>
	);
}

export function FilterableColumn<TData, TType extends ColumnDataType, TVal>({
	column,
	setProperty,
}: {
	column: Column<TData, TType, TVal>;
	setProperty: (value: string) => void;
}) {
	const itemRef = useRef<HTMLDivElement>(null);

	const prefetch = useCallback(() => {
		column.prefetchOptions();
		column.prefetchValues();
		column.prefetchFacetedUniqueValues();
		column.prefetchFacetedMinMaxValues();
	}, [column]);

	useEffect(() => {
		const target = itemRef.current;

		if (!target) return;

		const observer = new MutationObserver((mutations) => {
			for (const mutation of mutations) {
				if (mutation.type === "attributes") {
					const isSelected = target.getAttribute("data-selected") === "true";
					if (isSelected) prefetch();
				}
			}
		});

		observer.observe(target, {
			attributes: true,
			attributeFilter: ["data-selected"],
		});

		return () => observer.disconnect();
	}, [prefetch]);

	return (
		<CommandItem
			ref={itemRef}
			value={column.id}
			keywords={[column.displayName]}
			onSelect={() => setProperty(column.id)}
			className="group"
			onMouseEnter={prefetch}
		>
			<div className="flex w-full items-center justify-between">
				<div className="inline-flex items-center gap-2">
					<column.icon className="size-4" />
					<span>{column.displayName}</span>
				</div>
				<IconArrowRight className="size-4 opacity-0 group-aria-selected:opacity-100" />
			</div>
		</CommandItem>
	);
}

interface QuickSearchFiltersProps<TData> {
	search?: string;
	filters: FiltersState;
	columns: Column<TData>[];
	actions: DataTableFilterActions;
}

export const QuickSearchFilters = memo(
	QuickSearchFiltersComponent,
) as typeof QuickSearchFiltersComponent;

function QuickSearchFiltersComponent<TData>({
	search,
	filters,
	columns,
	actions,
}: QuickSearchFiltersProps<TData>) {
	const cols = useMemo(
		() =>
			columns.filter((c) =>
				isAnyOf<ColumnDataType>(c.type, ["option", "multiOption"]),
			),
		[columns],
	);

	if (!search || search.trim().length < 2) return null;

	return (
		<>
			{cols.map((column) => {
				const filter = filters.find((f) => f.columnId === column.id);
				const options = column.getOptions();
				const optionsCount = column.getFacetedUniqueValues();

				function handleOptionSelect(value: string, check: boolean) {
					if (check) actions.addFilterValue(column, [value]);
					else actions.removeFilterValue(column, [value]);
				}

				return (
					<React.Fragment key={column.id}>
						{options.map((v) => {
							const checked = Boolean(filter?.values.includes(v.value));
							const count = optionsCount?.get(v.value) ?? 0;

							return (
								<CommandItem
									key={v.value}
									value={v.value}
									keywords={[v.label, v.value]}
									onSelect={() => {
										handleOptionSelect(v.value, !checked);
									}}
									className="group"
								>
									<div className="flex items-center gap-1.5 group">
										<Checkbox
											checked={checked}
											className="opacity-0 data-[state=checked]:opacity-100 group-data-[selected=true]:opacity-100 dark:border-ring mr-1"
										/>
										<div className="flex items-center w-4 justify-center">
											{v.icon &&
												(isValidElement(v.icon) ? (
													v.icon
												) : (
													<v.icon className="size-4 text-primary" />
												))}
										</div>
										<div className="flex items-center gap-0.5">
											<span className="text-muted-foreground">
												{column.displayName}
											</span>
											<IconChevronRight className="size-3.5 text-muted-foreground/75" />
											<span>
												{v.label}
												<sup
													className={cn(
														!optionsCount && "hidden",
														"ml-0.5 tabular-nums tracking-tight text-muted-foreground",
														count === 0 && "slashed-zero",
													)}
												>
													{count < 100 ? count : "100+"}
												</sup>
											</span>
										</div>
									</div>
								</CommandItem>
							);
						})}
					</React.Fragment>
				);
			})}
		</>
	);
}
