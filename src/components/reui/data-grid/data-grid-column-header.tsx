import {
	getColumnHeaderLabel,
	getColumnHeaderButtonClassName,
	getColumnHeaderLabelClassName,
} from "@/components/reui/data-grid/column-headers";
import type { Column } from "@tanstack/react-table";
import { IconUnpin } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconUnpin";
import { type HTMLAttributes, memo, type ReactNode } from "react";
import { useDataGrid } from "src/components/reui/data-grid/data-grid";
import { DataGridColumnHeaderDropdown } from "src/components/reui/data-grid/data-grid-column-header-menu";
import { ColumnSortIcon } from "src/components/reui/data-grid/data-grid-column-header-utils";
import { Button } from "src/components/ui/button";
import { cn } from "src/lib/utils";
import { useTranslation } from "react-i18next";

interface DataGridColumnHeaderProps<TData, TValue>
	extends HTMLAttributes<HTMLDivElement> {
	column: Column<TData, TValue>;
	/** When omitted, uses `column.columnDef.meta.headerTitle`, then a string `columnDef.header`, then `column.id`. */
	title?: string;
	icon?: ReactNode;
	pinnable?: boolean;
	filter?: ReactNode;
	visibility?: boolean;
}

function normalizeSortState(value: false | "asc" | "desc") {
	return value === false ? "none" : value;
}

function normalizePinState(value: false | "left" | "right") {
	return value === false ? "none" : value;
}

function DataGridColumnHeaderInner<TData, TValue>({
	column,
	title,
	icon,
	className,
	filter,
	visibility = false,
}: DataGridColumnHeaderProps<TData, TValue>) {
	const { isLoading, recordCount, props } = useDataGrid();
	const resolvedTitle = title ?? getColumnHeaderLabel(column);

	const isSorted = column.getIsSorted();
	const canSort = column.getCanSort();
	const canResize = column.getCanResize();
	const canPin = props.tableLayout?.columnsPinnable && column.getCanPin();

	const headerLabelClassName = getColumnHeaderLabelClassName(className);
	const headerButtonClassName = getColumnHeaderButtonClassName();
	const sortIcon = <ColumnSortIcon canSort={canSort} isSorted={isSorted} />;

	const hasControls =
		props.tableLayout?.columnsMovable ||
		(props.tableLayout?.columnsVisibility && visibility) ||
		canPin ||
		filter;

	function handleSort() {
		if (isSorted === "asc") {
			column.toggleSorting(true);
		} else if (isSorted === "desc") {
			column.clearSorting();
		} else {
			column.toggleSorting(false);
		}
	}

	if (hasControls)
		return (
			<ColumnControls
				column={column}
				className={className}
				title={resolvedTitle}
				icon={icon}
				filter={filter}
				visibility={visibility}
			/>
		);

	if (canSort || (props.tableLayout?.columnsResizable && canResize)) {
		return (
			<div className={cn("flex h-full items-center", className)}>
				<Button
					variant="ghost"
					className={headerButtonClassName}
					disabled={isLoading || recordCount === 0}
					onClick={handleSort}
				>
					{icon}
					{resolvedTitle}
					{sortIcon}
				</Button>
			</div>
		);
	}

	return (
		<div className={headerLabelClassName}>
			{icon}
			{resolvedTitle}
		</div>
	);
}

const DataGridColumnHeader = memo(
	DataGridColumnHeaderInner,
) as typeof DataGridColumnHeaderInner;

export { DataGridColumnHeader, type DataGridColumnHeaderProps };

function ColumnControls<TData, TValue>({
	column,
	title: resolvedTitle,
	icon,
	className,
	filter,
	visibility,
}: DataGridColumnHeaderProps<TData, TValue> & { title: string }) {
	const { t } = useTranslation();
	const { isLoading, table, props, recordCount } = useDataGrid();
	const columnOrder = table.getState().columnOrder;
	const isSorted = column.getIsSorted();
	const isPinned = column.getIsPinned();
	const canSort = column.getCanSort();
	const canPin = column.getCanPin();
	const columnIndex = columnOrder.indexOf(column.id);
	const canMoveLeft = columnIndex > 0;
	const canMoveRight = columnIndex < columnOrder.length - 1;
	const headerButtonClassName = getColumnHeaderButtonClassName();
	const sortIcon = <ColumnSortIcon canSort={canSort} isSorted={isSorted} />;
	const movable = props.tableLayout?.columnsMovable;
	const pinnable = props.tableLayout?.columnsPinnable && canPin;
	const showVisibility = props.tableLayout?.columnsVisibility && visibility;
	const pinState = normalizePinState(isPinned);

	return (
		<div
			className={cn(
				"flex h-full items-center justify-between gap-1.5",
				className,
			)}
		>
			<DataGridColumnHeaderDropdown
				column={column}
				table={table}
				filter={filter}
				trigger={{
					icon,
					title: resolvedTitle,
					sortIcon,
					className: headerButtonClassName,
					state: isLoading || recordCount === 0 ? "disabled" : "enabled",
				}}
				sort={canSort ? { state: normalizeSortState(isSorted) } : undefined}
				pin={pinnable ? { state: pinState } : undefined}
				move={
					movable
						? {
								columnIndex,
								columnOrder,
								left: canMoveLeft ? "enabled" : "disabled",
								right: canMoveRight ? "enabled" : "disabled",
								pinState,
							}
						: undefined
				}
				columnVisibility={showVisibility ? "enabled" : undefined}
			/>

			{pinnable && isPinned && (
				<Button
					size="icon-sm"
					variant="ghost"
					className="-me-1 size-7 rounded-md"
					onClick={() => column.pin(false)}
					aria-label={t("ui.unpin_value0_column", {
						defaultValue: "Unpin {{value0}} column",
						value0: resolvedTitle,
					})}
					title={t("ui.unpin_value0_column", {
						defaultValue: "Unpin {{value0}} column",
						value0: resolvedTitle,
					})}
				>
					<IconUnpin className="size-3.5! opacity-50!" aria-hidden="true" />
				</Button>
			)}
		</div>
	);
}
