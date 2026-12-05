import { IconPause } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPause";
import { IconPlay } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlay";
import { IconVolumeFull } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconVolumeFull";
import { IconVolumeHalf } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconVolumeHalf";
import { IconVolumeOff } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconVolumeOff";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

const levels = [
	{ value: 0, icon: IconVolumeOff },
	{ value: 50, icon: IconVolumeHalf },
	{ value: 100, icon: IconVolumeFull },
] as const;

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
	const dismiss = useRef(0);
	const held = useRef(false);
	const label = t(playing ? "components.profile.music.pause" : "components.profile.music.play", { track: "Window Seat" });
	useEffect(() => () => {
		window.clearTimeout(hold.current);
		window.clearTimeout(dismiss.current);
	}, []);

	useEffect(() => {
		if (!open) return;
		const outside = (event: PointerEvent) => {
			if (!controls.current?.contains(event.target as Node)) setOpen(false);
		};
		document.addEventListener("pointerdown", outside);
		return () => document.removeEventListener("pointerdown", outside);
	}, [open]);

	return (
		<div
			ref={controls}
			className="profile-record-controls pointer-events-auto absolute right-0 bottom-0 z-10 size-8"
			data-open={open}
			onPointerEnter={(event) => {
				window.clearTimeout(dismiss.current);
				if (event.pointerType === "mouse") setOpen(true);
			}}
			onPointerLeave={(event) => {
				window.clearTimeout(hold.current);
				if (event.pointerType === "mouse") {
					dismiss.current = window.setTimeout(() => {
						if (!controls.current?.querySelector(":focus-visible")) setOpen(false);
					}, 200);
				}
			}}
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
				className="relative z-10 touch-manipulation ring-2 ring-background hover:bg-[color-mix(in_srgb,var(--primary)_90%,var(--primary-foreground))] after:absolute after:-inset-1.5 after:rounded-full"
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
			<div role="group" aria-label={t("components.profile.music.volume")} inert={!open} aria-hidden={!open}>
				{levels.map(({ value, icon: Icon }) => {
					const name = t("components.profile.music.volume_level", { value });
					return (
						<Button
							key={value}
							type="button"
							size="icon"
							variant="secondary"
							className="profile-record-level bg-background text-foreground ring-1 ring-border hover:bg-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
							aria-label={name}
							title={name}
							aria-pressed={volume === value}
							onClick={() => onVolume(value)}
						>
							<Icon />
						</Button>
					);
				})}
			</div>
		</div>
	);
}
