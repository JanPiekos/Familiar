import { useTranslation } from "react-i18next";
import { IconCheckmark1 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconCheckmark1";
import { cn } from "@/lib/utils";
import type { AccountTypeSelectorProps } from "@/types/auth/form/account-type-selector";
import type { AccountType } from "@/types/auth/schema/accounts";

export function AccountTypeSelector({
	value,
	onChange,
	className,
	...props
}: AccountTypeSelectorProps) {
	const { t } = useTranslation();
	const isInvalid = props["aria-invalid"] === true;

	const OPTIONS: Array<{
		key: AccountType;
		title: string;
		description: string;
	}> = [
		{
			key: "client",
			title: t("auth.account_type.client_title"),
			description: t("auth.account_type.client_description"),
		},
		{
			key: "artist",
			title: t("auth.account_type.artist_title"),
			description: t("auth.account_type.artist_description"),
		},
	];
	return (
		<div className={cn("space-y-3", className)} {...props}>
			{/* radiogroup container */}
			<div
				role="radiogroup"
				aria-label={t("ui.account_type", "Account Type")}
				className={"grid grid-cols-1 gap-2 sm:grid-cols-2"}
			>
				{OPTIONS.map((opt) => {
					const selected = value === opt.key;
					return (
						<label
							key={opt.key}
							className={cn(
								"group relative w-full cursor-pointer rounded-2xl border p-3 text-left outline-none transition-colors sm:p-2",
								"has-focus-visible:ring-2 has-focus-visible:ring-primary/50 has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background",
								isInvalid
									? "border-destructive! bg-destructive/5 has-focus-visible:ring-destructive/30"
									: selected
										? "border-primary! bg-primary/5"
										: "border-border hover:border-primary/40! hover:bg-primary/5",
							)}
						>
							<input
								type="radio"
								name="accountType"
								value={opt.key}
								checked={selected}
								onChange={() => onChange(opt.key)}
								className={"sr-only"}
							/>
							<div className="icon-row-5 flex gap-2 text-sm">
								{/* custom radio mark */}
								<span
									className={cn(
										"row-icon flex size-5 items-center justify-center rounded-full border transition-colors",
										selected
											? "border-primary! bg-primary text-primary-foreground"
											: "border-border group-hover:border-primary/40!",
									)}
									aria-hidden
								>
									{selected && (
										<IconCheckmark1 size={13} />
									)}
								</span>

								<div className={"min-w-0 flex-1"}>
									<span className="block text-sm font-medium text-foreground">{opt.title}</span>
									<p className="mt-1 text-xs leading-relaxed text-muted-foreground">
										{opt.description}
									</p>
								</div>
							</div>
						</label>
					);
				})}
			</div>
		</div>
	);
}
