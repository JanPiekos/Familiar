import { IconArrowUpRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconArrowUpRight";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import type { LifelineEvent, LifelineEventImage } from "./types";
import { getEventContent, getLifelineEventKey } from "./event-helpers";

export function LifelineEventText({
	event,
	className,
}: {
	event: LifelineEvent;
	className?: string;
}) {
	const content = getEventContent(event);

	if (typeof content === "string") {
		return <span className={className}>{content}</span>;
	}

	return (
		<span className={className}>
			{content.map((segment, index) =>
				segment.type === "link" ? (
					<a
						key={getLifelineEventKey(event, index)}
						href={segment.href}
						target="_blank"
						rel="noopener noreferrer"
						className="link"
					>
						{segment.value}
					</a>
				) : segment.type === "button" ? (
					<Button
						key={getLifelineEventKey(event, index)}
						onClick={segment.action}
						variant={segment.variant}
						className={cn("mx-2 inline-flex align-middle", segment.className)}
					>
						<IconArrowUpRight aria-hidden="true" />
						{segment.value}
					</Button>
				) : (
					<span key={getLifelineEventKey(event, index)}>{segment.value}</span>
				),
			)}
		</span>
	);
}

/** Always-visible media embedded in the timeline (image.inline). */
export function LifelineEventMedia({
	media,
	className,
}: {
	media: LifelineEventImage;
	className?: string;
}) {
	if (media.video) {
		return (
			<video
				src={media.video}
				poster={media.src}
				autoPlay
				muted
				loop
				playsInline
				preload="metadata"
				aria-label={media.alt}
				className={className}
			/>
		);
	}

	return (
		// eslint-disable-next-line @next/next/no-img-element
		<img src={media.src} alt={media.alt} loading="lazy" className={className} />
	);
}
