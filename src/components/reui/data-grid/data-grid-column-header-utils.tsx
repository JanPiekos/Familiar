import { IconArrowDown } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowDown";
import { IconArrowUp } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowUp";
import { IconChevronGrabberVertical } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronGrabberVertical";
import type { ReactNode } from "react";

interface ColumnSortIconProps {
	canSort: boolean;
	isSorted: false | "asc" | "desc";
}

export function ColumnSortIcon({
	canSort,
	isSorted,
}: ColumnSortIconProps): ReactNode {
	if (!canSort) return null;

	if (isSorted === "desc") {
		return <IconArrowDown className="size-3.25" />;
	}

	if (isSorted === "asc") {
		return <IconArrowUp className="size-3.25" />;
	}

	return <IconChevronGrabberVertical className="mt-px size-3.25" />;
}
