import { buttonVariants } from "@/components/ui/button-variants";
import type { ComponentType } from "react";
import type { CompanyIconId } from "./company-icon";

import type { VariantProps } from "class-variance-authority";

export interface LifelineMentor {
	name: string;
	role?: string;
	color?: string;
	photo?: string;
}

export interface LifelineMetPerson {
	name: string;
	photo?: string;
}

export interface LifelineCompany {
	id: CompanyIconId;
	name: string;
}

type ButtonVariant = NonNullable<
	VariantProps<typeof buttonVariants>["variant"]
>;

// TODO: add segment button type
export type LifelineEventSegment =
	| { type: "text"; value: string }
	| { type: "link"; value: string; href: string }
	| {
			type: "button";
			variant?: ButtonVariant;
			className?: string;
			value: string;
			action: () => void;
	  };

export interface LifelineEventImage {
	src: string;
	alt: string;
	/** Optional mp4/webm — hover shows this (muted, looping) with src as fallback. */
	video?: string;
}

/**
 * An always-visible photo/video card that floats over the timeline,
 * anchored to its marker's position and scrolling with the track —
 * scattered, tilted, and draggable, like photos loose in a notebook.
 */
export interface LifelinePhoto extends LifelineEventImage {
	/** 0..1 across the marker's slot; defaults to a seeded scatter. */
	x?: number;
	/** Pixels below the rail; defaults to a seeded scatter. */
	y?: number;
	/** Degrees; defaults to a seeded tilt. */
	rotate?: number;
	/** Card width in pixels. Default 180. */
	width?: number;
}

export type LifelineEventEffect =
	| "fireworks"
	| "fireworks-argentina"
	| "confetti";

/**
 * Object form lets an event carry a cursor-following hover image
 * and/or a click-triggered easter egg effect.
 */
export interface LifelineEventObject {
	text: string | LifelineEventSegment[];
	image?: LifelineEventImage;
	effect?: LifelineEventEffect;
}

export type LifelineEvent =
	| string
	| LifelineEventSegment[]
	| LifelineEventObject;

/**
 * A marker badge rendered from a React SVG component.
 *
 * Example:
 * {
 *   icon: ArrowRightIcon,
 *   label: "Messaging",
 * }
 */
export interface LifelineBadge {
	icon: ComponentType<{ className?: string }>;
	label: string;
	/** Optional wrapper size, useful for wide wordmarks. */
	sizeClassName?: string;
}

export interface LifelineMarker {
	id: string;
	/** Position on the numeric axis — a year, or any sequential unit (e.g. tournament day). */
	year: number;
	/** Shown above the label; defaults to year - birthYear. Strings allowed for round tags etc. */
	age?: number | string;
	/** Shown in place of the raw year — e.g. "Jun 16" on a day-based timeline. */
	label?: string;
	events: LifelineEvent[];
	/** Small emblems (team shields etc.) rendered above the events. */
	badges?: LifelineBadge[];
	/** Floating media cards anchored to this marker's stretch of the timeline. */
	photos?: LifelinePhoto[];
	companies?: LifelineCompany[];
	mentors?: LifelineMentor[];
	met?: LifelineMetPerson[];
}

/**
 * A legend entry maps one of the two people slots to a subject-appropriate
 * label — "Mentors" for a person, "Presidents" for a nation.
 */
export interface LifelineLegendItem {
	type: "mentor" | "met";
	label: string;
}

/**
 * How the timeline relates to the page around it.
 *
 * - `"page"` — the Lifeline *is* the page. It owns the wheel and the
 *   arrow keys, and nothing scrolls behind it.
 * - `"embed"` — the Lifeline is one module in a scrolling page. Wheel
 *   over it scrubs the rail, and at either end of the rail the wheel is
 *   handed back so the page carries on scrolling.
 * - `"auto"` — measured at runtime: page mode only when the timeline
 *   covers most of the viewport *and* there is nothing behind it left to
 *   scroll. Anything else is treated as embedded.
 */
export type LifelineMode = "auto" | "page" | "embed";

export interface LifelineProps {
	markers: LifelineMarker[];
	birthYear: number;
	className?: string;
	title?: string;
	mode?: LifelineMode;
}
