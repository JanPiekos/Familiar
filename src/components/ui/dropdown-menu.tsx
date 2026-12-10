import { IconCheckmark1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCheckmark1";
import { IconChevronRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronRight";
import { IconCircle } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCircle";
import { IconMagnifyingGlass } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMagnifyingGlass";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "src/lib/utils";
import {
	MENU_ITEM_LAYOUT_CLASS_NAME,
	MENU_SEARCH_HEIGHT_CLASS_NAME,
} from "./menu-styles";

const DROPDOWN_ITEM_CLASS_NAME =
	"relative flex cursor-default items-center rounded-lg outline-hidden select-none data-disabled:cursor-not-allowed data-disabled:opacity-50 data-inset:pl-9 not-data-disabled:hover:bg-primary/6 not-data-disabled:hover:text-foreground focus:bg-primary/6 focus:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground";

function DropdownMenu({
	...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Root>) {
	return <DropdownMenuPrimitive.Root data-slot="dropdown-menu" {...props} />;
}

function DropdownMenuPortal({
	...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Portal>) {
	return (
		<DropdownMenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />
	);
}

function DropdownMenuTrigger({
	...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>) {
	return (
		<DropdownMenuPrimitive.Trigger
			data-slot="dropdown-menu-trigger"
			{...props}
		/>
	);
}

function DropdownMenuContent({
	className,
	sideOffset = 4,
	style,
	...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content>) {
	// const substrate = useSurface();
	// const level = Math.min(substrate + 2, 0);

	return (
		<DropdownMenuPrimitive.Portal>
			{/* <SurfaceProvider value={level}> */}
			<DropdownMenuPrimitive.Content
				data-slot="dropdown-menu-content"
				sideOffset={sideOffset}
				style={
					{
						"--dropdown-menu-radius": "1.25rem",
						"--dropdown-menu-padding": "0.25rem",
						...style,
					} as React.CSSProperties
				}
				className={cn(
					// surfaceClasses(level, 0),
					"bg-popover text-elevated-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-32 origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-(--dropdown-menu-radius) border p-(--dropdown-menu-padding)",
					// Direct children: big outer top/bottom radius for first/last visible items
					"[&>:nth-child(1_of_:not([hidden],.hidden))]:rounded-t-[calc(var(--dropdown-menu-radius)-var(--dropdown-menu-padding))]!",
					"[&>[data-slot$=group]:nth-child(1_of_:not([hidden],.hidden))>:nth-child(1_of_:not([hidden],.hidden))]:rounded-t-[calc(var(--dropdown-menu-radius)-var(--dropdown-menu-padding))]!",
					"[&>:nth-last-child(1_of_:not([hidden],.hidden))]:rounded-b-[calc(var(--dropdown-menu-radius)-var(--dropdown-menu-padding))]!",
					"[&>[data-slot$=group]:nth-last-child(1_of_:not([hidden],.hidden))>:nth-last-child(1_of_:not([hidden],.hidden))]:rounded-b-[calc(var(--dropdown-menu-radius)-var(--dropdown-menu-padding))]!",

					// Input wrapper spacing
					"[&>.dropdown-menu-input-wrapper+*]:mt-1",
					className,
				)}
				{...props}
			/>
			{/* </SurfaceProvider> */}
		</DropdownMenuPrimitive.Portal>
	);
}

function DropdownMenuInputWrapper({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="dropdown-menu-input-wrapper"
			className={cn(
				"dropdown-menu-input-wrapper flex shrink-0 items-center gap-2 border-b px-3",
				MENU_SEARCH_HEIGHT_CLASS_NAME,
				className,
			)}
			{...props}
		/>
	);
}

function DropdownMenuInput({
	className,
	...props
}: React.ComponentProps<"input">) {
	return (
		<DropdownMenuInputWrapper>
			<IconMagnifyingGlass className="size-4 shrink-0 opacity-50" />
			<input
				data-slot="dropdown-menu-input"
				className={cn(
					"placeholder:text-muted-foreground flex h-full min-w-0 flex-1 rounded-lg bg-transparent py-0 text-sm leading-5 outline-hidden disabled:cursor-not-allowed disabled:opacity-50",
					className,
				)}
				{...props}
			/>
		</DropdownMenuInputWrapper>
	);
}

function DropdownMenuGroup({
	className,
	...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Group>) {
	return (
		<DropdownMenuPrimitive.Group
			data-slot="dropdown-menu-group"
			className={cn("dropdown-menu-group", className)}
			{...props}
		/>
	);
}

function DropdownMenuItem({
	className,
	inset,
	disabled,
	onClick,
	variant = "default",
	...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Item> & {
	inset?: boolean;
	variant?: "default" | "destructive";
}) {
	return (
		<DropdownMenuPrimitive.Item
			data-slot="dropdown-menu-item"
			data-inset={inset}
			data-variant={variant}
			disabled={disabled}
			onClick={disabled ? undefined : onClick}
			className={cn(
				MENU_ITEM_LAYOUT_CLASS_NAME,
				DROPDOWN_ITEM_CLASS_NAME,
				"data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 dark:data-[variant=destructive]:focus:bg-destructive/20 data-[variant=destructive]:focus:text-destructive data-[variant=destructive]:*:[svg]:text-destructive!",
				className,
			)}
			{...props}
		/>
	);
}

function DropdownMenuCheckboxItem({
	className,
	children,
	checked,
	...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem>) {
	return (
		<DropdownMenuPrimitive.CheckboxItem
			data-slot="dropdown-menu-checkbox-item"
			className={cn(
				MENU_ITEM_LAYOUT_CLASS_NAME,
				DROPDOWN_ITEM_CLASS_NAME,
				"pl-9",
				className,
			)}
			checked={checked}
			{...props}
		>
			<span className="row-icon pointer-events-none absolute left-3 flex size-4 items-center justify-center">
				<DropdownMenuPrimitive.ItemIndicator>
					<IconCheckmark1 className="size-4" />
				</DropdownMenuPrimitive.ItemIndicator>
			</span>
			{children}
		</DropdownMenuPrimitive.CheckboxItem>
	);
}

function DropdownMenuRadioGroup({
	...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>) {
	return (
		<DropdownMenuPrimitive.RadioGroup
			data-slot="dropdown-menu-radio-group"
			{...props}
		/>
	);
}

function DropdownMenuRadioItem({
	className,
	children,
	indicator = "dot",
	...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.RadioItem> & {
	indicator?: "dot" | "check";
}) {
	return (
		<DropdownMenuPrimitive.RadioItem
			data-slot="dropdown-menu-radio-item"
			className={cn(
				MENU_ITEM_LAYOUT_CLASS_NAME,
				DROPDOWN_ITEM_CLASS_NAME,
				indicator === "check" ? "pr-9" : "pl-9",
				className,
			)}
			{...props}
		>
			<span
				className={cn(
					"row-icon pointer-events-none absolute flex size-4 items-center justify-center",
					indicator === "check" ? "right-3" : "left-3",
				)}
			>
				<DropdownMenuPrimitive.ItemIndicator>
					{indicator === "check" ? (
						<IconCheckmark1 className="size-4" />
					) : (
						<IconCircle className="size-2" />
					)}
				</DropdownMenuPrimitive.ItemIndicator>
			</span>
			{children}
		</DropdownMenuPrimitive.RadioItem>
	);
}

function DropdownMenuLabel({
	className,
	inset,
	...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Label> & {
	inset?: boolean;
}) {
	return (
		<DropdownMenuPrimitive.Label
			data-slot="dropdown-menu-label"
			data-inset={inset}
			className={cn("px-3 py-2 text-sm font-medium data-inset:pl-9", className)}
			{...props}
		/>
	);
}

function DropdownMenuSeparator({
	className,
	...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
	return (
		<DropdownMenuPrimitive.Separator
			data-slot="dropdown-menu-separator"
			className={cn("bg-border -mx-1 my-1 h-px", className)}
			{...props}
		/>
	);
}

function DropdownMenuShortcut({
	className,
	...props
}: React.ComponentProps<"span">) {
	return (
		<span
			data-slot="dropdown-menu-shortcut"
			className={cn(
				"text-muted-foreground ml-auto text-xs tracking-widest",
				className,
			)}
			{...props}
		/>
	);
}

function DropdownMenuSub({
	...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Sub>) {
	return <DropdownMenuPrimitive.Sub data-slot="dropdown-menu-sub" {...props} />;
}

function DropdownMenuSubTrigger({
	className,
	inset,
	children,
	...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubTrigger> & {
	inset?: boolean;
}) {
	return (
		<DropdownMenuPrimitive.SubTrigger
			data-slot="dropdown-menu-sub-trigger"
			data-inset={inset}
			className={cn(
				MENU_ITEM_LAYOUT_CLASS_NAME,
				DROPDOWN_ITEM_CLASS_NAME,
				"data-[state=open]:bg-primary/6 data-[state=open]:text-foreground",
				className,
			)}
			{...props}
		>
			{children}
			<IconChevronRight className="ml-auto size-4" />
		</DropdownMenuPrimitive.SubTrigger>
	);
}

function DropdownMenuSubContent({
	className,
	style,
	...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubContent>) {
	return (
		<DropdownMenuPrimitive.SubContent
			data-slot="dropdown-menu-sub-content"
			style={
				{
					"--dropdown-menu-radius": "1.25rem",
					"--dropdown-menu-padding": "0.25rem",
					...style,
				} as React.CSSProperties
			}
			className={cn(
				"bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-50 min-w-32 origin-(--radix-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-(--dropdown-menu-radius) border p-(--dropdown-menu-padding) shadow-lg",
				// Direct children: big outer top/bottom radius for first/last visible items
				"[&>:nth-child(1_of_:not([hidden],.hidden))]:rounded-t-[calc(var(--dropdown-menu-radius)-var(--dropdown-menu-padding))]!",
				"[&>[data-slot$=group]:nth-child(1_of_:not([hidden],.hidden))>:nth-child(1_of_:not([hidden],.hidden))]:rounded-t-[calc(var(--dropdown-menu-radius)-var(--dropdown-menu-padding))]!",
				"[&>:nth-last-child(1_of_:not([hidden],.hidden))]:rounded-b-[calc(var(--dropdown-menu-radius)-var(--dropdown-menu-padding))]!",
				"[&>[data-slot$=group]:nth-last-child(1_of_:not([hidden],.hidden))>:nth-last-child(1_of_:not([hidden],.hidden))]:rounded-b-[calc(var(--dropdown-menu-radius)-var(--dropdown-menu-padding))]!",
				className,
			)}
			{...props}
		/>
	);
}

export {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuInput,
	DropdownMenuInputWrapper,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuPortal,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuShortcut,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
};
