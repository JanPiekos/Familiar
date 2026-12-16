/** Shared option sizing for menus, searchable lists, and comboboxes. */
export const MENU_ITEM_LAYOUT_CLASS_NAME =
	"icon-row-4 min-h-10 gap-2 px-3 py-2.5 text-sm leading-5 lg:min-h-9 lg:py-2";
export const MENU_SEARCH_HEIGHT_CLASS_NAME = "h-10 lg:h-9";
/** Keep the search row outside the scroll area and leave space at the viewport edge. */
export const MENU_OPTION_LIST_CLASS_NAME =
	"min-h-0 max-h-[min(18.5rem,45dvh,calc(var(--radix-popover-content-available-height,100dvh)-3rem))] overscroll-y-contain [scrollbar-width:thin]";
