import { getOriginal } from "@/api/media/preview";
import { Dialog as DialogPrimitive } from "radix-ui";
import {
	type CSSProperties,
	type ReactNode,
	useCallback,
	useEffect,
	useEffectEvent,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import {
	Dialog,
	DialogOverlay,
	DialogPortal,
	DialogTitle,
	DialogTrigger,
} from "./dialog";
import "./image-zoom.css";

function measureFrame(
	button: HTMLButtonElement,
	circle: boolean,
	loadedImage?: HTMLImageElement,
) {
	const image = button.querySelector("img");
	const intrinsicImage = loadedImage?.naturalWidth ? loadedImage : image;
	const bounds = (circle ? button : (image ?? button)).getBoundingClientRect();
	let { x, y, width, height } = bounds;
	const ratio = circle
		? 1
		: intrinsicImage?.naturalWidth && intrinsicImage.naturalHeight
			? intrinsicImage.naturalWidth / intrinsicImage.naturalHeight
			: Math.max(1, width) / Math.max(1, height);
	// An object-contain image's element includes the surrounding letterbox space.
	if (image && getComputedStyle(image).objectFit === "contain") {
		const fittedWidth = Math.min(width, height * ratio);
		const fittedHeight = fittedWidth / ratio;
		x += (width - fittedWidth) / 2;
		y += (height - fittedHeight) / 2;
		width = fittedWidth;
		height = fittedHeight;
	}
	const targetWidth = Math.max(
		1,
		Math.min(
			window.innerWidth - 32,
			Math.max(1, window.innerHeight - 112) * ratio,
			circle ? 512 : Infinity,
		),
	);
	const targetHeight = targetWidth / ratio;
	return {
		ratio,
		style: {
			"--zoom-translate-x": `${x + width / 2 - window.innerWidth / 2}px`,
			"--zoom-translate-y": `${y + height / 2 - window.innerHeight / 2}px`,
			// Uniform scaling keeps cropped covers from stretching as they open.
			"--zoom-scale": Math.max(
				0.001,
				Math.min(width / targetWidth, height / targetHeight),
			),
			"--zoom-x": `${(window.innerWidth - targetWidth) / 2}px`,
			"--zoom-y": `${(window.innerHeight - targetHeight) / 2}px`,
			"--zoom-width": `${targetWidth}px`,
			"--zoom-height": `${targetHeight}px`,
			"--zoom-radius": circle ? "50%" : "0px",
		} as CSSProperties,
	};
}

type Offset = { x: number; y: number };

const panSteps = new Map<string, Offset>([
	["ArrowLeft", { x: 0.1, y: 0 }],
	["ArrowRight", { x: -0.1, y: 0 }],
	["ArrowUp", { x: 0, y: 0.1 }],
	["ArrowDown", { x: 0, y: -0.1 }],
]);

// At 2×, each side has half a frame to pan through. Fractions keep the
// focal point stable on resize and when a higher resolution image loads.
function boundedOffset(x: number, y: number): Offset {
	return {
		x: Math.max(-0.5, Math.min(0.5, x)),
		y: Math.max(-0.5, Math.min(0.5, y)),
	};
}

function ZoomableMedia({
	children,
	circle,
	failed,
}: {
	children: ReactNode;
	circle: boolean;
	failed: boolean;
}) {
	const { t } = useTranslation();
	const [offset, setOffset] = useState<Offset | null>(null);
	const [panning, setPanning] = useState(false);
	const drag = useRef<{
		id: number;
		start: Offset;
		offset: Offset;
		width: number;
		height: number;
	} | null>(null);
	const moved = useRef(false);

	function endDrag() {
		drag.current = null;
		setPanning(false);
	}

	return (
		<button
			type="button"
			disabled={failed}
			aria-label={t(offset ? "ui.image_zoom.fit" : "ui.image_zoom.zoom_in")}
			aria-description={offset ? t("ui.image_zoom.pan") : undefined}
			className={cn(
				"image-zoom-media flex size-full touch-none items-center justify-center overflow-hidden rounded-[inherit] border-0 p-0 select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white",
				circle && "bg-background",
				failed
					? "cursor-default"
					: panning
						? "cursor-grabbing"
						: offset
							? "cursor-zoom-out"
							: "cursor-zoom-in",
			)}
			onClick={(event) => {
				if (event.detail && moved.current) return;
				if (offset) return setOffset(null);
				const rect = event.currentTarget.getBoundingClientRect();
				setOffset(
					event.detail && rect.width && rect.height
						? boundedOffset(
								0.5 - (event.clientX - rect.left) / rect.width,
								0.5 - (event.clientY - rect.top) / rect.height,
							)
						: { x: 0, y: 0 },
				);
			}}
			onPointerDown={(event) => {
				if (!event.isPrimary || event.button !== 0) return;
				moved.current = false;
				if (!offset) return;
				const { width, height } = event.currentTarget.getBoundingClientRect();
				event.currentTarget.setPointerCapture(event.pointerId);
				drag.current = {
					id: event.pointerId,
					start: { x: event.clientX, y: event.clientY },
					offset,
					width,
					height,
				};
			}}
			onPointerMove={(event) => {
				const current = drag.current;
				if (!current || current.id !== event.pointerId) return;
				const dx = event.clientX - current.start.x;
				const dy = event.clientY - current.start.y;
				if (!moved.current && Math.hypot(dx, dy) < 5) return;
				moved.current = true;
				setPanning(true);
				setOffset(
					boundedOffset(
						current.offset.x + dx / current.width,
						current.offset.y + dy / current.height,
					),
				);
			}}
			onLostPointerCapture={endDrag}
			onKeyDown={(event) => {
				const step = panSteps.get(event.key);
				if (!offset || !step) return;
				event.preventDefault();
				event.stopPropagation();
				setOffset(boundedOffset(offset.x + step.x, offset.y + step.y));
			}}
		>
			<span
				className={cn(
					"block size-full",
					!panning &&
						"motion-safe:transition-transform motion-safe:duration-200",
				)}
				style={{
					transform: offset
						? `translate(${offset.x * 100}%, ${offset.y * 100}%) scale(2)`
						: undefined,
				}}
			>
				{children}
			</span>
		</button>
	);
}

/** Enlarges the displayed image from its actual on-screen frame and back. */
export function ImageZoom({
	src,
	originalId,
	alt,
	children,
	className,
	circle = false,
}: {
	src?: string | null;
	originalId?: string;
	alt: string;
	children: ReactNode;
	className?: string;
	circle?: boolean;
}) {
	const { t } = useTranslation();
	const trigger = useRef<HTMLButtonElement>(null);
	const enlargedImage = useRef<HTMLImageElement>(null);
	const [open, setOpen] = useState(false);
	const [failed, setFailed] = useState(false);
	const [original, setOriginal] = useState<{ id: string; url: string }>();
	useEffect(() => {
		if (!open || !originalId) return;
		let cancelled = false;
		void getOriginal(originalId)
			.then((url) => {
				if (!url || cancelled) return;
				const image = new Image();
				image.onload = () => {
					if (!cancelled) {
						setFailed(false);
						setOriginal({ id: originalId, url });
					}
				};
				image.src = url;
			})
			.catch(() => {
				/* The current image is still available if the original is private. */
			});
		return () => {
			cancelled = true;
		};
	}, [open, originalId]);
	const full =
		originalId && original?.id === originalId ? original.url : undefined;
	const [frame, setFrame] = useState<CSSProperties>();
	const frameRatio = useRef(0);
	const updateFrame = useCallback(
		(loadedImage?: HTMLImageElement) => {
			if (!trigger.current) return;
			const nextFrame = measureFrame(
				trigger.current,
				circle,
				loadedImage ?? enlargedImage.current ?? undefined,
			);
			frameRatio.current = nextFrame.ratio;
			setFrame(nextFrame.style);
		},
		[circle],
	);
	const onOpenChange = (next: boolean) => {
		updateFrame();
		if (next) setFailed(false);
		setOpen(next);
	};
	const resizeFrame = useEffectEvent(() => updateFrame());
	useEffect(() => {
		if (!open) return;
		let pendingFrame = 0;
		const resize = () => {
			if (pendingFrame) return;
			pendingFrame = requestAnimationFrame(() => {
				pendingFrame = 0;
				resizeFrame();
			});
		};
		window.addEventListener("resize", resize);
		return () => {
			window.removeEventListener("resize", resize);
			cancelAnimationFrame(pendingFrame);
		};
	}, [open]);

	if (!src) return <>{children}</>;
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogTrigger asChild>
				<button
					ref={trigger}
					type="button"
					aria-label={t("ui.image_zoom.open", { image: alt })}
					onDragStart={(event) => event.preventDefault()}
					className={cn(
						"image-zoom-trigger inline-flex cursor-zoom-in border-0 p-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring [&_img]:cursor-zoom-in",
						circle && "rounded-full",
						className,
					)}
				>
					{children}
				</button>
			</DialogTrigger>
			<DialogPortal>
				<DialogOverlay
					data-image-zoom-overlay=""
					className="z-90 cursor-zoom-out bg-black/85 transition-opacity duration-200 motion-reduce:animate-none"
				/>
				<DialogPrimitive.Content
					data-slot="dialog-content"
					data-image-zoom=""
					aria-describedby={undefined}
					className="image-zoom-content fixed z-100 outline-none"
					style={frame}
					onClick={(event) => event.stopPropagation()}
				>
					<DialogTitle className="sr-only">{alt}</DialogTitle>
					<DialogPrimitive.Close asChild>
						<Button
							type="button"
							variant="ghost"
							size="icon-xl"
							aria-label={t("ui.close")}
							className="image-zoom-close fixed top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] z-10 size-11 bg-black/60 text-white hover:bg-white/15 hover:text-white lg:size-10"
						>
							<IconCrossMedium aria-hidden="true" />
						</Button>
					</DialogPrimitive.Close>
					<ZoomableMedia key={src} circle={circle} failed={failed}>
						{failed ? (
							<span
								role="alert"
								className={cn(
									"flex size-full items-center justify-center px-6",
									circle ? "text-foreground" : "text-white",
								)}
							>
								{t("ui.image_zoom.unavailable")}
							</span>
						) : (
							<img
								ref={enlargedImage}
								src={full || src}
								alt={alt}
								decoding="async"
								draggable={false}
								className="block size-full object-cover"
								onLoad={(event) => {
									const image = event.currentTarget;
									const ratio = circle
										? 1
										: image.naturalWidth / image.naturalHeight;
									if (ratio > 0 && Math.abs(ratio - frameRatio.current) > 0.001)
										updateFrame(image);
								}}
								onError={() =>
									full ? setOriginal(undefined) : setFailed(true)
								}
							/>
						)}
					</ZoomableMedia>
				</DialogPrimitive.Content>
			</DialogPortal>
		</Dialog>
	);
}
