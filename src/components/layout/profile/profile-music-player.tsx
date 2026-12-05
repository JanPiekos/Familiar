import { IconMusicalNote } from "@central-icons-react/round-filled-radius-3-stroke-2/IconMusicalNote";
import { IconAudio } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconAudio";
import { IconCd } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCd";
import { IconPause } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPause";
import { IconPlay } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlay";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import "./profile-music-player.css";

const durationMs = 22_000;
const barCount = 40;
// Trace one continuous section of the lower rim, from 130° toward Play at 69°.
function progressArc(fraction: number) {
	const angle = (130 - 61 * fraction) * Math.PI / 180;
	return `M 17.8606 88.3022 A 50 50 0 0 0 ${50 + 50 * Math.cos(angle)} ${50 + 50 * Math.sin(angle)}`;
}
const progressTrack = progressArc(1);

function PlaybackArc({ endsAt, remainingMs }: { endsAt: number | null; remainingMs: number }) {
	const { t } = useTranslation();
	const [sample, setSample] = useState(durationMs);
	useLayoutEffect(() => {
		if (endsAt === null) return;
		const update = () => setSample(Math.max(0, endsAt - performance.now()));
		update();
		const timer = window.setInterval(update, 250);
		return () => window.clearInterval(timer);
	}, [endsAt]);
	const left = endsAt === null ? remainingMs : sample;
	const elapsed = Math.floor((durationMs - left) / 1000);
	return (
		<svg
			className="pointer-events-none absolute -left-1 -top-1 size-[calc(100%+8px)] overflow-visible text-foreground md:-rotate-6"
			viewBox="0 0 100 100"
			role="progressbar"
			aria-label={t("components.profile.music.progress")}
			aria-valuemin={0}
			aria-valuemax={durationMs / 1000}
			aria-valuenow={elapsed}
			aria-valuetext={`0:${String(elapsed).padStart(2, "0")} / 0:22`}
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
		>
			<path d={progressTrack} strokeOpacity=".22" vectorEffect="non-scaling-stroke" />
			{left < durationMs && (
				<path d={progressArc(1 - left / durationMs)} vectorEffect="non-scaling-stroke" />
			)}
		</svg>
	);
}

export function ProfileMusicPlayer({ children }: { children: ReactNode }) {
	const { t } = useTranslation();
	const [endsAt, setEndsAt] = useState<number | null>(null);
	const [remainingMs, setRemainingMs] = useState(durationMs);
	const record = useRef<HTMLDivElement>(null);
	const angle = useRef(0);
	const playing = endsAt !== null;

	useLayoutEffect(() => {
		const portrait = record.current?.querySelector<HTMLElement>('[data-slot="avatar"]');
		if (!portrait || (!playing && angle.current === 0)) return;

		const from = angle.current;
		const upright = from > 180 ? 360 : 0;
		const motion = portrait.animate(
			[{ rotate: `${from}deg` }, { rotate: `${playing ? from + 360 : upright}deg` }],
			playing
				? { duration: 12_000, iterations: Infinity }
				: { duration: 180 + Math.abs(upright - from), easing: "cubic-bezier(.22,.68,.22,1)" },
		);
		return () => {
			// Start the next motion at the visible angle, even midway through a rewind.
			const degrees = parseFloat(getComputedStyle(portrait).rotate) || 0;
			angle.current = ((degrees % 360) + 360) % 360;
			motion.cancel();
		};
	}, [playing]);

	useEffect(() => {
		if (endsAt === null) return;
		const timeout = window.setTimeout(() => {
			setRemainingMs(durationMs);
			setEndsAt(null);
		}, Math.max(0, endsAt - performance.now()));
		return () => window.clearTimeout(timeout);
	}, [endsAt]);

	function togglePreview() {
		const now = performance.now();
		if (endsAt === null) {
			setEndsAt(now + remainingMs);
		} else {
			setRemainingMs(Math.max(0, endsAt - now) || durationMs);
			setEndsAt(null);
		}
	}

	const label = t(
		playing ? "components.profile.music.pause" : "components.profile.music.play",
		{ track: "Window Seat" },
	);

	return (
		<div
			ref={record}
			className="profile-record relative inline-grid shrink-0 self-start"
			data-playing={playing}
		>
			{children}
			{playing && (
				<svg
					className="profile-record-meter pointer-events-none absolute inset-0 size-full"
					viewBox="0 0 100 100"
					aria-hidden="true"
				>
					{Array.from({ length: barCount }, (_, index) => (
						<g key={index} transform={`rotate(${(index * 360) / barCount} 50 50)`}>
							<rect
								x="49.2" y="2.5" width="1.6" height="7" rx=".8"
								style={{
									animationDuration: `${620 + (index * 73) % 500}ms`,
									animationDelay: `-${(index * 223) % 911}ms`,
								}}
							/>
						</g>
					))}
				</svg>
			)}
			<PlaybackArc endsAt={endsAt} remainingMs={remainingMs} />
			{playing && (
				<span aria-hidden="true" className="profile-record-notes pointer-events-none absolute right-[82%] top-[90%] text-foreground">
					<IconMusicalNote size={14} />
					<IconAudio size={16} />
					<IconCd size={12} />
				</span>
			)}
			<Button
				type="button"
				size="icon"
				className="pointer-events-auto absolute right-0 bottom-0 z-10 ring-2 ring-background hover:bg-[color-mix(in_srgb,var(--primary)_90%,var(--primary-foreground))] after:absolute after:-inset-1.5 after:rounded-full"
				onClick={togglePreview}
				aria-label={label}
				title={label}
			>
				{playing ? <IconPause aria-hidden="true" /> : <IconPlay aria-hidden="true" />}
			</Button>
		</div>
	);
}
