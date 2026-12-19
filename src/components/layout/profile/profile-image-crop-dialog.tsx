import { IconRotate360Left } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconRotate360Left";
import { IconArrowRotateClockwise } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowRotateClockwise";
import { IconArrowRotateCounterClockwise } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowRotateCounterClockwise";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconLoadingCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconLoadingCircle";
import { IconLoadingCircle as IconLoadingCircleFilled } from "@central-icons-react/round-filled-radius-3-stroke-2/IconLoadingCircle";
import { IconMinusLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMinusLarge";
import { IconPhone } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPhone";
import { IconPlusLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlusLarge";
import { IconStudioDisplay } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconStudioDisplay";
import { IconTablet } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTablet";
import { useEffect, useId, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import "react-easy-crop/react-easy-crop.css";
import { IconCheckmark1 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCheckmark1";
import { getReadableTextColor } from "@/lib/colors";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import {
	AVATAR_IMAGE_SIZE,
	COVER_GUIDES,
	COVER_IMAGE_ASPECT,
	COVER_IMAGE_SIZE,
	type CropArea,
	type CroppedProfileImage,
	coverGuideBounds,
	cropProfileImage,
	isAnimatedImage,
	type ProfileImageKind,
	readImageFile,
} from "@/lib/image-crop";

type Request = {
	file: File;
	kind: ProfileImageKind;
	apply: (image: CroppedProfileImage) => void;
	id: number;
};

export function ProfileImageSizeHint({ kind }: { kind?: ProfileImageKind }) {
	const { t } = useTranslation();
	return (
		<>
			{kind !== "avatar" && (
				<span>{t("image_crop.cover_size_hint", COVER_IMAGE_SIZE)}</span>
			)}
			{kind !== "cover" && (
				<span>
					{t("image_crop.avatar_size_hint", { size: AVATAR_IMAGE_SIZE })}
				</span>
			)}
		</>
	);
}

export function useProfileImageCrop() {
	const [request, setRequest] = useState<Request | null>(null);
	const id = useRef(0);
	return {
		requestCrop: (
			file: File,
			kind: ProfileImageKind,
			apply: Request["apply"],
		) => setRequest({ file, kind, apply, id: ++id.current }),
		cropDialog: request && (
			<ProfileImageCropDialog
				key={request.id}
				file={request.file}
				kind={request.kind}
				onCancel={() => setRequest(null)}
				onApply={(image) => {
					request.apply(image);
					setRequest(null);
				}}
			/>
		),
	};
}

export function ProfileImageCropDialog({
	file,
	kind,
	onCancel,
	onApply,
}: {
	file: File;
	kind: ProfileImageKind;
	onCancel: () => void;
	onApply: (image: CroppedProfileImage) => void;
}) {
	const { t } = useTranslation();
	const helpId = useId();
	const [source, setSource] = useState("");
	const [crop, setCrop] = useState({ x: 0, y: 0 });
	const [zoom, setZoom] = useState(1);
	const [rotation, setRotation] = useState(0);
	const [cropSize, setCropSize] = useState({ width: 0, height: 0 });
	const [activeGuide, setActiveGuide] = useState<GuideId | null>("mobile");
	const [ready, setReady] = useState(false);
	const [animated, setAnimated] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const pending = useRef(false);
	const area = useRef<CropArea | null>(null);

	useEffect(() => {
		const url = URL.createObjectURL(file);
		let active = true;
		setSource(url);
		void isAnimatedImage(file)
			.then((value) => {
				if (active) setAnimated(value);
			})
			.catch(() => {});
		return () => {
			active = false;
			URL.revokeObjectURL(url);
		};
	}, [file]);

	async function apply(original = false) {
		if (pending.current || !ready || (!original && !area.current)) return;
		pending.current = true;
		setBusy(true);
		setError("");
		try {
			const image = original
				? { file, dataUrl: await readImageFile(file) }
				: await cropProfileImage(
						source,
						area.current as CropArea,
						rotation,
						kind,
						file.name,
					);
			onApply(image);
		} catch {
			setError(t("image_crop.failed"));
		} finally {
			pending.current = false;
			setBusy(false);
		}
	}

	function reset() {
		setCrop({ x: 0, y: 0 });
		setZoom(1);
		setRotation(0);
	}
	const disabled = busy || !ready;
	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open && !pending.current) onCancel();
			}}
		>
			<DialogContent
				showCloseButton={false}
				className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 data-[state=open]:zoom-in-100 data-[state=closed]:zoom-out-100 sm:max-w-3xl max-sm:top-0 max-sm:left-0 max-sm:h-dvh max-sm:max-h-none max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none max-sm:border-0"
				onEscapeKeyDown={(event) => {
					if (pending.current) event.preventDefault();
				}}
				onInteractOutside={(event) => {
					if (pending.current) event.preventDefault();
				}}
			>
				<header className="flex shrink-0 items-center gap-3 border-b px-5 py-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
					<div className="min-w-0 flex-1">
						<DialogTitle className="text-lg leading-6 text-foreground dark:text-zinc-100">
							{t(
								kind === "avatar"
									? "image_crop.avatar_title"
									: "image_crop.cover_title",
							)}
						</DialogTitle>
						<DialogDescription className="mt-0.5">
							<ProfileImageSizeHint kind={kind} />
						</DialogDescription>
					</div>
					<Button
						type="button"
						size="icon-lg"
						variant="ghost"
						className="size-10 lg:size-9"
						aria-label={t("image_crop.close")}
						disabled={busy}
						onClick={onCancel}
					>
						<IconCrossMedium />
					</Button>
				</header>
				<div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain bg-muted/25">
					{kind === "cover" && (
						<CropGuidePicker
							activeGuide={activeGuide}
							setActiveGuide={setActiveGuide}
							disabled={disabled}
						/>
					)}
					<div
						className="relative min-h-64 flex-1 sm:h-[min(48dvh,24rem)] sm:flex-none"
						aria-busy={!ready}
					>
						<div className="absolute inset-5 sm:inset-10">
							{source && (
								<Cropper
									image={source}
									crop={crop}
									zoom={zoom}
									rotation={rotation}
									aspect={kind === "avatar" ? 1 : COVER_IMAGE_ASPECT}
									cropShape={kind === "avatar" ? "round" : "rect"}
									showGrid={false}
									maxZoom={4}
									keyboardStep={4}
									disableAutomaticStylesInjection
									onCropChange={(position) => {
										if (!pending.current) setCrop(position);
									}}
									onZoomChange={(value) => {
										if (!pending.current) setZoom(value);
									}}
									onCropSizeChange={setCropSize}
									onCropAreaChange={(_, pixels) => {
										area.current = pixels;
									}}
									onMediaLoaded={() => setReady(true)}
									onTouchRequest={() => !pending.current}
									onWheelRequest={() => !pending.current}
									cropperProps={{
										role: "region",
										"aria-label": t("image_crop.position"),
										"aria-describedby": helpId,
									}}
									mediaProps={{
										alt: t("image_crop.image_alt"),
										onError: () => {
											setReady(false);
											setError(t("image_crop.load_failed"));
										},
									}}
									style={{
										containerStyle: { background: "transparent" },
										cropAreaStyle: {
											border: "2px solid rgb(255 255 255 / 90%)",
											boxShadow:
												"0 0 0 9999em color-mix(in srgb, var(--card) 78%, transparent)",
										},
									}}
								/>
							)}
							{kind === "cover" && ready && activeGuide && (
								<CropGuide activeGuide={activeGuide} cropSize={cropSize} />
							)}
						</div>
						{!ready && !error && (
							<div
								className="pointer-events-none absolute inset-0 flex items-center justify-center"
								role="status"
								aria-label={t("image_crop.loading")}
							>
								<IconLoadingCircle className="size-6 animate-spin" />
							</div>
						)}
					</div>
					<div className="shrink-0 space-y-3 px-4 pb-5 sm:px-6">
						<CropTools
							zoom={zoom}
							disabled={disabled}
							setZoom={setZoom}
							reset={reset}
							rotate={() => {
								setRotation((rotation + 90) % 360);
								setCrop({ x: 0, y: 0 });
							}}
						/>
						<p
							id={helpId}
							className="mx-auto max-w-md text-center text-xs leading-5 text-muted-foreground"
						>
							{t("image_crop.position_help")}
						</p>
						{kind === "cover" && (
							<p className="text-center text-xs leading-5 text-muted-foreground">
								{t("image_crop.guide_help")}
							</p>
						)}
						{animated && (
							<div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted p-3 text-sm">
								<span>{t("image_crop.animation")}</span>
								<Button
									type="button"
									size="lg"
									variant="outline"
									disabled={disabled}
									onClick={() => void apply(true)}
								>
									<IconRotate360Left aria-hidden="true" />
									{t("image_crop.original")}
								</Button>
							</div>
						)}
						{error && (
							<p role="alert" className="text-sm text-destructive">
								{error}
							</p>
						)}
					</div>
				</div>
				<CropFooter {...{ busy, disabled, onCancel, apply }} />
			</DialogContent>
		</Dialog>
	);
}

type GuideId = (typeof COVER_GUIDES)[number]["id"];

function CropGuidePicker({
	activeGuide,
	setActiveGuide,
	disabled,
}: {
	activeGuide: GuideId | null;
	setActiveGuide: (guide: GuideId | null) => void;
	disabled: boolean;
}) {
	const { t } = useTranslation();
	return (
		<div className="flex shrink-0 justify-center px-3 pt-5">
			<fieldset
				data-slot="button-group"
				aria-label={t("image_crop.guides")}
				className="inline-flex min-w-0 gap-1 rounded-full border bg-card p-1 shadow-xs"
			>
				{COVER_GUIDES.map((guide) => {
					const Icon =
						guide.id === "desktop"
							? IconStudioDisplay
							: guide.id === "tablet"
								? IconTablet
								: IconPhone;
					return (
						<Button
							key={guide.id}
							type="button"
							variant={activeGuide === guide.id ? "secondary" : "ghost"}
							size="lg"
							className="h-10 gap-1.5 px-3 lg:h-9"
							aria-pressed={activeGuide === guide.id}
							disabled={disabled}
							onClick={() =>
								setActiveGuide(activeGuide === guide.id ? null : guide.id)
							}
						>
							<Icon className="size-4 max-[360px]:hidden" />
							{t(`image_crop.${guide.id}`)}
						</Button>
					);
				})}
			</fieldset>
		</div>
	);
}

function CropGuide({
	activeGuide,
	cropSize,
}: {
	activeGuide: GuideId;
	cropSize: { width: number; height: number };
}) {
	const { t } = useTranslation();
	const guide = COVER_GUIDES.find(({ id }) => id === activeGuide);
	if (!guide) return null;
	const bounds = coverGuideBounds(guide.aspect);
	return (
		<div
			aria-hidden="true"
			className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
			style={{ width: cropSize.width, height: cropSize.height }}
		>
			<div
				key={guide.id}
				data-crop-guide={guide.id}
				className="absolute border-2"
				style={{
					left: `${bounds.left * 100}%`,
					top: `${bounds.top * 100}%`,
					width: `${bounds.width * 100}%`,
					height: `${bounds.height * 100}%`,
					borderColor: guide.color,
					boxShadow: `0 0 0 1px rgb(0 0 0 / 15%), inset 0 0 0 1px rgb(0 0 0 / 15%)`,
				}}
			>
				<span
					className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-xs"
					style={{
						backgroundColor: guide.color,
						color: getReadableTextColor(guide.color),
					}}
				>
					{t(`image_crop.${guide.id}`)}
				</span>
			</div>
		</div>
	);
}

function CropTools({
	zoom,
	disabled,
	setZoom,
	rotate,
	reset,
}: {
	zoom: number;
	disabled: boolean;
	setZoom: (zoom: number) => void;
	rotate: () => void;
	reset: () => void;
}) {
	const { t } = useTranslation();
	return (
		<div className="flex flex-wrap items-center justify-center gap-2">
			<div
				data-slot="button-group"
				className="flex w-full max-w-80 items-center gap-2 rounded-full border bg-card p-1 shadow-xs"
			>
				<Button
					type="button"
					size="icon-lg"
					variant="ghost"
					className="size-10 lg:size-9"
					aria-label={t("image_crop.zoom_out")}
					disabled={disabled || zoom <= 1}
					onClick={() => setZoom(Math.max(1, zoom - 0.1))}
				>
					<IconMinusLarge />
				</Button>
				<Slider
					min={1}
					max={4}
					step={0.01}
					value={[zoom]}
					onValueChange={([value]) => setZoom(value)}
					disabled={disabled}
					className="h-10 min-w-0 flex-1 lg:h-9 [&_[data-slot=slider-track]]:bg-foreground/15"
					thumbProps={{
						className:
							"block size-4 shrink-0 rounded-full border-2 border-card bg-primary shadow-sm ring-ring/50 hover:ring-4 focus-visible:ring-4 focus-visible:outline-hidden",
						"aria-label": t("image_crop.zoom"),
						"aria-valuetext": `${Math.round(zoom * 100)}%`,
					}}
				/>
				<output
					className="w-10 text-center text-xs tabular-nums text-muted-foreground"
					aria-live="off"
				>
					{Math.round(zoom * 100)}%
				</output>
				<Button
					type="button"
					size="icon-lg"
					variant="ghost"
					className="size-10 lg:size-9"
					aria-label={t("image_crop.zoom_in")}
					disabled={disabled || zoom >= 4}
					onClick={() => setZoom(Math.min(4, zoom + 0.1))}
				>
					<IconPlusLarge />
				</Button>
			</div>
			<div className="flex gap-2">
				<Button
					type="button"
					variant="outline"
					size="icon-lg"
					className="size-10 bg-card shadow-xs lg:size-9"
					aria-label={t("image_crop.rotate")}
					title={t("image_crop.rotate")}
					disabled={disabled}
					onClick={rotate}
				>
					<IconArrowRotateClockwise />
				</Button>
				<Button
					type="button"
					variant="outline"
					size="icon-lg"
					className="size-10 bg-card shadow-xs lg:size-9"
					aria-label={t("image_crop.reset")}
					title={t("image_crop.reset")}
					disabled={disabled}
					onClick={reset}
				>
					<IconArrowRotateCounterClockwise />
				</Button>
			</div>
		</div>
	);
}

function CropFooter({
	busy,
	disabled,
	onCancel,
	apply,
}: {
	busy: boolean;
	disabled: boolean;
	onCancel: () => void;
	apply: () => Promise<void>;
}) {
	const { t } = useTranslation();
	return (
		<footer
			data-slot="dialog-footer"
			className="flex shrink-0 justify-end gap-2 border-t bg-card px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 [&>button]:max-sm:flex-1"
		>
			<Button
				type="button"
				variant="outline"
				size="xl"
				disabled={busy}
				onClick={onCancel}
			>
				<IconCrossMedium aria-hidden="true" />
				{t("image_crop.cancel")}
			</Button>
			<Button
				type="button"
				size="xl"
				disabled={disabled}
				aria-busy={busy}
				onClick={() => void apply()}
			>
				{busy ? (
					<IconLoadingCircleFilled className="animate-spin" />
				) : (
					<IconCheckmark1 aria-hidden="true" />
				)}
				{t("image_crop.apply")}
			</Button>
		</footer>
	);
}
