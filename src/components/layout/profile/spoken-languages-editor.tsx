import { languageNamesFor } from "@/lib/formatters";
import { IconPlusLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlusLarge";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { levels, PROFILE_LIMITS } from "@/schemas/user/profile";
import type { SpokenLanguage } from "@/types/user";
import { LanguageCombobox, ProfileCombobox } from "./profile-combobox";
import { ProfileRemoveButton } from "./profile-fields";
import { SortableProfileRows } from "./sortable-profile-rows";

export function SpokenLanguagesEditor({
	rows,
	onChange,
	invalid,
}: {
	rows: SpokenLanguage[];
	onChange: (rows: SpokenLanguage[]) => void;
	invalid: boolean;
}) {
	const { t, i18n } = useTranslation();
	const names = languageNamesFor(i18n.resolvedLanguage || i18n.language);
	function dragLabel({ locale }: SpokenLanguage, index: number) {
		const fallback = t("community.language") + " " + (index + 1);
		if (!locale) return fallback;
		try {
			return names.of(locale) ?? fallback;
		} catch {
			return fallback;
		}
	}
	return (
		<section className="@container grid min-w-0 gap-3">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h4 className="text-sm font-semibold">
					{t("components.profile.details.languages")}{" "}
					<span className="text-xs text-muted-foreground">
						{rows.length} / {PROFILE_LIMITS.languages}
					</span>
				</h4>
				<Button
					type="button"
					size="responsive-xl"
					className="@max-[20rem]:w-12 @max-[20rem]:px-0"
					title={t("community.addLanguage")}
					variant="secondary"
					disabled={rows.length >= PROFILE_LIMITS.languages}
					onClick={() =>
						onChange([...rows, { locale: "", experience: "basic" }])
					}
				>
					<IconPlusLarge aria-hidden="true" />
					<span className="@max-[20rem]:sr-only">
						{t("community.addLanguage")}
					</span>
				</Button>
			</div>
			<SortableProfileRows
				rows={rows}
				onChange={onChange}
				limit={PROFILE_LIMITS.languages}
				label={dragLabel}
			>
				{(row, index, remove) => {
					const update = (patch: Partial<SpokenLanguage>) =>
						onChange(
							rows.map((item, i) =>
								index === i ? { ...item, ...patch } : item,
							),
						);
					return (
						<div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 @min-[26rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
							<LanguageCombobox
								label={t("community.language") + " " + (index + 1)}
								value={row.locale}
								excluded={rows
									.filter((_, i) => i !== index)
									.map((item) => item.locale)}
								onChange={(locale) => update({ locale })}
							/>
							<ProfileCombobox
								className="col-span-full @min-[26rem]:col-span-1"
								label={t("community.level") + " " + (index + 1)}
								value={row.experience}
								options={levels.map((level) => ({
									value: level,
									label: t(`components.profile.languages.levels.${level}`),
								}))}
								onChange={(experience) =>
									update({
										experience: experience as SpokenLanguage["experience"],
									})
								}
							/>
							<ProfileRemoveButton
								className="col-start-2 row-start-1 @min-[26rem]:col-start-3"
								label={t("community.remove") + " " + (row.locale || index + 1)}
								onRemove={remove}
							/>
						</div>
					);
				}}
			</SortableProfileRows>
			{invalid && (
				<p role="alert" className="text-sm text-destructive">
					{t("community.badLanguages")}
				</p>
			)}
		</section>
	);
}
