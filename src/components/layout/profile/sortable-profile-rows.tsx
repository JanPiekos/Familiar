import { IconDotGrid2x3 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconDotGrid2x3";
import type { Modifiers } from "@dnd-kit/core";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
	Sortable,
	SortableItem,
	SortableItemHandle,
} from "@/components/reui/sortable";
import { useDraftRowKeys } from "@/hooks/form/use-draft-row-keys";

const verticalOnly: Modifiers = [({ transform }) => ({ ...transform, x: 0 })];

export function SortableProfileRows<T>({
	rows,
	limit,
	onChange,
	label,
	children,
}: {
	rows: T[];
	limit: number;
	onChange: (rows: T[]) => void;
	label: (row: T, index: number) => string;
	children: (row: T, index: number, remove: () => void) => ReactNode;
}) {
	const { t } = useTranslation();
	const { keys, reorderKeys, removeKey } = useDraftRowKeys(limit);
	if (!rows.length) return null;
	const items = rows.map((row, index) => ({
		key: keys[index],
		row,
		name: label(row, index),
	}));
	return (
		<Sortable
			className="grid min-w-0 gap-3"
			value={items}
			getItemValue={(item) => String(item.key)}
			onValueChange={(ordered) => {
				reorderKeys(ordered.map((item) => item.key));
				onChange(ordered.map((item) => item.row));
			}}
			touchActivationConstraint={{ distance: { y: 6 } }}
			modifiers={verticalOnly}
			renderOverlay={false}
		>
			{items.map(({ key, name, row }, index) => (
				<SortableItem
					key={key}
					value={String(key)}
					focusHandle
					className="relative flex min-w-0 items-start gap-1 data-[dragging=true]:opacity-100"
				>
					{rows.length > 1 && (
						<SortableItemHandle
							render={<button type="button" />}
							aria-label={t("community.dragRow", { name })}
							title={t("ui.drag_to_reorder")}
							className="flex h-12 w-8 shrink-0 touch-none items-center justify-center rounded-full border-0 bg-transparent text-muted-foreground shadow-none outline-none transition-colors select-none hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[dragging=true]:text-foreground pointer-coarse:w-10 [&_svg]:pointer-events-none"
						>
							<IconDotGrid2x3
								aria-hidden="true"
								mode="raw"
								className="size-5"
							/>
						</SortableItemHandle>
					)}
					{children(row, index, () => {
						removeKey(index);
						onChange(rows.filter((_, i) => i !== index));
					})}
				</SortableItem>
			))}
		</Sortable>
	);
}
