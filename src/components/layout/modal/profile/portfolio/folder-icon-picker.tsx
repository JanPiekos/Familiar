import { IconChevronBottom } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronBottom";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { FieldDescription, FieldLegend, FieldSet } from "@/components/ui/field";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import {
	folderIcons,
	type FolderAppearance,
	type FolderIconId,
} from "@/lib/folder-icons";
import { FolderHuePicker } from "./folder-hue-picker";

const iconIds = Object.keys(folderIcons) as FolderIconId[];

export function FolderIconPicker({
	value,
	onChange,
	disabled,
}: {
	value: FolderAppearance;
	onChange: (choice: FolderAppearance) => void;
	disabled: boolean;
}) {
	const { t } = useTranslation();
	const labelId = useId();
	const hintId = useId();
	const colorLabel = t("components.portfolio.folder.icon.color");
	const defaultLabel = t("components.portfolio.folder.icon.default_color");

	return (
		<FieldSet disabled={disabled} aria-describedby={hintId} className="gap-2">
			<FieldLegend id={labelId} variant="label" className="mb-2">
				{t("components.portfolio.folder.icon.label")}
			</FieldLegend>
			<div className="flex flex-wrap gap-2">
				{iconIds.map((id) => {
					const Icon = folderIcons[id];
					const label = t(`components.portfolio.folder.icon.options.${id}`);
					return (
						<Button
							asChild
							key={id}
							size="icon-xl"
							variant={value.icon === id ? "default" : "outline"}
							className="folder-icon-choice relative size-11 transition-transform duration-100 ease-out active:not-aria-[haspopup]:translate-y-0 has-checked:hover:bg-primary has-checked:hover:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:pointer-events-none has-disabled:opacity-50"
						>
							<label title={label}>
								<input
									type="radio"
									name={labelId}
									checked={value.icon === id}
									value={id}
									aria-label={label}
									disabled={disabled}
									onChange={() => onChange({ ...value, icon: id })}
									className="absolute inset-0 size-full cursor-pointer opacity-0"
								/>
								<Icon aria-hidden="true" className="size-5" />
							</label>
						</Button>
					);
				})}
			</div>
			<div className="mt-2 flex flex-wrap items-center justify-between gap-2">
				<span className="text-sm font-medium">{colorLabel}</span>
				<Popover>
					<PopoverTrigger asChild>
						<Button
							type="button"
							variant="outline"
							size="xl"
							disabled={disabled}
							aria-label={`${colorLabel}, ${value.color ?? defaultLabel}`}
						>
							<span
								aria-hidden="true"
								className="size-4 rounded-full border border-foreground/20 bg-input"
								style={{ backgroundColor: value.color ?? undefined }}
							/>
							{value.color?.toUpperCase() ?? defaultLabel}
							<IconChevronBottom aria-hidden="true" className="size-4" />
						</Button>
					</PopoverTrigger>
					<PopoverContent
						align="end"
						aria-label={colorLabel}
						className="z-[100] flex w-64 max-w-[calc(100vw-2rem)] flex-col items-center gap-3 p-4"
					>
						<FolderHuePicker
							value={value}
							onChange={onChange}
							disabled={disabled}
						/>
						<Button
							type="button"
							size="xl"
							variant="outline"
							disabled={disabled || value.color === null}
							onClick={() => onChange({ ...value, color: null })}
						>
							{t("components.portfolio.folder.icon.reset_color")}
						</Button>
					</PopoverContent>
				</Popover>
			</div>
			<FieldDescription id={hintId}>
				{t("components.portfolio.folder.icon.hint")}
			</FieldDescription>
		</FieldSet>
	);
}
