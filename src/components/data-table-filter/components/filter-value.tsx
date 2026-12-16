import { IconArrowLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowLeft";
import { IconChevronBottom } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronBottom";
import { isEqual } from "date-fns";
import { pl } from "date-fns/locale/pl";
import { useIsMobile } from "@/hooks/ui/use-mobile";
import { IconChevronLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronLeft";
import { IconChevronRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronRight";
import { IconDotGrid1x3Horizontal } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconDotGrid1x3Horizontal";
import {
	cloneElement,
	isValidElement,
	memo,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import type { DateRange } from "react-day-picker";
import { Button } from "src/components/ui/button";
import { Calendar } from "src/components/ui/calendar";
import { OptionCheck } from "src/components/ui/checkbox";
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
	CommandSeparator,
} from "src/components/ui/command";
import {
	InputGroup,
	InputGroupNumberInput,
} from "src/components/ui/input-group";
import { MENU_OPTION_LIST_CLASS_NAME } from "src/components/ui/menu-styles";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "src/components/ui/popover";
import { Slider } from "src/components/ui/slider";
import {
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from "src/components/ui/tabs";
import { cn } from "src/lib/utils";
import { numberFilterOperators } from "../core/operators";
import type {
	Column,
	ColumnDataType,
	DataTableFilterActions,
	FilterModel,
	FilterStrategy,
} from "../core/types";
import { useDebounceCallback } from "../hooks/use-debounce-callback";
import { take } from "../lib/array";
import {
	type FilterOptionState,
	getInitialOptions,
} from "../lib/filter-options";
import { createNumberRange } from "../lib/helpers";
import { type Locale, t } from "../lib/i18n";
import { DebouncedInput } from "../ui/debounced-input";

interface FilterValueProps<TData, TType extends ColumnDataType> {
	filter: FilterModel<TType>;
	column: Column<TData, TType>;
	actions: DataTableFilterActions;
	strategy: FilterStrategy;
	locale?: Locale;
}

export const FilterValue = memo(__FilterValue) as typeof __FilterValue;

function __FilterValue<TData, TType extends ColumnDataType>({
	filter,
	column,
	actions,
	strategy,
	locale,
}: FilterValueProps<TData, TType>) {
	return (
		<Popover>
			<PopoverTrigger asChild>
				<Button
					variant="ghost"
					size="2xl"
					className="h-full whitespace-nowrap rounded-none text-sm hover:text-foreground"
				>
					<FilterValueDisplay
						filter={filter}
						column={column}
						actions={actions}
						locale={locale}
					/>
					<IconChevronBottom
						aria-hidden="true"
						className="size-3.5 text-muted-foreground"
					/>
				</Button>
			</PopoverTrigger>

			<PopoverContent
				align="start"
				className={cn(
					"p-0 origin-(--radix-popover-content-transform-origin)",
					column.type === "date" ? "w-auto min-w-0 overflow-visible" : "w-fit",
				)}
			>
				<FilterValueController
					filter={filter}
					column={column}
					actions={actions}
					strategy={strategy}
					locale={locale}
				/>
			</PopoverContent>
		</Popover>
	);
}

interface FilterValueDisplayProps<TData, TType extends ColumnDataType> {
	filter: FilterModel<TType>;
	column: Column<TData, TType>;
	actions: DataTableFilterActions;
	locale?: Locale;
}

export function FilterValueDisplay<TData, TType extends ColumnDataType>({
	filter,
	column,
	actions,
	locale = "en",
}: FilterValueDisplayProps<TData, TType>) {
	switch (column.type) {
		case "option":
			return (
				<FilterValueOptionDisplay
					filter={filter as FilterModel<"option">}
					column={column as Column<TData, "option">}
					actions={actions}
					locale={locale}
				/>
			);
		case "multiOption":
			return (
				<FilterValueMultiOptionDisplay
					filter={filter as FilterModel<"multiOption">}
					column={column as Column<TData, "multiOption">}
					actions={actions}
					locale={locale}
				/>
			);
		case "date":
			return (
				<FilterValueDateDisplay
					filter={filter as FilterModel<"date">}
					column={column as Column<TData, "date">}
					actions={actions}
					locale={locale}
				/>
			);
		case "text":
			return (
				<FilterValueTextDisplay
					filter={filter as FilterModel<"text">}
					column={column as Column<TData, "text">}
					actions={actions}
					locale={locale}
				/>
			);
		case "number":
			return (
				<FilterValueNumberDisplay
					filter={filter as FilterModel<"number">}
					column={column as Column<TData, "number">}
					actions={actions}
					locale={locale}
				/>
			);
		default:
			return null;
	}
}

export function FilterValueOptionDisplay<TData>({
	filter,
	column,
}: FilterValueDisplayProps<TData, "option">) {
	const options = useMemo(() => column.getOptions(), [column]);
	const selected = useMemo(() => {
		const values = new Set(filter?.values);
		return options.filter((option) => values.has(option.value));
	}, [filter?.values, options]);

	if (selected.length === 1) {
		const { label, icon: Icon } = selected[0];
		const hasIcon = !!Icon;

		return (
			<span className="inline-flex items-center gap-1">
				{hasIcon &&
					(isValidElement(Icon) ? (
						Icon
					) : (
						<Icon className="size-4 text-primary" />
					))}
				<span>{label}</span>
			</span>
		);
	}

	const name = column.displayName.toLowerCase();
	const pluralName = name.endsWith("s") ? `${name}es` : `${name}s`;
	const hasOptionIcons = !options?.some((option) => !option.icon);

	return (
		<div className="inline-flex items-center gap-0.5">
			{hasOptionIcons &&
				take(selected, 3).map(({ value, icon }) => {
					const Icon = icon!;

					return isValidElement(Icon) ? (
						cloneElement(Icon, { key: value })
					) : (
						<Icon key={value} className="size-4" />
					);
				})}
			<span className={cn(hasOptionIcons && "ml-1.5")}>
				{selected.length} {pluralName}
			</span>
		</div>
	);
}

export function FilterValueMultiOptionDisplay<TData>({
	filter,
	column,
}: FilterValueDisplayProps<TData, "multiOption">) {
	const options = useMemo(() => column.getOptions(), [column]);
	const selected = useMemo(() => {
		const values = new Set(filter.values);
		return options.filter((option) => values.has(option.value));
	}, [filter.values, options]);

	if (selected.length === 1) {
		const { label, icon: Icon } = selected[0];
		const hasIcon = !!Icon;

		return (
			<span className="inline-flex items-center gap-1.5">
				{hasIcon &&
					(isValidElement(Icon) ? (
						Icon
					) : (
						<Icon className="size-4 text-primary" />
					))}

				<span>{label}</span>
			</span>
		);
	}

	const name = column.displayName.toLowerCase();
	const hasOptionIcons = !options?.some((option) => !option.icon);

	return (
		<div className="inline-flex items-center gap-1.5">
			{hasOptionIcons && (
				<div key="icons" className="inline-flex items-center gap-0.5">
					{take(selected, 3).map(({ value, icon }) => {
						const Icon = icon!;

						return isValidElement(Icon) ? (
							cloneElement(Icon, { key: value })
						) : (
							<Icon key={value} className="size-4" />
						);
					})}
				</div>
			)}
			<span>
				{selected.length} {name}
			</span>
		</div>
	);
}

const dateStyle = { year: "numeric", month: "short", day: "numeric" } as const;
const dateFormatters = {
	en: new Intl.DateTimeFormat("en", dateStyle),
	pl: new Intl.DateTimeFormat("pl", dateStyle),
} satisfies Record<Locale, Intl.DateTimeFormat>;

export function FilterValueDateDisplay<TData>({
	filter,
	locale = "en",
}: FilterValueDisplayProps<TData, "date">) {
	if (!filter?.values) return null;
	const [start, end] = filter.values;
	if (!start) return <IconDotGrid1x3Horizontal className="size-4" />;

	const formatter = dateFormatters[locale];
	return (
		<span>
			{end ? formatter.formatRange(start, end) : formatter.format(start)}
		</span>
	);
}

export function FilterValueTextDisplay<TData>({
	filter,
}: FilterValueDisplayProps<TData, "text">) {
	if (!filter?.values) return null;
	if (filter.values.length === 0 || filter.values[0].trim() === "") {
		return <IconDotGrid1x3Horizontal className="size-4" />;
	}

	const value = filter.values[0];

	return <span>{value}</span>;
}

export function FilterValueNumberDisplay<TData>({
	filter,
	locale = "en",
}: FilterValueDisplayProps<TData, "number">) {
	if (!filter?.values || filter.values.length === 0) return null;

	if (
		filter.operator === "is between" ||
		filter.operator === "is not between"
	) {
		const minValue = filter.values[0];
		const maxValue = filter.values[1];

		return (
			<span className="tabular-nums tracking-tight">
				{minValue} {t("and", locale)} {maxValue}
			</span>
		);
	}

	const value = filter.values[0];

	return <span className="tabular-nums tracking-tight">{value}</span>;
}

interface FilterValueControllerProps<TData, TType extends ColumnDataType> {
	filter: FilterModel<TType>;
	column: Column<TData, TType>;
	actions: DataTableFilterActions;
	strategy: FilterStrategy;
	locale?: Locale;
	backButtonMode?: "inside" | "floating";
}

export const FilterValueController = memo(
	__FilterValueController,
) as typeof __FilterValueController;

function __FilterValueController<TData, TType extends ColumnDataType>({
	filter,
	column,
	actions,
	strategy,
	locale = "en",
	backButtonMode = "inside",
	onBack,
}: FilterValueControllerProps<TData, TType> & { onBack?: () => void }) {
	switch (column.type) {
		case "option":
			return (
				<FilterValueOptionController
					filter={filter as FilterModel<"option">}
					column={column as Column<TData, "option">}
					actions={actions}
					strategy={strategy}
					locale={locale}
					backButtonMode={backButtonMode}
					onBack={onBack}
				/>
			);
		case "multiOption":
			return (
				<FilterValueMultiOptionController
					filter={filter as FilterModel<"multiOption">}
					column={column as Column<TData, "multiOption">}
					actions={actions}
					strategy={strategy}
					locale={locale}
					backButtonMode={backButtonMode}
					onBack={onBack}
				/>
			);
		case "date":
			return (
				<FilterValueDateController
					filter={filter as FilterModel<"date">}
					column={column as Column<TData, "date">}
					actions={actions}
					strategy={strategy}
					locale={locale}
					backButtonMode={backButtonMode}
					onBack={onBack}
				/>
			);
		case "text":
			return (
				<FilterValueTextController
					filter={filter as FilterModel<"text">}
					column={column as Column<TData, "text">}
					actions={actions}
					strategy={strategy}
					locale={locale}
					backButtonMode={backButtonMode}
					onBack={onBack}
				/>
			);
		case "number":
			return (
				<FilterValueNumberController
					filter={filter as FilterModel<"number">}
					column={column as Column<TData, "number">}
					actions={actions}
					strategy={strategy}
					locale={locale}
					backButtonMode={backButtonMode}
					onBack={onBack}
				/>
			);
		default:
			return null;
	}
}

interface OptionItemProps {
	option: FilterOptionState;
	onToggle: (value: string, checked: boolean) => void;
	onFolderClick?: (id: string) => void;
}

const OptionItem = memo(function OptionItem({
	option,
	onToggle,
	onFolderClick,
}: OptionItemProps) {
	const {
		value,
		label,
		detail,
		icon: Icon,
		selected = false,
		count,
		isFolder,
		id,
		selectedChildrenCount,
	} = option;

	const handleSelect = useCallback(() => {
		if (isFolder && onFolderClick && id) {
			onFolderClick(id);
			return;
		}

		onToggle(value, !selected);
	}, [id, isFolder, onFolderClick, onToggle, selected, value]);

	return (
		<CommandItem
			key={value || id}
			value={detail ? value : undefined}
			keywords={detail ? [label, detail] : undefined}
			onSelect={handleSelect}
			aria-checked={isFolder ? undefined : selected}
			className={cn(
				"group flex cursor-pointer items-center justify-between gap-1.5",
				detail && "px-2.5 py-2",
			)}
		>
			<div
				className={cn(
					"flex min-w-0",
					detail ? "items-center gap-2.5" : "icon-row-4 items-start gap-1.5",
				)}
			>
				{Icon &&
					(isValidElement(Icon) ? (
						Icon
					) : (
						<Icon className="size-4 text-primary" />
					))}
				<span className="min-w-0">
					<span className={cn(detail && "flex items-baseline font-medium")}>
						<span className={cn(detail && "truncate")}>{label}</span>
						<OptionCount count={count} />
					</span>
					{detail && (
						<span className="mt-1 block truncate text-xs text-muted-foreground">
							{detail}
						</span>
					)}
				</span>
			</div>
			{isFolder ? (
				<div className="row-icon flex shrink-0 items-center gap-1">
					{!!selectedChildrenCount && (
						<span className="rounded-full bg-primary/10 px-1.5 text-[10px] font-medium text-primary">
							{selectedChildrenCount}
						</span>
					)}
					<IconChevronRight className="size-4 text-muted-foreground" />
				</div>
			) : (
				<OptionCheck checked={selected} />
			)}
		</CommandItem>
	);
});

export function OptionCount({ count }: { count?: number }) {
	if (count == null) return null;
	return (
		<sup
			className={cn(
				"ml-0.5 tabular-nums tracking-tight text-muted-foreground",
				count === 0 && "slashed-zero",
			)}
		>
			{count < 100 ? count : "100+"}
		</sup>
	);
}

export function BooleanChoices<TData>({
	column,
	filter,
	locale,
	onBack,
	onSelect,
}: {
	column: Column<TData>;
	filter?: FilterModel;
	locale: Locale;
	onBack: () => void;
	onSelect: (value: string) => void;
}) {
	const list = useRef<HTMLDivElement>(null);
	useEffect(() => {
		list.current?.focus({ preventScroll: true });
	}, []);

	return (
		<Command loop label={column.displayName} className="min-w-48">
			<div className="flex items-center gap-1 border-b p-1 pe-3 text-sm font-medium">
				<Button
					type="button"
					variant="ghost"
					size="icon"
					aria-label={t("back", locale)}
					onClick={onBack}
				>
					<IconChevronLeft aria-hidden="true" />
				</Button>
				{column.displayName}
			</div>
			<CommandList ref={list} tabIndex={0} className="outline-none">
				<CommandGroup>
					{getInitialOptions(column, filter).map((option) => (
						<OptionItem
							key={option.value}
							option={option}
							onToggle={onSelect}
						/>
					))}
				</CommandGroup>
			</CommandList>
		</Command>
	);
}

function getVisibleOptions(
	options: FilterOptionState[],
	activeFolder: string | null,
) {
	const folders: FilterOptionState[] = [];
	const visibleOptions: FilterOptionState[] = [];
	const foldersMap = new Map<string, FilterOptionState>();
	const byId = new Map(options.map((option) => [option.id, option]));

	for (const option of options) {
		if (option.parentId) {
			if (!foldersMap.has(option.parentId)) {
				// Find the parent option to get its label instead of using the raw ID
				const parentOption = byId.get(option.parentId);

				const newFolder = {
					...option,
					id: option.parentId,
					label: parentOption ? parentOption.label : option.parentId,
					value: "",
					isFolder: true,
					// Base it off of the parent's selection state too
					selectedChildrenCount: parentOption?.selected ? 1 : 0,
					// Start count at the parent's own count (e.g. products directly in "Digital Art")
					count: parentOption?.count || 0,
				};
				foldersMap.set(option.parentId, newFolder);
				folders.push(newFolder);
			}

			const folder = foldersMap.get(option.parentId);
			if (folder) {
				// Accumulate the count of all children for the folder
				folder.count = (folder.count || 0) + (option.count || 0);

				if (option.selected) {
					folder.selectedChildrenCount =
						(folder.selectedChildrenCount || 0) + 1;
				}
			}

			if (activeFolder === option.parentId) {
				visibleOptions.push(option);
			}
		} else if (!activeFolder) {
			visibleOptions.push(option);
		}
	}

	// If we're inside a folder, we want to include the parent item itself at the top of the visible options list
	if (activeFolder) {
		const parentItem = byId.get(activeFolder);
		if (parentItem && !parentItem.parentId) {
			visibleOptions.unshift(parentItem);
		}
	}

	// Prevent duplicating top-level items that are also rendered as folders
	const dedupedVisibleOptions = visibleOptions.filter(
		(opt) =>
			!(!activeFolder && !opt.parentId && opt.id && foldersMap.has(opt.id)),
	);

	return {
		folders: activeFolder ? [] : folders,
		visibleOptions: dedupedVisibleOptions,
	};
}

function splitSelectedOptions(visibleOptions: FilterOptionState[]) {
	const selectedOptions: FilterOptionState[] = [];
	const unselectedOptions: FilterOptionState[] = [];

	for (const option of visibleOptions) {
		if (option.initialSelected) {
			selectedOptions.push(option);
		} else {
			unselectedOptions.push(option);
		}
	}

	return { selectedOptions, unselectedOptions };
}

function useFilterOptionsState<TData, TType extends "option" | "multiOption">(
	column: Column<TData, TType>,
	filter: FilterModel<TType>,
) {
	return useMemo(() => getInitialOptions(column, filter), [column, filter]);
}

export function FloatingBackButton({
	onClick,
	locale,
}: {
	onClick: () => void;
	locale: Locale;
}) {
	const [position, setPosition] = useState<"left" | "right">("left");
	const ref = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		if (!ref.current) return;
		const timer = setTimeout(() => {
			if (!ref.current) return;
			const rect = ref.current.getBoundingClientRect();
			if (position === "left" && rect.left < 10) {
				setPosition("right");
			} else if (position === "right" && rect.right > window.innerWidth - 10) {
				setPosition("left");
			}
		}, 10);
		return () => clearTimeout(timer);
	}, [position]);

	return (
		<Button
			ref={ref}
			aria-label={t("back", locale)}
			variant="outline"
			size="icon"
			className={cn(
				"absolute top-0 z-100 bg-popover",
				position === "left" ? "-left-10" : "-right-10",
			)}
			onClick={onClick}
		>
			<IconChevronLeft className="size-4" />
		</Button>
	);
}

function FilterOptionSearch({
	locale,
	onBack,
	focusOnMount,
}: {
	locale: Locale;
	onBack?: () => void;
	focusOnMount: boolean;
}) {
	const searchRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (focusOnMount) searchRef.current?.focus();
	}, [focusOnMount]);

	return (
		<CommandInput
			ref={searchRef}
			placeholder={t("search", locale)}
			leading={
				onBack && (
					<Button
						type="button"
						variant="ghost"
						size="icon"
						aria-label={t("back", locale)}
						onClick={() => {
							onBack();
							searchRef.current?.focus();
						}}
					>
						<IconChevronLeft aria-hidden="true" />
					</Button>
				)
			}
		/>
	);
}

type OptionControllerProps<
	TData,
	TType extends "option" | "multiOption",
> = FilterValueControllerProps<TData, TType> & { onBack?: () => void };

export function FilterValueOptionController<TData>({
	column,
	filter,
	actions,
	...props
}: OptionControllerProps<TData, "option">) {
	const options = useFilterOptionsState(column, filter);
	const handleToggle = useCallback(
		(value: string, checked: boolean) => {
			if (checked) actions.addFilterValue(column, [value]);
			else actions.removeFilterValue(column, [value]);
		},
		[actions, column],
	);
	return (
		<OptionController
			{...props}
			options={options}
			handleToggle={handleToggle}
		/>
	);
}
export function FilterValueMultiOptionController<TData>({
	column,
	filter,
	actions,
	...props
}: OptionControllerProps<TData, "multiOption">) {
	const options = useFilterOptionsState(column, filter);
	const handleToggle = useCallback(
		(value: string, checked: boolean) => {
			if (checked) actions.addFilterValue(column, [value]);
			else actions.removeFilterValue(column, [value]);
		},
		[actions, column],
	);
	return (
		<OptionController
			{...props}
			options={options}
			handleToggle={handleToggle}
		/>
	);
}

function OptionController({
	options,
	handleToggle,
	locale = "en",
	backButtonMode = "inside",
	onBack,
}: {
	options: ReturnType<typeof useFilterOptionsState>;
	handleToggle: (value: string, checked: boolean) => void;
	locale?: Locale;
	backButtonMode?: "inside" | "floating";
	onBack?: () => void;
}) {
	const [activeFolder, setActiveFolder] = useState<string | null>(null);

	const { folders, visibleOptions } = useMemo(
		() => getVisibleOptions(options, activeFolder),
		[activeFolder, options],
	);

	const goBack = activeFolder ? () => setActiveFolder(null) : onBack;
	return (
		<>
			{backButtonMode === "floating" && goBack && (
				<FloatingBackButton locale={locale} onClick={goBack} />
			)}
			<Command loop>
				<FilterOptionSearch
					locale={locale}
					onBack={backButtonMode === "inside" ? goBack : undefined}
					focusOnMount={!!onBack}
				/>
				<CommandEmpty>{t("noresults", locale)}</CommandEmpty>
				<CommandList className={MENU_OPTION_LIST_CLASS_NAME}>
					<CommandGroup className={cn(folders.length === 0 && "hidden")}>
						{folders.map((folder) => (
							<OptionItem
								key={`folder-${folder.id}`}
								option={folder}
								onToggle={handleToggle}
								onFolderClick={setActiveFolder}
							/>
						))}
					</CommandGroup>
					<OptionGroups
						visibleOptions={visibleOptions}
						hasFolders={folders.length > 0}
						inFolder={!!activeFolder}
						handleToggle={handleToggle}
					/>
				</CommandList>
			</Command>
		</>
	);
}

function OptionGroups({
	visibleOptions,
	hasFolders,
	inFolder,
	handleToggle,
}: {
	visibleOptions: ReturnType<typeof getVisibleOptions>["visibleOptions"];
	hasFolders: boolean;
	inFolder: boolean;
	handleToggle: (value: string, checked: boolean) => void;
}) {
	const { selectedOptions, unselectedOptions } = useMemo(
		() => splitSelectedOptions(visibleOptions),
		[visibleOptions],
	);

	const mainItems = unselectedOptions.filter((opt) => !opt.parentId);
	const subItems = unselectedOptions.filter((opt) => opt.parentId);
	return (
		<>
			{hasFolders && selectedOptions.length > 0 && (
				<CommandSeparator className="my-1" />
			)}
			<CommandGroup className={cn(selectedOptions.length === 0 && "hidden")}>
				{selectedOptions.map((option) => (
					<OptionItem
						key={option.value}
						option={option}
						onToggle={handleToggle}
					/>
				))}
			</CommandGroup>
			{selectedOptions.length > 0 && unselectedOptions.length > 0 && (
				<CommandSeparator className="my-1" />
			)}

			<CommandGroup
				heading={inFolder ? "Category" : undefined}
				className={cn(mainItems.length === 0 && "hidden")}
			>
				{mainItems.map((option) => (
					<OptionItem
						key={option.value}
						option={option}
						onToggle={handleToggle}
					/>
				))}
			</CommandGroup>

			{mainItems.length > 0 && subItems.length > 0 && (
				<CommandSeparator className="my-1" />
			)}

			<CommandGroup
				heading={inFolder ? "Subcategories" : undefined}
				className={cn(subItems.length === 0 && "hidden")}
			>
				{subItems.map((option) => (
					<OptionItem
						key={option.value}
						option={option}
						onToggle={handleToggle}
					/>
				))}
			</CommandGroup>
		</>
	);
}

let currentDateSnapshot: Date | undefined;

function subscribeToCurrentDateStore() {
	return () => {};
}

function getClientCurrentDateSnapshot() {
	currentDateSnapshot ??= new Date();
	return currentDateSnapshot;
}

function getServerCurrentDateSnapshot() {
	return undefined;
}

function useClientCurrentDate() {
	return useSyncExternalStore(
		subscribeToCurrentDateStore,
		getClientCurrentDateSnapshot,
		getServerCurrentDateSnapshot,
	);
}

export function FilterValueDateController<TData>({
	filter,
	column,
	actions,
	locale = "en",
	backButtonMode = "inside",
	onBack,
}: FilterValueControllerProps<TData, "date"> & { onBack?: () => void }) {
	const clientCurrentDate = useClientCurrentDate();
	const compact = useIsMobile();
	const date: DateRange = {
		from: filter?.values[0],
		to: filter?.values[1],
	};

	function changeDateRange(value: DateRange | undefined) {
		const start = value?.from;
		const end =
			start && value?.to && !isEqual(start, value.to) ? value.to : undefined;

		const isRange = !!start && !!end;
		const newValues = isRange ? [start, end] : start ? [start] : [];

		actions.setFilterValue(column, newValues);
	}

	const defaultMonth = date?.from ?? clientCurrentDate;

	return (
		<>
			{backButtonMode === "floating" && onBack && (
				<FloatingBackButton onClick={onBack} locale={locale} />
			)}
			<div className="flex max-h-[calc(var(--radix-popover-content-available-height,100dvh)-0.75rem)] flex-col overflow-hidden rounded-(--popover-content-radius)">
				{backButtonMode === "inside" && onBack && (
					<div className="flex shrink-0 items-center gap-1.5 border-b border-border p-1.5 pe-4">
						<Button
							type="button"
							size="icon"
							variant="ghost"
							aria-label={t("back", locale)}
							onClick={onBack}
						>
							<IconArrowLeft className="size-4" aria-hidden="true" />
						</Button>
						<span className="truncate text-sm font-semibold">
							{column.displayName}
						</span>
						{date.from && (
							<span className="ms-auto shrink-0 text-xs text-muted-foreground">
								<FilterValueDateDisplay
									filter={filter}
									column={column}
									actions={actions}
									locale={locale}
								/>
							</span>
						)}
					</div>
				)}
				<div className="min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
					<Calendar
						className="p-3 [--cell-radius:9999px] [--cell-size:--spacing(9)] md:[--cell-size:--spacing(8)]"
						classNames={{
							months: "relative flex gap-6",
							month: "flex w-full flex-col gap-3",
							week: "mt-1 flex w-full",
						}}
						mode="range"
						{...(defaultMonth ? { defaultMonth } : {})}
						selected={date}
						onSelect={changeDateRange}
						showOutsideDays={false}
						locale={locale === "pl" ? pl : undefined}
						numberOfMonths={compact ? 1 : 2}
					/>
				</div>
			</div>
		</>
	);
}

export function FilterValueTextController<TData>({
	filter,
	column,
	actions,
	locale = "en",
	backButtonMode = "inside",
	onBack,
}: FilterValueControllerProps<TData, "text"> & { onBack?: () => void }) {
	const changeText = (value: string | number) => {
		actions.setFilterValue(column, [String(value)]);
	};

	return (
		<>
			{backButtonMode === "floating" && onBack && (
				<FloatingBackButton onClick={onBack} locale={locale} />
			)}
			<Command>
				<CommandList className="max-h-fit">
					{backButtonMode === "inside" && onBack && (
						<CommandGroup>
							<CommandItem
								onSelect={onBack}
								className="cursor-pointer text-muted-foreground font-medium"
							>
								<IconChevronLeft className="size-4 mr-2" />
								{t("back", locale) || "Back"}
							</CommandItem>
						</CommandGroup>
					)}
					<CommandGroup>
						<CommandItem>
							<DebouncedInput
								placeholder={t("search", locale)}
								value={filter?.values[0] ?? ""}
								onChange={changeText}
							/>
						</CommandItem>
					</CommandGroup>
				</CommandList>
			</Command>
		</>
	);
}

export function FilterValueNumberController<TData>({
	filter,
	column,
	actions,
	locale = "en",
	backButtonMode = "inside",
	onBack,
}: FilterValueControllerProps<TData, "number"> & { onBack?: () => void }) {
	const minMax = useMemo(() => column.getFacetedMinMaxValues(), [column]);

	const min = Number(filter?.values[0] ?? 0);
	const max = Number(filter?.values[1] ?? min);
	const [draft, setDraft] = useState<{
		min: number;
		max: number;
		values: number[];
	}>();
	if (draft && (draft.min !== min || draft.max !== max)) setDraft(undefined);
	const values = useMemo(() => draft?.values ?? [min, max], [draft, min, max]);
	const setValues = useCallback(
		(next: number[]) => setDraft({ min, max, values: next }),
		[min, max],
	);

	const [sliderMin, sliderMax] = useMemo(() => {
		const min = Number(minMax?.[0] ?? 0);
		const max = Number(minMax?.[1] ?? 0);
		return [Number.isFinite(min) ? min : 0, Number.isFinite(max) ? max : 0];
	}, [minMax]);

	// TODO: Add accessibility hold to add remove numbers / InputGroupNumberInput

	const isNumberRange =
		filter && numberFilterOperators[filter.operator].target === "multiple";

	const setFilterOperatorDebounced = useDebounceCallback(
		actions.setFilterOperator,
		500,
	);
	const setFilterValueDebounced = useDebounceCallback(
		actions.setFilterValue,
		500,
	);

	const changeNumber = (value: number[]) => {
		setValues(value);
		setFilterValueDebounced(column as any, value);
	};

	const changeMinNumber = (value: number) => {
		const newValues = createNumberRange([value, values[1]]);
		setValues(newValues);
		setFilterValueDebounced(column as any, newValues);
	};

	const changeMaxNumber = (value: number) => {
		const newValues = createNumberRange([values[0], value]);
		setValues(newValues);
		setFilterValueDebounced(column as any, newValues);
	};

	const changeType = useCallback(
		(type: "single" | "range") => {
			let newValues: number[] = [];

			if (type === "single") {
				newValues = [values[0]];
			} else if (!minMax) {
				newValues = createNumberRange([values[0], values[1] ?? 0]);
			} else {
				const value = values[0];
				const min = Number(minMax[0] ?? 0);
				const max = Number(minMax[1] ?? 0);
				newValues =
					value - min < max - value
						? createNumberRange([value, max])
						: createNumberRange([min, value]);
			}

			const newOperator = type === "single" ? "is" : "is between";

			setValues(newValues);

			setFilterOperatorDebounced.cancel();
			setFilterValueDebounced.cancel();

			actions.setFilterOperator(column.id, newOperator);
			actions.setFilterValue(column, newValues);
		},
		[
			actions,
			column,
			minMax,
			setFilterOperatorDebounced,
			setFilterValueDebounced,
			setValues,
			values,
		],
	);

	return (
		<>
			{backButtonMode === "floating" && onBack && (
				<FloatingBackButton onClick={onBack} locale={locale} />
			)}
			<Command>
				<CommandList className="w-[300px] p-2">
					{backButtonMode === "inside" && onBack && (
						<CommandGroup>
							<CommandItem
								onSelect={onBack}
								className="cursor-pointer text-muted-foreground font-medium"
							>
								<IconChevronLeft className="size-4 mr-2" />
								{t("back", locale) || "Back"}
							</CommandItem>
						</CommandGroup>
					)}
					<CommandGroup>
						<div className="flex flex-col w-full">
							<Tabs
								value={isNumberRange ? "range" : "single"}
								onValueChange={(value) =>
									changeType(value as "single" | "range")
								}
							>
								<TabsList className="w-full *:text-xs">
									<TabsTrigger value="single">
										{t("single", locale)}
									</TabsTrigger>
									<TabsTrigger value="range">{t("range", locale)}</TabsTrigger>
								</TabsList>
								<TabsContent
									value="single"
									className="flex flex-col gap-4 mt-4 px-2 pb-1"
								>
									<div className="px-1">
										<Slider
											value={[values[0]]}
											onValueChange={(value) => changeNumber(value)}
											min={sliderMin}
											max={sliderMax}
											disabled={sliderMin === sliderMax}
											step={1}
											aria-orientation="horizontal"
										/>
									</div>
									<div className="flex items-center gap-2">
										<span className="text-xs font-medium">
											{t("value", locale)}
										</span>
										<InputGroup>
											<InputGroupNumberInput
												id="single"
												value={values[0]}
												onValueChange={(value) => changeNumber([value ?? 0])}
											/>
										</InputGroup>
									</div>
								</TabsContent>
								<TabsContent
									value="range"
									className="flex flex-col gap-4 mt-4 px-2 pb-1"
								>
									<div className="px-1">
										<Slider
											value={values}
											onValueChange={changeNumber}
											min={sliderMin}
											max={sliderMax}
											disabled={sliderMin === sliderMax}
											step={1}
											aria-orientation="horizontal"
										/>
									</div>
									<div className="grid grid-cols-2 gap-4">
										<div className="flex items-center gap-2">
											<span className="text-xs font-medium">
												{t("min", locale)}
											</span>
											<InputGroup>
												<InputGroupNumberInput
													value={values[0]}
													max={values[1]}
													onValueChange={(value) => changeMinNumber(value ?? 0)}
												/>
											</InputGroup>
										</div>
										<div className="flex items-center gap-2">
											<span className="text-xs font-medium">
												{t("max", locale)}
											</span>
											<InputGroup>
												<InputGroupNumberInput
													value={values[1]}
													min={values[0]}
													onValueChange={(value) => changeMaxNumber(value ?? 0)}
												/>
											</InputGroup>
										</div>
									</div>
								</TabsContent>
							</Tabs>
						</div>
					</CommandGroup>
				</CommandList>
			</Command>
		</>
	);
}
