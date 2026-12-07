import { IconFolder1 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconFolder1";
import { IconPaintBrush } from "@central-icons-react/round-filled-radius-3-stroke-2/IconPaintBrush";
import { IconImages1 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconImages1";
import { IconStar } from "@central-icons-react/round-filled-radius-3-stroke-2/IconStar";
import { IconHeart } from "@central-icons-react/round-filled-radius-3-stroke-2/IconHeart";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { FieldDescription, FieldLegend, FieldSet } from "@/components/ui/field";
import {
	folderIcons,
	type FolderAppearance,
	type FolderIconId,
} from "@/lib/folder-icons";
import { FolderHuePicker } from "./folder-hue-picker";

const filledIcons = { folder: IconFolder1, brush: IconPaintBrush, image: IconImages1, star: IconStar, heart: IconHeart };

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

	return (
		<div className="min-w-0 space-y-3">
			<FieldSet disabled={disabled} aria-describedby={hintId} className="gap-2">
				<FieldLegend id={labelId} variant="label" className="mb-2">
					{t("components.portfolio.folder.icon.label")}
				</FieldLegend>
				<div className="flex flex-wrap gap-2">
					{iconIds.map((id) => {
						const Icon = value.icon === id ? filledIcons[id] : folderIcons[id];
						const label = t(`components.portfolio.folder.icon.options.${id}`);
						return (
							<Button
								asChild
								key={id}
								size="icon-xl"
								variant={value.icon === id ? "default" : "outline"}
								className="folder-icon-choice relative size-11 transition-transform duration-100 ease-out active:not-aria-[haspopup]:translate-y-0 has-checked:hover:bg-primary has-checked:hover:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50"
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
										className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
									/>
									<Icon aria-hidden="true" className="size-5" />
								</label>
							</Button>
						);
					})}
				</div>
			</FieldSet>
			<FolderHuePicker value={value} onChange={onChange} disabled={disabled} />
			<FieldDescription id={hintId}>
				{t("components.portfolio.folder.icon.hint")}
			</FieldDescription>
		</div>
	);
}
