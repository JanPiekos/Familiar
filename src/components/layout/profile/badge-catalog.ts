import { IconBug } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBug";
import { IconBrush } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBrush";
import { IconCrown } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCrown";
import { IconFlag1 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconFlag1";
import { IconHeartDonation } from "@central-icons-react/round-filled-radius-3-stroke-2/IconHeartDonation";

// Example awards for the badge mockup. Eligibility will come from the account API.
export const PROFILE_BADGE_CATALOG = {
	premium: {
		category: "membership",
		label: "Familiar +",
		description: "Helping Familiar become a home for creativity.",
		detail: "Available while your Familiar + subscription is active.",
		icon: IconCrown,
		scale: 0.4,
		centroid: [12, 12.72],
		color: "text-amber-700 dark:text-amber-300",
	},
	verified: {
		category: "membership",
		label: "Verified",
		description: "A familiar face, officially verified.",
		detail: "Your identity has been verified by Familiar.",
		color: "text-sky-700 dark:text-sky-300",
	},
	pioneer: {
		category: "community",
		label: "Beta pioneer",
		description: "Here for the very first chapter.",
		detail: "Joined Familiar during the closed beta.",
		icon: IconFlag1,
		scale: 0.45,
		centroid: [11.75, 9.51],
		color: "text-violet-700 dark:text-violet-300",
	},
	artist: {
		category: "achievements",
		label: "Founding artist",
		description: "Making this place a little more colorful.",
		detail: "One of the first artists to share work on Familiar.",
		icon: IconBrush,
		scale: 0.48,
		centroid: [12.54, 11.45],
		opticalCenter: [12.5, 11.5],
		color: "text-orange-700 dark:text-orange-300",
	},
	helper: {
		category: "community",
		label: "Kindred spirit",
		description: "A little kindness goes a long way.",
		detail: "Recognized for helping the Familiar community.",
		icon: IconHeartDonation,
		scale: 0.44,
		centroid: [12.02, 10.97],
		color: "text-emerald-700 dark:text-emerald-300",
	},
	bug: {
		category: "achievements",
		label: "Bug hunter",
		description: "Finding the little things that make a big difference.",
		detail: "Helped make Familiar better by reporting a bug.",
		icon: IconBug,
		scale: 0.46,
		centroid: [12, 12.5],
		color: "text-rose-700 dark:text-rose-300",
	},
} as const;
