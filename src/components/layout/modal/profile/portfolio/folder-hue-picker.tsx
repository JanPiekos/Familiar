import { IconRotate360Left } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconRotate360Left";
import { useMemo, useState } from "react";
import {
	type Color,
	ColorSlider,
	ColorThumb,
	SliderTrack,
} from "react-aria-components/ColorSlider";
// import { ColorWheel, ColorWheelTrack } from "react-aria-components/ColorWheel";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { getUserAccentStylesFromHex } from "@/lib/colors";
import { folderIcons, type FolderAppearance } from "@/lib/folder-icons";

const thumbClass =
	"size-6 rounded-full border-[3px] border-white shadow-[0_0_0_1px_black] data-[focus-visible]:outline-2 data-[focus-visible]:outline-offset-2 data-[focus-visible]:outline-ring";

export function FolderHuePicker({
	value,
	onChange,
	disabled,
}: {
	value: FolderAppearance;
	onChange: (choice: FolderAppearance) => void;
	disabled: boolean;
}) {
	const { t } = useTranslation();
	const label = t("components.portfolio.folder.icon.color");
	const [draft, setDraft] = useState<Color | null>(null);
	// Both ends of the slider are red. Keep the chosen hue while editing.
	const color =
		draft && draft.toString("hex") === value.color
			? draft
			: (value.color ?? "hsl(0, 75%, 50%)");
	function selectColor(next: Color) {
		setDraft(next);
		onChange({ ...value, color: next.toString("hex") });
	}
	const controls = {
		"aria-label": label,
		value: color,
		onChange: selectColor,
		onChangeEnd: selectColor,
		isDisabled: disabled,
	};
	const { avatarBgStyle, avatarForegroundStyle } = useMemo(
		() => getUserAccentStylesFromHex(value.color),
		[value.color],
	);
	const Icon = folderIcons[value.icon];
	const preview = (
		<span
			aria-hidden="true"
			className="grid size-10 shrink-0 place-items-center rounded-full"
			style={{ ...avatarBgStyle, ...avatarForegroundStyle }}
		>
			<Icon className="size-5" />
		</span>
	);
	return (
		<div className="flex w-full flex-col gap-3">
			<span className="text-sm font-medium">{label}</span>
			<ColorSlider
				{...controls}
				colorSpace="hsl"
				channel="hue"
				className="w-full px-3 data-disabled:cursor-not-allowed"
			>
				<SliderTrack className="relative h-6 w-full rounded-full">
					<ColorThumb className={`${thumbClass} top-1/2`} />
				</SliderTrack>
			</ColorSlider>
			{/* Alternative wheel layout for the slider row above.
				<ColorWheel
					{...controls}
					outerRadius={66}
					innerRadius={44}
					className="relative mx-auto"
				>
					<ColorWheelTrack />
					<span className="pointer-events-none absolute inset-0 grid place-items-center">
						{preview}
					</span>
					<ColorThumb className={thumbClass} />
				</ColorWheel>
			*/}
			<div className="flex flex-wrap items-center justify-between gap-2">
				{preview}
				<Button
					type="button"
					size="lg"
					variant="ghost"
					disabled={disabled || value.color === null}
					onClick={() => onChange({ ...value, color: null })}
				>
					<IconRotate360Left aria-hidden="true" />
					{t("components.portfolio.folder.icon.reset_color")}
				</Button>
			</div>
		</div>
	);
}
