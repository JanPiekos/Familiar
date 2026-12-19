import {
	createCanvas,
	GlobalFonts,
	loadImage,
	type Image,
	type SKRSContext2D,
} from "@napi-rs/canvas";
import boldFont from "../../public/assets/fonts/OpenRunde-Bold.woff?inline";
import regularFont from "../../public/assets/fonts/OpenRunde-Regular.woff?inline";
import emojiFont from "../../public/assets/twemoji/twemoji-1.1.1.woff2?inline";
import markSvg from "../../public/assets/brand/familiar-mark.svg?raw";
import type { TUserResponse } from "@/types/user";
import { readPublicProfileImage } from "./avatar-favicon.server";

type CardProfile = Pick<
	TUserResponse,
	"displayName" | "username" | "accentColor" | "avatarPath" | "coverPath"
>;
const backdrop = "#101a48";
const avatarRadius = 228;
const avatarSize = avatarRadius * 2;

for (const [family, font] of [
	["Card Bold", boldFont],
	["Card Regular", regularFont],
	["Card Emoji", emojiFont],
]) {
	GlobalFonts.register(
		Buffer.from(font.slice(font.indexOf(",") + 1), "base64"),
		family,
	);
}
const brand = loadImage(
	Buffer.from(markSvg.replace("currentColor", "#ffffff")),
);
const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

async function loadPhoto(path: string | null) {
	if (!path) return null;
	try {
		const { bytes } = await readPublicProfileImage(path);
		return await loadImage(bytes);
	} catch {
		return null;
	}
}

function cover(
	ctx: SKRSContext2D,
	image: Image,
	x: number,
	y: number,
	width: number,
	height: number,
) {
	const scale = Math.max(width / image.width, height / image.height);
	const w = width / scale,
		h = height / scale;
	ctx.drawImage(
		image,
		(image.width - w) / 2,
		(image.height - h) / 2,
		w,
		h,
		x,
		y,
		width,
		height,
	);
}

function fitText(
	ctx: SKRSContext2D,
	text: string,
	family: "Card Bold" | "Card Regular",
	size: number,
	minSize: number,
) {
	const width = 540;
	const fonts = `"${family}", "Card Emoji", sans-serif`;
	ctx.font = `${size}px ${fonts}`;
	const measured = ctx.measureText(text).width;
	if (measured <= width) return text;
	ctx.font = `${Math.max(minSize, Math.floor((size * width) / measured))}px ${fonts}`;
	if (ctx.measureText(text).width <= width) return text;
	let result = "";
	for (const { segment } of graphemes.segment(text)) {
		if (ctx.measureText(`${result}${segment}…`).width > width) break;
		result += segment;
	}
	return `${result}…`;
}

export async function renderProfileCard(profile: CardProfile) {
	const [banner, portrait, mark] = await Promise.all([
		loadPhoto(profile.coverPath),
		loadPhoto(profile.avatarPath),
		brand,
	]);
	const canvas = createCanvas(1200, 630);
	const ctx = canvas.getContext("2d");
	const name = profile.displayName?.trim() || profile.username;
	const accent =
		profile.accentColor && /^#[\da-f]{6}$/i.test(profile.accentColor)
			? profile.accentColor
			: "#576c91";
	ctx.fillStyle = accent;
	ctx.fillRect(0, 0, canvas.width, canvas.height);
	if (banner) {
		// Bleed the cover past the canvas so the blur reaches every edge.
		ctx.save();
		ctx.filter = "blur(42px) saturate(135%)";
		cover(ctx, banner, -100, -100, canvas.width + 200, canvas.height + 200);
		ctx.restore();
	}
	const shade = ctx.createLinearGradient(0, 0, canvas.width, 120);
	shade.addColorStop(0, backdrop);
	shade.addColorStop(0.5, `${backdrop}ab`);
	shade.addColorStop(1, `${backdrop}22`);
	ctx.fillStyle = shade;
	ctx.fillRect(0, 0, canvas.width, canvas.height);

	ctx.save();
	ctx.translate(canvas.width - 75 - avatarRadius, canvas.height / 2);
	ctx.save();
	ctx.beginPath();
	ctx.arc(0, 0, avatarRadius + 10, 0, Math.PI * 2);
	ctx.fillStyle = "#ffffff";
	ctx.shadowBlur = 52;
	ctx.shadowColor = "#10143755";
	ctx.shadowOffsetY = 12;
	ctx.fill();
	ctx.restore();
	ctx.beginPath();
	ctx.arc(0, 0, avatarRadius, 0, Math.PI * 2);
	ctx.clip();
	ctx.fillStyle = "#e3e7ed";
	ctx.fillRect(-avatarRadius, -avatarRadius, avatarSize, avatarSize);
	if (portrait) {
		cover(ctx, portrait, -avatarRadius, -avatarRadius, avatarSize, avatarSize);
	} else {
		ctx.font = '208px "Card Bold", "Card Emoji", sans-serif';
		ctx.fillStyle = backdrop;
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText(
			[...graphemes.segment(profile.username)][0]?.segment.toUpperCase() ?? "?",
			0,
			0,
		);
	}
	ctx.restore();

	ctx.fillStyle = "#ffffff";
	ctx.drawImage(mark, 75, 60, 41, 56);
	ctx.font = '38px "Card Bold", sans-serif';
	ctx.fillText("Familiar", 128, 102);
	ctx.fillText(fitText(ctx, name, "Card Bold", 108, 58), 72, 320);
	ctx.fillStyle = "#e8ebff";
	ctx.fillText(
		fitText(ctx, `@${profile.username}`, "Card Regular", 62, 36),
		76,
		415,
	);
	return canvas.encode("png");
}
