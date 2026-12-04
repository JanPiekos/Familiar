import { type ReactNode, useLayoutEffect, useRef } from "react";
import { MarkdownDisplay } from "@/components/ui/markdown-display";
import { cn } from "@/lib/utils";
import type { TUserProfile } from "@/types/user";
import "./bio.css";

interface ProfileBioProps {
	user: TUserProfile;
	previewAction?: ReactNode;
	className?: string;
}

export function ProfileBio({ user, previewAction, className }: ProfileBioProps) {
	const previewRef = useRef<HTMLDivElement>(null);
	const actionRef = useRef<HTMLSpanElement>(null);
	const bio = user.bio?.trimEnd();
	const hasAction = Boolean(previewAction);

	useLayoutEffect(() => {
		const preview = previewRef.current;
		const action = actionRef.current;
		if (!preview || !action) return;

		const measure = () => {
			// Measure the natural flow, including the translated button, before clamping.
			preview.removeAttribute("data-clamped");
			const lineHeight = Number.parseFloat(getComputedStyle(preview).lineHeight);
			if (preview.getBoundingClientRect().height > lineHeight * 2 + 1) {
				preview.style.setProperty(
					"--bio-action-width",
					`${action.getBoundingClientRect().width}px`,
				);
				preview.setAttribute("data-clamped", "");
			}
		};

		measure();
		let frame = 0;
		const scheduleMeasure = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(measure);
		};
		const observer =
			typeof ResizeObserver === "undefined"
				? undefined
				: new ResizeObserver(scheduleMeasure);
		observer?.observe(preview);
		observer?.observe(action);
		document.fonts?.addEventListener("loadingdone", measure);
		preview.addEventListener("load", measure, true);
		return () => {
			observer?.disconnect();
			if (frame) cancelAnimationFrame(frame);
			document.fonts?.removeEventListener("loadingdone", measure);
			preview.removeEventListener("load", measure, true);
		};
	}, [bio, hasAction]);

	if (!bio) return previewAction ?? null;
	if (!previewAction) {
		return <MarkdownDisplay content={bio} className={className} />;
	}

	return (
		<div
			ref={previewRef}
			className={cn("profile-bio-preview relative text-sm leading-5", className)}
		>
			<MarkdownDisplay content={bio} className="profile-bio-text" />
			<span ref={actionRef} className="inline-flex align-top ps-1.5">
				{previewAction}
			</span>
		</div>
	);
}
