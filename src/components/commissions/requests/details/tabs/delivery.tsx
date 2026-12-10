import { IconQuestionmarkCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconQuestionmarkCircle";
import UserAvatar from "@/components/layout/profile/avatar";
import type { TUserProfile } from "@/types/user";
import { Surface } from "@heroui/react";
import { IconChevronBottom } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronBottom";
import { IconStar } from "@central-icons-react/round-filled-radius-3-stroke-2/IconStar";
import { IconThumbsUp } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconThumbsUp";
import { useTranslation } from "react-i18next";

export function DeliveryTab({ artist }: { artist: TUserProfile }) {
	const { t } = useTranslation();
	return (
		<div className="mx-auto flex w-full max-w-[980px] flex-col gap-6 p-5 md:p-6 xl:p-8">
			<Surface>
				<p className="mb-5 text-xs text-muted-foreground">
					{t(
						"ui.this_review_is_now_visible_to_artists_when_you_submit_a_commission_request",
						"This review is now visible to artists when you submit a commission request.",
					)}
				</p>
				<div className="rounded-2xl border border-border/70 bg-muted/40 p-4">
					<div className="mb-3 flex items-center gap-3">
						<div className="flex size-8 items-center justify-center overflow-hidden rounded-full border border-border/70 bg-background shadow-sm">
							<UserAvatar user={artist} />
						</div>
						<div className="icon-row-4 flex gap-2 text-sm">
							<IconThumbsUp className="size-4 text-emerald-600 dark:text-emerald-400" />
							<span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
								{t("ui.recommend", "Recommend")}
							</span>
						</div>
						<span className="ml-auto text-xs text-muted-foreground">
							{t("ui.recent", "Recent")}
						</span>
					</div>
					<div className="mb-3 flex flex-wrap gap-1.5">
						{[
							"Respectful",
							"Clear requirements",
							"Helpful feedback",
							"Very responsive",
						].map((tag) => (
							<span
								key={tag}
								className="rounded-lg border border-border/70 bg-background px-2.5 py-1 text-xs text-foreground shadow-sm"
							>
								{tag}
							</span>
						))}
					</div>
					<button className="icon-row-4 inline-flex gap-1 text-xs text-violet-600 hover:underline dark:text-violet-400">
						<IconQuestionmarkCircle aria-hidden="true" className="size-4" />
						{t("ui.difficulties", "Difficulties:")}
					</button>
					<p className="mt-3 text-xs text-muted-foreground">
						{t(
							"ui.anonymize_semi_public_review",
							"Anonymize semi-public review",
						)}
					</p>
				</div>
			</Surface>

			<Surface>
				<p className="mb-5 text-xs text-muted-foreground">
					{t(
						"ui.your_feedback_helps_make_the_platform_safer_for_everyone",
						"Your feedback helps make the platform safer for everyone.",
					)}
				</p>
				<div className="rounded-2xl border border-border/70 bg-muted/40 p-4">
					<div className="mb-3 flex items-center gap-2">
						<div className="flex items-center gap-0.5">
							{[1, 2, 3, 4, 5].map((star) => (
								<IconStar
									key={star}
									className="size-4 text-amber-400"
								/>
							))}
						</div>
						<span className="text-xs text-muted-foreground">
							{t("ui.recent", "Recent")}
						</span>
						<button aria-label={t("ui.view_details")} className="ml-auto text-muted-foreground hover:text-foreground">
							<IconChevronBottom className="size-4" />
						</button>
					</div>
					<div className="mb-3 flex flex-wrap gap-1.5">
						{["Professional", "Clear communication"].map((tag) => (
							<span
								key={tag}
								className="rounded-lg border border-border/70 bg-background px-2.5 py-1 text-xs text-foreground shadow-sm"
							>
								{tag}
							</span>
						))}
					</div>
					<p className="text-xs text-muted-foreground">
						{t(
							"ui.anonymize_semi_public_review",
							"Anonymize semi-public review",
						)}
					</p>
				</div>
			</Surface>
		</div>
	);
}
