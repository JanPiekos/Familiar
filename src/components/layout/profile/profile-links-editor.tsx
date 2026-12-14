import { IconPlusLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlusLarge";
import { ScrollShadow } from "@heroui/react";
import { useLayoutEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PROFILE_LIMITS, profileLinksSchema } from "@/schemas/user/profile";
import type { ProfileLink } from "@/types/user";
import { ProfileLinkInput, ProfileRemoveButton } from "./profile-fields";
import { SortableProfileRows } from "./sortable-profile-rows";

export function ProfileLinksEditor({
	links,
	onChange,
	invalid,
	scrollable = false,
}: {
	links: ProfileLink[];
	onChange: (links: ProfileLink[]) => void;
	invalid?: boolean;
	scrollable?: boolean;
}) {
	const { t } = useTranslation();
	const viewport = useRef<HTMLDivElement>(null);
	const previousCount = useRef(links.length);
	useLayoutEffect(() => {
		const list = viewport.current;
		if (list && links.length > previousCount.current) {
			list.scrollTop = list.scrollHeight;
		}
		previousCount.current = links.length;
	}, [links.length]);

	const rows = (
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
				const error = invalid && !profileLinksSchema.safeParse([link]).success;
				return (
					<div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 @lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]">
						<ProfileLinkInput
							aria-label={t("settings.payment_links.label") + " " + (index + 1)}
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
	);

	return (
		<section
			className={cn(
				"@container min-w-0 gap-3",
				scrollable ? "flex flex-1 flex-col" : "grid",
			)}
		>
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
			{scrollable ? (
				<ScrollShadow
					ref={viewport}
					size={24}
					role="region"
					aria-label={t("community.links")}
					className="-m-1 h-0 min-h-[clamp(7.5rem,100dvh-35rem,14.5rem)] flex-auto scroll-py-6 overflow-x-hidden overscroll-contain p-1 [--scrollbar-gutter:stable]"
				>
					{rows}
				</ScrollShadow>
			) : (
				rows
			)}
			{invalid && (
				<p role="alert" className="text-sm text-destructive">
					{t("community.badLinks")}
				</p>
			)}
		</section>
	);
}
