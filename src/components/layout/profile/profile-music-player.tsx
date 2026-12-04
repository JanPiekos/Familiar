import { IconHeadphones } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconHeadphones";
import { IconPause } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPause";
import { IconPlay } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlay";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

const trackTitle = "Window Seat";
const duration = 22;

function trackTime(seconds: number) {
	const whole = Math.floor(seconds);
	return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function elapsedSince(startedAt: number) {
	return Math.min(duration, (performance.now() - startedAt) / 1000);
}

export function ProfileMusicPlayer() {
	const { t } = useTranslation();
	const [elapsed, setElapsed] = useState(0);
	const [startedAt, setStartedAt] = useState<number | null>(null);
	const playing = startedAt !== null;

	useEffect(() => {
		if (startedAt === null) return;
		const timer = window.setInterval(() => {
			const seconds = elapsedSince(startedAt);
			setElapsed(seconds);
			if (seconds === duration) setStartedAt(null);
		}, 100);
		return () => window.clearInterval(timer);
	}, [startedAt]);

	function togglePreview() {
		if (startedAt !== null) {
			setElapsed(elapsedSince(startedAt));
			setStartedAt(null);
			return;
		}
		const position = elapsed >= duration ? 0 : elapsed;
		setElapsed(position);
		setStartedAt(performance.now() - position * 1000);
	}

	function seek([seconds]: number[]) {
		setElapsed(seconds);
		if (playing) {
			setStartedAt(
				seconds < duration ? performance.now() - seconds * 1000 : null,
			);
		}
	}

	return (
		<section
			aria-label={t("components.profile.music.title")}
			className="flex h-12 w-full items-center gap-3 rounded-full bg-primary/5 ps-3.5 pe-2"
		>
			<IconHeadphones
				aria-hidden="true"
				className="size-5 shrink-0 text-muted-foreground"
			/>
			<div className="min-w-0 flex-1">
				<p className="truncate text-sm leading-4 font-semibold">{trackTitle}</p>
				<div className="grid grid-cols-[4ch_minmax(0,1fr)_4ch] items-center gap-x-1.5 whitespace-nowrap font-mono text-[11px] leading-none text-muted-foreground lining-nums tabular-nums">
					<span aria-hidden="true">{trackTime(elapsed)}</span>
					<Slider
						className="h-5 min-w-0 [&_[data-slot=slider-track]]:h-1 [&_[data-slot=slider-track]]:bg-foreground/50 [&_[data-slot=slider-thumb]]:size-2 [&_[data-slot=slider-thumb]]:bg-primary [&_[data-slot=slider-thumb]]:shadow-none"
						value={[elapsed]}
						max={duration}
						step={1}
						thumbProps={{
							"aria-label": t("components.profile.music.seek"),
							"aria-valuetext": trackTime(elapsed),
						}}
						onValueChange={seek}
					/>
					<span className="text-end">{trackTime(duration)}</span>
				</div>
			</div>
			<Button
				type="button"
				size="icon"
				onClick={togglePreview}
				aria-label={t(
					playing
						? "components.profile.music.pause"
						: "components.profile.music.play",
					{ track: trackTitle },
				)}
			>
				{playing ? (
					<IconPause aria-hidden="true" />
				) : (
					<IconPlay aria-hidden="true" />
				)}
			</Button>
		</section>
	);
}
