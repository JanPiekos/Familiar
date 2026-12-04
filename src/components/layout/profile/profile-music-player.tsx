import { IconPause } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPause";
import { IconPlay } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlay";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

const trackTitle = "Window Seat";

function trackTime(seconds: number) {
	const whole = Math.floor(seconds);
	return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function ProfileMusicPlayer() {
	const { t } = useTranslation();
	const audioRef = useRef<HTMLAudioElement>(null);
	const [playing, setPlaying] = useState(false);
	const [elapsed, setElapsed] = useState(0);
	const [duration, setDuration] = useState(0);
	const [failed, setFailed] = useState(false);
	const heading = t("components.profile.music.title");

	useEffect(() => {
		const audio = audioRef.current;
		return () => {
			if (audio && !audio.paused) audio.pause();
		};
	}, []);

	async function togglePlayback() {
		const audio = audioRef.current;
		if (!audio) return;
		if (!audio.paused) {
			audio.pause();
			return;
		}
		setFailed(false);
		try {
			if (audio.error) audio.load();
			await audio.play();
		} catch (error) {
			if (!(error instanceof DOMException && error.name === "AbortError"))
				setFailed(true);
		}
	}

	return (
		<section aria-label={heading} className="w-full border-t pt-3">
			<h3 className="mb-2 text-sm font-semibold">{heading}</h3>
			<div className="rounded-2xl bg-primary/5 p-3">
				<div className="flex items-center gap-3">
					<div
						aria-hidden="true"
						className="grid size-10 shrink-0 place-items-center rounded-full bg-zinc-900 bg-[repeating-radial-gradient(circle,transparent_0_3px,#ffffff16_3px_4px)] ring-1 ring-black/10 dark:ring-white/15"
					>
						<span className="grid size-4 place-items-center rounded-full bg-stone-200">
							<span className="size-1 rounded-full bg-zinc-900" />
						</span>
					</div>
					<div className="min-w-0 flex-1">
						<p className="truncate text-sm font-semibold">{trackTitle}</p>
						<p className="text-xs text-muted-foreground">
							{t("components.profile.music.demo")}
						</p>
					</div>
					<Button
						type="button"
						size="icon-lg"
						onClick={togglePlayback}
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
				</div>
				<div className="mt-2 flex items-center gap-2 text-xs tabular-nums text-muted-foreground">
					<span aria-hidden="true">{trackTime(elapsed)}</span>
					<Slider
						className="h-6 min-w-0 flex-1 [&_[data-slot=slider-thumb]]:size-3"
						value={[elapsed]}
						max={duration || 1}
						disabled={!duration}
						step={1}
						thumbProps={{
							"aria-label": t("components.profile.music.seek"),
							"aria-valuetext": trackTime(elapsed),
						}}
						onValueChange={([seconds]) => {
							const audio = audioRef.current;
							if (!audio) return;
							audio.currentTime = seconds;
							setElapsed(audio.currentTime);
						}}
					/>
					<span>{duration ? trackTime(duration) : "–:––"}</span>
				</div>
				{failed && (
					<p role="status" className="mt-1 text-xs text-muted-foreground">
						{t("components.profile.music.error")}
					</p>
				)}
			</div>
			{/* biome-ignore lint/a11y/useMediaCaption: This instrumental demo contains no speech. */}
			<audio
				ref={audioRef}
				src="/assets/audio/window-seat.mp3"
				preload="metadata"
				onDurationChange={({ currentTarget }) =>
					setDuration(
						Number.isFinite(currentTarget.duration)
							? currentTarget.duration
							: 0,
					)
				}
				onTimeUpdate={({ currentTarget }) =>
					setElapsed(currentTarget.currentTime)
				}
				onPlay={() => setPlaying(true)}
				onPause={() => setPlaying(false)}
				onEnded={() => setPlaying(false)}
				onError={() => {
					setFailed(true);
					setPlaying(false);
				}}
			/>
		</section>
	);
}
