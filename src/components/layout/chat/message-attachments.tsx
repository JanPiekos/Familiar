import { IconFileText } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFileText";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { TChatMessageAttachment } from "@/api/chat/chat-types";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { ImageZoom } from "@/components/ui/image-zoom";
import { Message, MessageContent } from "@/components/ui/message";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { messageBubbleCorners } from "./helpers";

type MessageAttachmentBubbleProps = {
	attachment: TChatMessageAttachment;
	index: number;
	align?: "start" | "end";
	time: ReactNode;
	isFirstInGroup: boolean;
	isLastInGroup: boolean;
};

export function MessageAttachmentBubble({
	attachment,
	index,
	align = "start",
	time,
	isFirstInGroup,
	isLastInGroup,
}: MessageAttachmentBubbleProps) {
	const { t } = useTranslation();
	const isMine = align === "end";
	const position = Number.isFinite(attachment.position)
		? attachment.position
		: index;
	const title = t("ui.attachment_value0", { value0: position + 1 });
	const {original, thumbnail, imageUrl} = attachmentSources(attachment);

	return (
		<Message
			align={align}
			className={cn(!isFirstInGroup && "pt-0.5", !isLastInGroup && "pb-0")}
		>
			<MessageContent
				className={cn(
					imageUrl ? "w-4/5 max-w-md" : "w-fit max-w-[80%]",
					isMine && "items-end",
				)}
			>
				{imageUrl ? (
					<ImageAttachmentBubble
						key={JSON.stringify([imageUrl, thumbnail])}
						corners={messageBubbleCorners(
							isMine,
							isFirstInGroup,
							isLastInGroup,
						)}
						zoomUrl={imageUrl}
						title={title}
						imageUrl={isImageUrl(thumbnail) ? thumbnail : imageUrl}
						time={time}
						isMine={isMine}
					/>
				) : (
					<Bubble align={align} variant={isMine ? "default" : "secondary"}>
						<BubbleContent className="icon-row-10 flex min-w-64 gap-3 p-3 text-sm">
							<div className="row-icon flex size-10 shrink-0 items-center justify-center rounded-xl bg-background/60 text-muted-foreground ring-1 ring-border">
								<IconFileText className="size-5" />
							</div>

							<div className="row-copy min-w-0 flex-1">
								<a
									href={original || thumbnail}
									target="_blank"
									rel="noreferrer"
									className="block truncate text-sm font-medium underline-offset-4 hover:underline"
								>
									{title}
								</a>
								<p className="text-xs text-muted-foreground">
									{t("ui.file_attachment", "File attachment")}
								</p>
							</div>

							<span
								className={cn(
									"flex shrink-0 self-end text-[11px]",
									isMine ? "text-accent-foreground" : "text-muted-foreground",
								)}
							>
								{time}
							</span>
						</BubbleContent>
					</Bubble>
				)}
			</MessageContent>
		</Message>
	);
}

type ImageAttachmentBubbleProps = {
	isMine: boolean;
	corners: string;
	zoomUrl: string;
	title: string;
	imageUrl: string;
	time: ReactNode;
};

function ImageAttachmentBubble({
	isMine,
	corners,
	zoomUrl,
	title,
	imageUrl,
	time,
}: ImageAttachmentBubbleProps) {
	const imageRef = useRef<HTMLImageElement>(null);
	const [size, setSize] = useState({ width: 0, height: 0 });
	const [quality, setQuality] = useState<"thumbnail" | "original" | "fallback">(
		"thumbnail",
	);
	const ratio = size.height ? size.width / size.height : 1;
	const hasOriginal = zoomUrl !== imageUrl;

	useEffect(() => {
		const image = imageRef.current;
		if (!image || !hasOriginal || !size.width || quality !== "thumbnail")
			return;
		function checkResolution() {
			if (
				image &&
				image.clientWidth * window.devicePixelRatio > size.width + 1
			) {
				setQuality("original");
			}
		}
		checkResolution();
		const observer = new ResizeObserver(checkResolution);
		observer.observe(image);
		window.addEventListener("resize", checkResolution);
		return () => {
			observer.disconnect();
			window.removeEventListener("resize", checkResolution);
		};
	}, [hasOriginal, quality, size.width]);

	return (
		<div
			className="w-full"
			style={{ maxWidth: `min(${28 * ratio}rem, ${70 * ratio}dvh)` }}
		>
			<ImageZoom
				src={quality === "fallback" ? imageUrl : zoomUrl}
				alt={title}
				className={cn(
					"group/image relative block w-full overflow-hidden",
					corners,
				)}
			>
				<img
					ref={imageRef}
					src={quality === "original" ? zoomUrl : imageUrl}
					alt=""
					loading="lazy"
					onLoad={({ currentTarget: image }) => {
						setSize({ width: image.naturalWidth, height: image.naturalHeight });
					}}
					onError={() => {
						if (hasOriginal && quality !== "fallback") {
							setQuality(quality === "thumbnail" ? "original" : "fallback");
						}
					}}
					className="block h-auto w-full object-contain"
				/>

				<span
					className={cn(
						"pointer-events-none absolute right-2 bottom-2 flex rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm",
						!isMine &&
							"transition-opacity lg:opacity-0 lg:group-hover/image:opacity-100 lg:group-focus-visible/image:opacity-100",
					)}
				>
					{time}
				</span>
			</ImageZoom>
		</div>
	);
}

function isImageUrl(url: string) {
	const cleanUrl = url.split(/[?#]/)[0] ?? "";

	return /\.(avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(cleanUrl);
}

function attachmentSources(attachment: TChatMessageAttachment) {
	const original = attachment.fullSizeUrl || "";
	const thumbnail = attachment.thumbnailUrl || "";
	const imageUrl = isImageUrl(original)
		? original
		: (!original || !/\.[a-z0-9]+$/i.test(original.split(/[?#]/)[0])) &&
				isImageUrl(thumbnail)
			? original || thumbnail
			: "";
	return {original, thumbnail, imageUrl};
}
