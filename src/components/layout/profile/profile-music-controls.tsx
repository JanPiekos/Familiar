import { IconPause } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPause";
import { IconPlay } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlay";
import { IconVolumeFull } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconVolumeFull";
import { IconVolumeHalf } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconVolumeHalf";
import { IconVolumeMinimum } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconVolumeMinimum";
import { IconVolumeOff } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconVolumeOff";
import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

// In the SVG viewBox, the arc follows the outside of the portrait from Play upward.
const startAngle = 18;
const sweep = 76;
const radius = 47;
function arcPoint(value: number) {
	const angle = (startAngle - sweep * value / 100) * Math.PI / 180;
	return { x: 50 + radius * Math.cos(angle), y: 50 + radius * Math.sin(angle) };
}
const start = arcPoint(0);
function arcTo(point: ReturnType<typeof arcPoint>) {
	return `M ${start.x} ${start.y} A ${radius} ${radius} 0 0 0 ${point.x} ${point.y}`;
}
const track = arcTo(arcPoint(100));

function speakerForVolume(volume: number) {
	if (volume === 0) return IconVolumeOff;
	if (volume <= 33) return IconVolumeMinimum;
	if (volume <= 66) return IconVolumeHalf;
	return IconVolumeFull;
}

export function ProfileMusicControls({ playing, onToggle, volume, onVolume }: {
	playing: boolean;
	onToggle: () => void;
	volume: number;
	onVolume: (volume: number) => void;
}) {
	const { t } = useTranslation();
	const [open, setOpen] = useState(false);
	const controls = useRef<HTMLDivElement>(null);
	const playButton = useRef<HTMLButtonElement>(null);
	const hold = useRef(0);
	const held = useRef(false);
	const dragPointer = useRef<number | null>(null);
	const thumb = arcPoint(volume);
	const Speaker = speakerForVolume(volume);

	function setVolumeFromPoint(event: ReactPointerEvent<SVGSVGElement>) {
		const matrix = event.currentTarget.getScreenCTM();
		if (!matrix) return;
		const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
		const angle = Math.atan2(point.y - 50, point.x - 50) * 180 / Math.PI;
		onVolume(Math.max(0, Math.min(100, Math.round((startAngle - angle) * 100 / sweep))));
	}
	const label = t(playing ? "components.profile.music.pause" : "components.profile.music.play", { track: "Window Seat" });
	useEffect(() => () => {
		window.clearTimeout(hold.current);
	}, []);

	useEffect(() => {
		if (!open) return;
		// The portrait between Play and the curved track is part of the hover area.
		// Listen on their shared wrapper so clicks on the portrait still reach zoom.
		const record = controls.current?.closest<HTMLElement>(".profile-record");
		let dismiss = 0;
		const cancelDismiss = () => window.clearTimeout(dismiss);
		const leaveRecord = (event: PointerEvent) => {
			if (event.pointerType !== "mouse") return;
			cancelDismiss();
			dismiss = window.setTimeout(() => {
				if (dragPointer.current === null && !controls.current?.querySelector(":focus-visible")) setOpen(false);
			}, 200);
		};
		const outside = (event: PointerEvent) => {
			if (!controls.current?.contains(event.target as Node)) setOpen(false);
		};
		record?.addEventListener("pointerenter", cancelDismiss);
		record?.addEventListener("pointerleave", leaveRecord);
		document.addEventListener("pointerdown", outside);
		return () => {
			cancelDismiss();
			record?.removeEventListener("pointerenter", cancelDismiss);
			record?.removeEventListener("pointerleave", leaveRecord);
			document.removeEventListener("pointerdown", outside);
		};
	}, [open]);

	return (
		<div
			ref={controls}
			className="profile-record-controls pointer-events-none absolute inset-0 z-10"
			data-open={open}
			onPointerEnter={(event) => {
				if (event.pointerType === "mouse") setOpen(true);
			}}
			onPointerLeave={() => window.clearTimeout(hold.current)}
			onFocus={(event) => {
				if (event.target.matches(":focus-visible")) setOpen(true);
			}}
			onBlur={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
			}}
			onKeyDown={(event) => {
				if (event.key === "Escape" && open) {
					event.stopPropagation();
					playButton.current?.focus();
					setOpen(false);
				} else if (event.key === "ArrowUp" && event.target === playButton.current) {
					event.preventDefault();
					setOpen(true);
				}
			}}
		>
			<Button
				ref={playButton}
				type="button"
				size="icon"
				className="pointer-events-auto absolute right-0 bottom-0 z-10 touch-manipulation ring-2 ring-background hover:bg-[color-mix(in_srgb,var(--primary)_90%,var(--primary-foreground))] after:absolute after:-inset-1.5 after:rounded-full"
				onPointerDown={(event) => {
					held.current = false;
					if (event.pointerType === "mouse" || !event.isPrimary) return;
					window.clearTimeout(hold.current);
					hold.current = window.setTimeout(() => {
						held.current = true;
						setOpen(true);
					}, 450);
				}}
				onPointerUp={() => window.clearTimeout(hold.current)}
				onPointerCancel={() => window.clearTimeout(hold.current)}
				onContextMenu={(event) => event.preventDefault()}
				onClick={(event) => {
					if (!held.current || event.detail === 0) onToggle();
					held.current = false;
				}}
				aria-label={label}
				aria-description={t("components.profile.music.volume_hint")}
				aria-expanded={open}
				title={label}
			>
				{playing ? <IconPause /> : <IconPlay />}
			</Button>
			<svg
				className="profile-volume-arc absolute -left-3 -top-3 size-[calc(100%+24px)] touch-none overflow-visible text-foreground outline-none"
				viewBox="0 0 100 100"
				role="slider"
				tabIndex={open ? 0 : -1}
				aria-hidden={!open}
				aria-label={t("components.profile.music.volume")}
				aria-orientation="vertical"
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={volume}
				aria-valuetext={t("components.profile.music.volume_level", { value: volume })}
				onPointerDown={(event) => {
					if (event.button !== 0 || !event.isPrimary) return;
					event.preventDefault();
					event.currentTarget.focus({ preventScroll: true });
					event.currentTarget.setPointerCapture(event.pointerId);
					dragPointer.current = event.pointerId;
					setVolumeFromPoint(event);
				}}
				onPointerMove={(event) => {
					if (event.pointerId === dragPointer.current) setVolumeFromPoint(event);
				}}
				onLostPointerCapture={() => { dragPointer.current = null; }}
				onKeyDown={(event) => {
					const values: Record<string, number> = {
						ArrowUp: volume + 1, ArrowRight: volume + 1,
						ArrowDown: volume - 1, ArrowLeft: volume - 1,
						PageUp: volume + 10, PageDown: volume - 10, Home: 0, End: 100,
					};
					if (!Object.hasOwn(values, event.key)) return;
					event.preventDefault();
					onVolume(Math.max(0, Math.min(100, values[event.key])));
				}}
				fill="none"
				strokeLinecap="round"
			>
				<g className="profile-volume-track">
					<path d={track} stroke="var(--background)" strokeWidth="9" />
					<path d={track} stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
					{volume > 0 && <path d={arcTo(thumb)} stroke="currentColor" strokeWidth="2" />}
				</g>
				<g className="profile-volume-thumb">
					<g transform={`translate(${thumb.x} ${thumb.y})`}>
						<circle r="7" fill="var(--primary)" stroke="var(--background)" strokeWidth="1.5" />
						<Speaker x="-4" y="-4" size={8} color="var(--primary-foreground)" />
					</g>
				</g>
				<path className="profile-volume-hit" d={track} stroke="transparent" strokeWidth="24" />
			</svg>
		</div>
	);
}
