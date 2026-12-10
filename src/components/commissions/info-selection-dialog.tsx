import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import type { IconComponent } from "@/components/icons/icons-props";
import { IconCheckmark1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCheckmark1";
import { cn } from "@/lib/utils";

export interface InfoOption {
	id: string;
	label: string;
	description: string;
	icon?: IconComponent;
	tooltip?: string;
}

interface InfoSelectionModalProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description: string;
	options: InfoOption[];
	selectedId: string;
}

export function InfoSelectionModal({
	open,
	onOpenChange,
	title,
	description,
	options,
	selectedId,
}: InfoSelectionModalProps) {

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-md overflow-hidden flex flex-col">
				<DialogHeader>
					<DialogTitle className="text-2xl font-bold">{title}</DialogTitle>
					<p className="text-sm text-muted-foreground">{description}</p>
				</DialogHeader>

				<div className="flex flex-col gap-3 py-4">
					{options.map((option) => {
						const isSelected = option.id === selectedId;
						const Icon = option.icon;

						return (
							<div
								key={option.id}
								className={cn(
									"relative flex items-start gap-4 rounded-2xl border p-4 text-base transition-all",
									Icon ? "icon-row-10" : "icon-row-5",
									isSelected
										? "border-primary/20 bg-primary/5"
										: "bg-card hover:bg-secondary/50",
								)}
							>
								{Icon && (
									<div
										className={cn(
											"row-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
											isSelected
												? "bg-primary/10 text-primary"
												: "bg-secondary text-muted-foreground",
										)}
									>
										<Icon className="size-5" />
									</div>
								)}

								<div className="row-copy min-w-0 flex-1 space-y-0.5">
									<h4 className="font-semibold text-base">{option.label}</h4>
									<p className="text-muted-foreground text-sm">
										{option.description}
									</p>
								</div>

								{isSelected && (
									<div className={cn("row-icon grid shrink-0 place-items-center", Icon ? "h-10" : "size-5")}>
										<span className="grid size-5 place-items-center rounded-full bg-primary/20 text-primary">
											<IconCheckmark1 className="size-3" />
										</span>
									</div>
								)}
							</div>
						);
					})}
				</div>
			</DialogContent>
		</Dialog>
	);
}
