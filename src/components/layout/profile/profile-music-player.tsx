import { IconPause } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPause";
import { IconPlay } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlay";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import "./profile-music-player.css";

const durationMs = 22_000;
const barCount = 40;

export function ProfileMusicPlayer({ children }: { children: ReactNode }) {
	const { t } = useTranslation();
	const [endsAt, setEndsAt] = useState<number | null>(null);
	const remaining = useRef(durationMs);
	const playing = endsAt !== null;

	useEffect(() => {
		if (endsAt === null) return;
		const timeout = window.setTimeout(() => {
			remaining.current = durationMs;
			setEndsAt(null);
		}, Math.max(0, endsAt - performance.now()));
		return () => window.clearTimeout(timeout);
	}, [endsAt]);

	function togglePreview() {
		const now = performance.now();
		if (endsAt === null) {
			setEndsAt(now + remaining.current);
		} else {
			remaining.current = Math.max(0, endsAt - now) || durationMs;
			setEndsAt(null);
		}
	}

	const label = t(
		playing ? "components.profile.music.pause" : "components.profile.music.play",
		{ track: "Window Seat" },
	);

	return (
		<div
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
			<Button
				type="button"
				size="icon"
				className="absolute right-0 bottom-0 z-10 ring-2 ring-background after:absolute after:-inset-1.5 after:rounded-full"
				onClick={togglePreview}
				aria-label={label}
				title={label}
			>
				{playing ? <IconPause aria-hidden="true" /> : <IconPlay aria-hidden="true" />}
			</Button>
		</div>
	);
}
