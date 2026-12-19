import { IconArrowRight } from "@central-icons-react/round-filled-radius-3-stroke-2/IconArrowRight";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { IconExclamationTriangle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconExclamationTriangle";

type StatusCardProps = {
	icon: React.ElementType;
	title: string;
	description?: string;

	tone?: "default" | "success" | "warning" | "danger" | "accent";
	action?: {
		label: string;
		onClick?: () => void;
		variant?: "default" | "outline" | "secondary";
	};
};

export function StatusCard({
	icon: Icon,
	title,
	description,

	tone = "default",
	action,
}: StatusCardProps) {
	const toneStyles = {
		default: {
			wrap: "border-border",
			iconWrap: "bg-muted text-muted-foreground",

		},
		success: {
			wrap: "border-emerald-200/60 dark:border-emerald-900/40",
			iconWrap: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",

		},
		warning: {
			wrap: "border-warning/60 dark:border-warning/40",
			iconWrap: "bg-warning/10 text-warning dark:text-warning",

		},
		danger: {
			wrap: "border-destructive/60 dark:border-destructive/40",
			iconWrap: "bg-destructive/10 text-destructive dark:text-destructive",

		},
		accent: {
			wrap: "border-border",
			iconWrap: "bg-sky-500/10 text-sky-600 dark:text-sky-400",

		},
	}[tone];

	return (
		<div className={cn("rounded-[24px] border p-2", toneStyles.wrap)}>
			<div className="icon-row-9 flex gap-3 text-sm">
				<div
					className={cn(
						"row-icon flex size-9 shrink-0 items-center justify-center rounded-xl",
						toneStyles.iconWrap,
					)}
				>
					<Icon className="size-4" />
				</div>

				<div className="row-copy min-w-0 flex-1">
					<div className="flex items-start justify-between gap-3">
						<div className="min-w-0">
							<h6 className="text-sm font-semibold text-primary">{title}</h6>
							{description ? (
								<p className="mt-1 text-xs leading-relaxed text-muted-foreground">
									{description}
								</p>
							) : null}
						</div>

					</div>

					{action ? (
						<Button
							className="mt-3 w-full"
							size="xl"
							variant={action.variant ?? "default"}
							disabled={!action.onClick}
							onClick={action.onClick}
						>
							<IconArrowRight aria-hidden="true" />
							{action.label}
						</Button>
					) : null}
				</div>
			</div>
		</div>
	);
}

export function DangerActionCard({
	title,
	description,
	action,
}: {
	title: string;
	description: string;
	action: React.ReactNode;
}) {
	return (
		<div className="rounded-[24px] border border-destructive/60 dark:border-destructive/40 bg-card p-2">
			<div className="icon-row-9 flex gap-3 text-sm">
				<div className="row-icon flex size-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
					<IconExclamationTriangle className="size-4" />
				</div>

				<div className="row-copy min-w-0 flex-1">
					<h6 className="text-sm font-semibold text-primary">{title}</h6>
					<p className="mt-1 text-xs leading-relaxed text-muted-foreground">
						{description}
					</p>

					<div className="mt-3">{action}</div>
				</div>
			</div>
		</div>
	);
}
