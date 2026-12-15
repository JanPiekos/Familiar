import { cva } from "class-variance-authority";

export const buttonVariants = cva(
	"group/button inline-flex cursor-pointer shrink-0 items-center justify-center rounded-full border border-transparent! bg-clip-padding text-sm font-normal whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 not-disabled:active:not-aria-[haspopup]:[&:not(:where([data-slot=button-group]_*,[data-slot=input-group]_*,[data-slot=input-group-addon]_*,[role=tablist]_*))]:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 disabled:[&_*]:pointer-events-none aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	{
		variants: {
			variant: {
				default:
					"bg-primary text-primary-foreground hover:bg-primary/80 selection:bg-primary-foreground/12",
				outline:
					"border-border! bg-transparent hover:bg-primary/12 hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:hover:bg-input/50",
				secondary:
					"bg-secondary text-secondary-foreground hover:bg-secondary/80 selection:bg-secondary-foreground/12",
				"on-media":
					"bg-neutral-100 text-neutral-900 shadow-sm hover:bg-neutral-200 aria-expanded:bg-neutral-200 active:bg-neutral-300 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white",
				ghost:
					"hover:bg-muted focus-visible:bg-muted focus-visible:text-muted-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
				blur_light:
					"backdrop-blur-md text-primary hover:bg-primary/80 hover:text-foreground",
				blur_dark:
					"backdrop-blur-md text-primary bg-background/80 hover:bg-background/90 hover:text-primary",
				destructive:
					"bg-destructive text-destructive-foreground hover:bg-destructive/90 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
				success:
					"bg-success text-success-foreground hover:bg-success/90 focus-visible:border-success/40 focus-visible:ring-success/20 dark:bg-success/20 dark:hover:bg-success/30 dark:focus-visible:ring-success/40",
				success_ghost:
					"bg-success/12 text-success-foreground [a&]:hover:bg-success/90",
				destructive_ghost:
					"bg-destructive/12 text-destructive [a&]:hover:bg-destructive/90",
				info_ghost: "bg-info/12 text-info-foreground [a&]:hover:bg-info/90",
				warning_ghost:
					"bg-warning/12 text-warning-foreground [a&]:hover:bg-warning/90",
				link: "text-accent underline-offset-4 hover:underline mx-0! px-0!",
				link_ghost: "bg-accent/12 hover:text-foreground",
			},
			size: {
				default:
					"h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
				xs: "h-6 gap-1 px-2 text-xs in-data-[slot=button-group]:rounded-full has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5",
				sm: "h-7 gap-1 px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-full has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5",
				lg: "h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
				xl: "h-10 gap-1.5 px-3.5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
				"2xl":
					"h-11 gap-1.5 px-4.5 has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5 text-base",
				"responsive-xl":
					"h-11 gap-1.5 px-4.5 text-base has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5 xl:h-10 xl:px-3.5 xl:text-sm xl:has-data-[icon=inline-end]:pr-4 xl:has-data-[icon=inline-start]:pl-4",
				icon: "size-8",
				"icon-xs": "size-6 in-data-[slot=button-group]:rounded-full",
				"icon-sm": "size-7 in-data-[slot=button-group]:rounded-full",
				"icon-lg": "size-9",
				"icon-xl": "size-10",
				"icon-2xl": "size-12 [&_svg:not([class*='size-'])]:size-5",
			},
		},
		compoundVariants: [
			{
				size: ["xs", "icon-xs"],
				class: "[&_svg:not([class*='size-'])]:size-3",
			},
			{
				size: ["sm", "icon-sm"],
				class: "[&_svg:not([class*='size-'])]:size-3.5",
			},
			{
				size: ["xl", "icon-xl", "2xl", "responsive-xl"],
				class: "[&_svg:not([class*='size-'])]:size-4.5",
			},
		],
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	},
);
