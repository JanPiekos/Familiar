import type { TFunction } from "i18next";
import type { TUserResponse } from "@/types/user";
import { ApiFetchError } from "./fetch";
export function apiProblem(error: ApiFetchError) {
	try {
		return JSON.parse(error.body) || {};
	} catch {
		return {};
	}
}
function pixels(value: unknown) {
	return typeof value === "number" && Number.isSafeInteger(value) && value > 0
		? value
		: undefined;
}

function imageLimits(cover: boolean, limits?: Record<string, unknown>) {
	const shortEdge = pixels(limits?.minShortEdgePx ?? limits?.minShortEdge);
	return {
		minWidth:
			pixels(limits?.minWidthPx ?? limits?.minWidth) ?? shortEdge ?? 512,
		minHeight:
			pixels(limits?.minHeightPx ?? limits?.minHeight) ??
			shortEdge ??
			(cover ? 128 : 512),
		maxEdge: pixels(limits?.maxLongEdgePx ?? limits?.maxLongEdge) ?? 4096,
	};
}

class ImageSizeError extends Error {
	constructor(
		readonly width: number,
		readonly height: number,
		readonly cover: boolean,
	) {
		super("Image dimensions out of range");
	}
}

export async function checkImageSize(src: string, cover = false) {
	if (
		typeof Image === "undefined" ||
		typeof Image.prototype.decode !== "function"
	)
		return;
	const image = new Image();
	image.src = src;
	try {
		await image.decode();
	} catch {
		return;
	} // The server checks formats the browser cannot decode.
	const { naturalWidth: width, naturalHeight: height } = image;
	const { minWidth, minHeight, maxEdge } = imageLimits(cover);
	if (
		width < minWidth ||
		height < minHeight ||
		Math.max(width, height) > maxEdge
	)
		throw new ImageSizeError(width, height, cover);
}

export type MediaIssue = { title: string; description?: string };

function sizeIssue(
	t: TFunction,
	width: number | undefined,
	height: number | undefined,
	{ minWidth, minHeight, maxEdge }: ReturnType<typeof imageLimits>,
): MediaIssue {
	const minimum = `${minWidth} × ${minHeight}`;
	const maximum = `${maxEdge} × ${maxEdge}`;
	const range = t("community.imageSize.range", { minimum, maximum });
	if (!width || !height)
		return { title: t("community.imageSize.check"), description: range };

	const size = `${width} × ${height}`;
	const invalidWidth = width < minWidth || width > maxEdge;
	const invalidHeight = height < minHeight || height > maxEdge;
	if (invalidWidth !== invalidHeight) {
		const actual = invalidHeight ? height : width;
		const min = invalidHeight ? minHeight : minWidth;
		const increase = actual < min;
		const limit = increase ? min : maxEdge;
		const amount = Math.abs(limit - actual);

		if (increase)
			return {
				title: invalidHeight
					? t("community.imageSize.increaseHeight", { amount })
					: t("community.imageSize.increaseWidth", { amount }),
				description: invalidHeight
					? t("community.imageSize.minHeight", { size, limit })
					: t("community.imageSize.minWidth", { size, limit }),
			};
		return {
			title: invalidHeight
				? t("community.imageSize.reduceHeight", { amount })
				: t("community.imageSize.reduceWidth", { amount }),
			description: invalidHeight
				? t("community.imageSize.maxHeight", { size, limit })
				: t("community.imageSize.maxWidth", { size, limit }),
		};
	}
	if (width < minWidth && height < minHeight)
		return {
			title: t("community.imageSize.tooSmall"),
			description: t("community.imageSize.minimum", { size, limit: minimum }),
		};
	if (width > maxEdge && height > maxEdge)
		return {
			title: t("community.imageSize.tooLarge"),
			description: t("community.imageSize.maximum", { size, limit: maximum }),
		};
	return {
		title: t("community.imageSize.check"),
		description: `${size} px · ${range}`,
	};
}

export function mediaIssue(
	error: unknown,
	t: TFunction,
): MediaIssue | undefined {
	if (error instanceof ImageSizeError)
		return sizeIssue(t, error.width, error.height, imageLimits(error.cover));
	if (!(error instanceof ApiFetchError)) return;
	const issue = apiProblem(error);
	switch (issue.code ?? issue.errorCode ?? issue.error) {
		case "ANIMATED_MEDIA_NOT_AVAILABLE":
			return { title: t("community.animated") };
		case "ANIMATED_MEDIA_REQUIRES_PLUS":
			return { title: t("community.plus") };
		case "MEDIA_DIMENSIONS_OUT_OF_RANGE": {
			const cover = String(issue.context).toLowerCase().includes("cover");
			return sizeIssue(
				t,
				pixels(issue.detected?.width ?? issue.detected?.widthPx),
				pixels(issue.detected?.height ?? issue.detected?.heightPx),
				imageLimits(cover, issue.limits),
			);
		}
	}
}

export function mediaError(error: unknown, t: TFunction) {
	const issue = mediaIssue(error, t);
	return issue?.description
		? `${issue.title}. ${issue.description}`
		: issue?.title;
}

export class UsernameSaveError extends Error {
	constructor(
		cause: unknown,
		readonly savedProfile: TUserResponse | null,
	) {
		super("Username change failed", { cause });
	}
}
export function usernameErrorMessage(
	error: unknown,
	t: TFunction,
	locale: string,
) {
	if (error instanceof ApiFetchError) {
		if (error.status === 409) return t("community.taken");
		if (error.status === 400) return t("community.nameRules");
		if (error.status === 429) {
			const date = new Date(apiProblem(error).nextAllowedAt);
			if (Number.isFinite(date.getTime()))
				return t("community.cooldown", { time: date.toLocaleString(locale) });
		}
	}
	return t("community.renameFailed");
}
export function profileError(error: unknown, t: TFunction) {
	return (
		mediaError(error, t) ??
		(error instanceof ApiFetchError
			? error.status === 400
				? t("community.invalid")
				: t("community.failed")
			: error instanceof Error
				? error.message
				: t("community.failed"))
	);
}
