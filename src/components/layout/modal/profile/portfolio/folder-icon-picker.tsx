import { useId } from "react";
import { useTranslation } from "react-i18next";
import { FieldDescription, FieldLegend, FieldSet } from "@/components/ui/field";
import { folderIcons, type FolderIconId } from "@/lib/folder-icons";

const iconIds = Object.keys(folderIcons) as FolderIconId[];

export function FolderIconPicker({
	value,
	onChange,
	disabled,
}: {
	value: FolderIconId;
	onChange: (icon: FolderIconId) => void;
	disabled: boolean;
}) {
	const { t } = useTranslation();
	const groupId = useId();
	const hintId = `${groupId}-hint`;

	return (
		<FieldSet disabled={disabled} aria-describedby={hintId} className="gap-2">
			<FieldLegend variant="label" className="mb-2">
				{t("components.portfolio.folder.icon.label")}
			</FieldLegend>
			<div className="flex flex-wrap gap-2">
				{iconIds.map((id) => {
					const Icon = folderIcons[id];
					const label = t(`components.portfolio.folder.icon.options.${id}`);
					return (
						<label key={id} title={label} className="relative">
							<input
								type="radio"
								name={groupId}
								value={id}
								checked={value === id}
								onChange={() => onChange(id)}
								aria-label={label}
								className="peer sr-only"
							/>
							<span className="grid size-11 cursor-pointer place-items-center rounded-full bg-muted text-muted-foreground transition-colors hover:text-foreground peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring peer-disabled:cursor-default peer-disabled:opacity-50">
								<Icon aria-hidden="true" className="size-5" />
							</span>
						</label>
					);
				})}
			</div>
			<FieldDescription id={hintId}>
				{t("components.portfolio.folder.icon.hint")}
			</FieldDescription>
		</FieldSet>
	);
}
