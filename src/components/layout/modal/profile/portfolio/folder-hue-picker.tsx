import { useMemo, useState } from "react";
import {
	type Color,
	ColorSlider,
	ColorThumb,
	SliderTrack,
} from "react-aria-components/ColorSlider";
import { ColorWheel, ColorWheelTrack } from "react-aria-components/ColorWheel";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
		<Tabs defaultValue="slider" className="w-full gap-3">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<span className="text-sm font-medium">{label}</span>
				<TabsList aria-label={label} className="h-9">
					<TabsTrigger value="slider" disabled={disabled} className="px-3">
						{t("components.portfolio.folder.icon.slider")}
					</TabsTrigger>
					<TabsTrigger value="wheel" disabled={disabled} className="px-3">
						{t("components.portfolio.folder.icon.wheel")}
					</TabsTrigger>
				</TabsList>
			</div>
			<TabsContent value="slider">
				<div className="flex items-center gap-4 pe-3">
					{preview}
					<ColorSlider
						{...controls}
						colorSpace="hsl"
						channel="hue"
						className="min-w-0 flex-1"
					>
						<SliderTrack className="relative h-6 w-full rounded-full">
							<ColorThumb className={`${thumbClass} top-1/2`} />
						</SliderTrack>
					</ColorSlider>
				</div>
			</TabsContent>
			<TabsContent value="wheel">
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
			</TabsContent>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<span className="text-xs text-muted-foreground tabular-nums">
					{value.color?.toUpperCase() ??
						t("components.portfolio.folder.icon.default_color")}
				</span>
				<Button
					type="button"
					size="lg"
					variant="ghost"
					disabled={disabled || value.color === null}
					onClick={() => onChange({ ...value, color: null })}
				>
					{t("components.portfolio.folder.icon.reset_color")}
				</Button>
			</div>
		</Tabs>
	);
}
