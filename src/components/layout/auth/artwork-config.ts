import type { CSSProperties } from "react";
import type { RegisterStage } from "@/types/auth/form/register";

export interface AuthArtwork {
	src: string;
	alt?: string;
	objectPosition?: CSSProperties["objectPosition"];
}

// Leave empty to display the brand mark until mascot artwork is available.
const AUTH_PLACEHOLDER_IMAGE = "";

export const DEFAULT_AUTH_ARTWORK: AuthArtwork = {
	src: AUTH_PLACEHOLDER_IMAGE,
	alt: "",
};

/*
 * Replace each src independently when the mascot artwork is ready.
 * The verify artwork is shown after submission, but Verify is not a form step.
 */
export const REGISTER_ARTWORK_BY_STAGE: Record<RegisterStage, AuthArtwork> = {
	account: {
		src: AUTH_PLACEHOLDER_IMAGE,
		alt: "",
		objectPosition: "center",
	},
	profile: {
		src: AUTH_PLACEHOLDER_IMAGE,
		alt: "",
		objectPosition: "45% center",
	},
	socials: {
		src: AUTH_PLACEHOLDER_IMAGE,
		alt: "",
		objectPosition: "55% center",
	},
	verify: {
		src: AUTH_PLACEHOLDER_IMAGE,
		alt: "",
		objectPosition: "center",
	},
};
