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
const paper = "#f8f9fa";
const ink = "#10151e";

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
const brand = loadImage(Buffer.from(markSvg.replace("currentColor", ink)));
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

function fitText(ctx: SKRSContext2D, text: string, width: number) {
	if (ctx.measureText(text).width <= width) return text;
	let result = "";
	for (const { segment } of graphemes.segment(text)) {
		if (ctx.measureText(result + segment + "…").width > width) break;
		result += segment;
	}
	return result + "…";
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
	const accent = /^#[\da-f]{6}$/i.test(profile.accentColor ?? "")
		? profile.accentColor!
		: "#576c91";
	ctx.fillStyle = paper;
	ctx.fillRect(0, 0, canvas.width, canvas.height);

	ctx.save();
	ctx.beginPath();
	ctx.roundRect(16, 16, 1168, 292, 32);
	ctx.clip();
	if (banner) {
		cover(ctx, banner, 16, 16, 1168, 292);
	} else {
		ctx.fillStyle = accent;
		ctx.fillRect(16, 16, 1168, 292);
		ctx.strokeStyle = "#ffffff30";
		ctx.lineWidth = 2;
		for (const radius of [160, 240, 320, 400, 480]) {
			ctx.beginPath();
			ctx.arc(940, 24, radius, 0, Math.PI * 2);
			ctx.stroke();
		}
	}
	ctx.restore();

	ctx.save();
	ctx.beginPath();
	ctx.arc(151, 312, 96, 0, Math.PI * 2);
	ctx.fillStyle = paper;
	ctx.fill();
	ctx.beginPath();
	ctx.arc(151, 312, 87, 0, Math.PI * 2);
	ctx.clip();
	ctx.fillStyle = "#e3e7ed";
	ctx.fillRect(64, 225, 174, 174);
	if (portrait) {
		cover(ctx, portrait, 64, 225, 174, 174);
	} else {
		ctx.font = '82px "Card Bold", "Card Emoji", sans-serif';
		ctx.fillStyle = ink;
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText(
			[...graphemes.segment(profile.username)][0]?.segment.toUpperCase() ?? "?",
			151,
			312,
		);
	}
	ctx.restore();

	ctx.fillStyle = ink;
	ctx.font = '76px "Card Bold", "Card Emoji", sans-serif';
	ctx.fillText(fitText(ctx, name, 1072), 64, 493);
	ctx.fillStyle = "#566170";
	ctx.font = '38px "Card Regular", sans-serif';
	ctx.fillText(fitText(ctx, "@" + profile.username, 800), 66, 562);
	ctx.font = '34px "Card Bold", sans-serif';
	ctx.fillStyle = ink;
	const brandX = 1136 - ctx.measureText("Familiar").width;
	ctx.drawImage(mark, brandX - 44, 526, 32, 44);
	ctx.fillText("Familiar", brandX, 560);
	return canvas.encode("png");
}
