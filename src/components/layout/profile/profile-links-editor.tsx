import { IconPlusLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlusLarge";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { PROFILE_LIMITS, profileLinksSchema } from "@/schemas/user/profile";
import type { ProfileLink } from "@/types/user";
import { ProfileLinkInput, ProfileRemoveButton } from "./profile-fields";
import { SortableProfileRows } from "./sortable-profile-rows";

export function ProfileLinksEditor({
	links,
	onChange,
	invalid,
}: {
	links: ProfileLink[];
	onChange: (links: ProfileLink[]) => void;
	invalid?: boolean;
}) {
	const { t } = useTranslation();
	return (
		<section className="@container grid min-w-0 gap-3">
			<div className="flex items-center justify-between gap-2">
				<h4 className="text-sm font-semibold">
					{t("community.links")}{" "}
					<span className="text-xs text-muted-foreground">
						{links.length} / {PROFILE_LIMITS.links}
					</span>
				</h4>
				<Button
					type="button"
					size="responsive-xl"
					className="@max-[20rem]:w-12 @max-[20rem]:px-0"
					title={t("settings.payment_links.add")}
					variant="secondary"
					disabled={links.length >= PROFILE_LIMITS.links}
					onClick={() => onChange([...links, { label: "", url: "" }])}
				>
					<IconPlusLarge aria-hidden="true" />
					<span className="@max-[20rem]:sr-only">
						{t("settings.payment_links.add")}
					</span>
				</Button>
			</div>
			<SortableProfileRows
				rows={links}
				onChange={onChange}
				limit={PROFILE_LIMITS.links}
				label={(link, index) =>
					link.label.trim() ||
					link.url ||
					t("settings.payment_links.number", { count: index + 1 })
				}
			>
				{(link, index, remove) => {
					const update = (patch: Partial<ProfileLink>) =>
						onChange(
							links.map((row, i) => (i === index ? { ...row, ...patch } : row)),
						);
					const error =
						invalid && !profileLinksSchema.safeParse([link]).success;
					return (
						<div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 @lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]">
							<ProfileLinkInput
								aria-label={
									t("settings.payment_links.label") + " " + (index + 1)
								}
								placeholder={t("settings.payment_links.label")}
								value={link.label}
								aria-invalid={error}
								onChange={(e) => update({ label: e.target.value })}
							/>
							<ProfileLinkInput
								type="url"
								className="col-span-full @lg:col-span-1"
								autoComplete="off"
								autoCapitalize="none"
								spellCheck={false}
								aria-label={t("community.url") + " " + (index + 1)}
								placeholder="https://"
								value={link.url}
								aria-invalid={error}
								onChange={(e) => update({ url: e.target.value })}
							/>
							<ProfileRemoveButton
								className="col-start-2 row-start-1 @lg:col-start-3"
								label={t("community.remove") + " " + (link.label || index + 1)}
								onRemove={remove}
							/>
						</div>
					);
				}}
			</SortableProfileRows>
			{invalid && (
				<p role="alert" className="text-sm text-destructive">
					{t("community.badLinks")}
				</p>
			)}
		</section>
	);
}
