import { dateFormatter } from "@/lib/formatters";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconDotGrid1x3Horizontal } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconDotGrid1x3Horizontal";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import type { UserIdentity } from "@/types/user";
import UserAvatar from "./avatar";
import "./profile-thought.css";

type PaperColor = "butter" | "rose" | "mint" | "sky" | "lavender";

function FoldedPaper({ excerpt }: { excerpt: string }) {
	return (
		<span className="thought-paper" aria-hidden="true">
			{(["top", "bottom"] as const).map((row) => (
				<span className="thought-paper-row" data-row={row} key={row}>
					{(["left", "right"] as const).map((side) => (
						<span className="thought-paper-quarter" data-side={side} key={side}>
							<span className="thought-paper-front">
								<span className="thought-paper-print">
									<span>{excerpt}</span>
								</span>
							</span>
						</span>
					))}
				</span>
			))}
		</span>
	);
}

export function ProfileThought({
	user,
	text,
	createdAt,
	updatedAt,
	variant = "bubble",
	paperColor = "butter",
	compactOnScroll = true,
}: {
	user: UserIdentity;
	text: string;
	createdAt?: string;
	updatedAt?: string;
	variant?: "bubble" | "note";
	paperColor?: PaperColor;
	compactOnScroll?: boolean;
}) {
	const { t, i18n } = useTranslation();
	const posted = updatedAt || createdAt;
	const [compact, setCompact] = useState(false);
	const isNote = variant === "note";
	const excerpt = text.split("\n", 1)[0];

	useEffect(() => {
		if (!compactOnScroll) return;
		let collapsed = false;
		function syncScroll() {
			// Separate thresholds keep a slight scroll near the boundary from flickering.
			const next = window.scrollY > (collapsed ? 40 : 80);
			if (next !== collapsed) {
				collapsed = next;
				setCompact(next);
			}
		}
		syncScroll();
		window.addEventListener("scroll", syncScroll, { passive: true });
		return () => window.removeEventListener("scroll", syncScroll);
	}, [compactOnScroll]);

	return (
		<Dialog>
			<div className="profile-thought-anchor" data-variant={variant}>
				<DialogTrigger asChild>
					<button
						type="button"
						className={`profile-thought-trigger profile-thought-${variant}`}
						data-compact={compact}
						data-paper-color={isNote ? paperColor : undefined}
						aria-label={t("components.profile.thought.read", {
							username: user.username,
						})}
					>
						{isNote ? (
							<FoldedPaper excerpt={excerpt} />
						) : (
							<span aria-hidden="true" className="profile-thought-excerpt">
								{excerpt}
							</span>
						)}
						<IconDotGrid1x3Horizontal
							aria-hidden="true"
							className="profile-thought-dots size-[18px]"
						/>
					</button>
				</DialogTrigger>
			</div>
			<DialogContent
				showCloseButton={false}
				className="block max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain p-5 sm:max-w-md sm:p-6 motion-reduce:animate-none"
			>
				<div className="flex items-center gap-3">
					<UserAvatar user={user} size="md" />
					<div className="min-w-0 flex-1">
						<DialogTitle className="text-base leading-tight">
							{t("components.profile.thought.title", {
								name: user.displayName || user.username,
							})}
						</DialogTitle>
						<span className="text-sm text-muted-foreground">
							@{user.username}
						</span>
					</div>
					<DialogClose asChild>
						<Button variant="ghost" size="icon-xl" aria-label={t("ui.close")}>
							<IconCrossMedium aria-hidden="true" />
						</Button>
					</DialogClose>
				</div>
				<DialogDescription className="mt-5 whitespace-pre-line wrap-anywhere text-base leading-relaxed text-foreground select-text">
					{text}
				</DialogDescription>
				{posted && Number.isFinite(Date.parse(posted)) && (
					<time
						dateTime={posted}
						className="mt-4 block text-xs text-muted-foreground"
					>
						{t(
							updatedAt && createdAt && updatedAt !== createdAt
								? "community.editedAt"
								: "community.postedAt",
							{
								time: dateFormatter(i18n.language, {
									dateStyle: "medium",
									timeStyle: "short",
								}).format(new Date(posted)),
							},
						)}
					</time>
				)}
			</DialogContent>
		</Dialog>
	);
}
