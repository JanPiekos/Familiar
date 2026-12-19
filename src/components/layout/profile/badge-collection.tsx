import { matchesSearchText } from "@/lib/search";
import { PROFILE_BADGE_CATALOG } from "@/components/layout/profile/badge-catalog";
import { IconEraser } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEraser";
import { IconChevronRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronRight";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconMagnifyingGlass } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMagnifyingGlass";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "@/components/ui/input-group";
import {
	PROFILE_BADGE_CATEGORIES,
	PROFILE_BADGE_PREVIEW_LIMIT,
	type ProfileBadgeCategory,
	type ProfileBadgeId,
} from "@/lib/profile-badges";
import { cn } from "@/lib/utils";
import { BadgeEmblem, BadgeShowcase, BadgeTooltip } from "./badge-showcase";

import { IconGrid } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconGrid";
import { IconCrown } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrown";
import { IconPeopleCircle } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPeopleCircle";
import { IconMedal } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMedal";

const categoryIcons = {
	all: IconGrid,
	membership: IconCrown,
	community: IconPeopleCircle,
	achievements: IconMedal,
};

type CategoryFilter = "all" | ProfileBadgeCategory;

function searchableText(value: string) {
	return value.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase();
}

/** Search and categories only narrow the collection, never the pinned selection. */
export function useBadgeCollectionFilter(ids: ProfileBadgeId[]) {
	const { t } = useTranslation();
	const [search, setSearch] = useState("");
	const [category, setCategory] = useState<CategoryFilter>("all");
	const query = searchableText(search.trim());
	const filtered = ids.filter((id) => {
		const badge = PROFILE_BADGE_CATALOG[id];
		if (category !== "all" && badge.category !== category) return false;
		const text = [
			id,
			badge.label,
			t(`profile_badges.catalog.${id}.label`, badge.label),
			t(`profile_badges.catalog.${id}.description`, badge.description),
			t(`profile_badges.catalog.${id}.detail`, badge.detail),
		].join(" ");
		return matchesSearchText(searchableText(text), query);
	});
	return {
		search,
		setSearch,
		category,
		setCategory,
		filtered,
		isFiltered: Boolean(search.trim()) || category !== "all",
		reset: () => {
			setSearch("");
			setCategory("all");
		},
	};
}

export function BadgeCollectionFilters({
	filter,
	disabled = false,
}: {
	filter: ReturnType<typeof useBadgeCollectionFilter>;
	disabled?: boolean;
}) {
	const { t } = useTranslation();
	const inputId = useId();
	return (
		<div className="space-y-3">
			<label htmlFor={inputId} className="sr-only">
				{t("profile_badges.browse.search")}
			</label>
			<InputGroup className="h-11 lg:h-10">
				<InputGroupAddon>
					<IconMagnifyingGlass aria-hidden="true" />
				</InputGroupAddon>
				<InputGroupInput
					id={inputId}
					className="h-full text-base lg:text-sm"
					type="search"
					autoComplete="off"
					value={filter.search}
					disabled={disabled}
					onChange={(event) => filter.setSearch(event.target.value)}
					placeholder={t("profile_badges.browse.search")}
				/>
			</InputGroup>
			<div
				role="group"
				aria-label={t("profile_badges.browse.categories")}
				className="flex flex-wrap gap-1.5"
			>
				{(["all", ...PROFILE_BADGE_CATEGORIES] as const).map((category) => {
					const Icon = categoryIcons[category];
					return (
						<Button
							key={category}
							type="button"
							variant={filter.category === category ? "secondary" : "outline"}
							disabled={disabled}
							aria-pressed={filter.category === category}
							onClick={() => filter.setCategory(category)}
							className={cn(
								"gap-1.5 px-3 text-sm font-medium aria-pressed:ring-1 aria-pressed:ring-foreground/30 pointer-coarse:min-h-11",
								filter.category !== category &&
									"text-muted-foreground hover:text-foreground",
							)}
						>
							<Icon aria-hidden="true" />
							{t(`profile_badges.browse.category.${category}`)}
						</Button>
					);
				})}
			</div>
		</div>
	);
}

export function BadgeCollectionEmpty({
	onReset,
	isFiltered,
}: {
	onReset: () => void;
	isFiltered: boolean;
}) {
	const { t } = useTranslation();
	return (
		<div className="flex flex-col items-center gap-3 rounded-full border bg-card p-4 text-center sm:flex-row sm:text-left">
			<p className="min-w-0 flex-1 text-sm leading-relaxed text-muted-foreground">
				{t(
					isFiltered
						? "profile_badges.browse.no_results"
						: "profile_badges.browse.all_featured",
				)}
			</p>
			{isFiltered && (
				<Button
					type="button"
					variant="outline"
					onClick={onReset}
					className="min-w-16 px-3 pointer-coarse:min-h-11"
				>
					<IconEraser aria-hidden="true" />
					{t("profile_badges.browse.reset")}
				</Button>
			)}
		</div>
	);
}

function BadgeCollectionContent({
	ids,
	displayName,
}: {
	ids: ProfileBadgeId[];
	displayName: string;
}) {
	const { t } = useTranslation();
	const filter = useBadgeCollectionFilter(ids);
	return (
		<DialogContent
			showCloseButton={false}
			className="flex h-[min(36rem,calc(100dvh-2rem))] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-2xl"
		>
			<header className="flex shrink-0 items-start justify-between gap-4 border-b px-5 py-4 sm:px-6">
				<div>
					<DialogTitle className="text-lg font-semibold text-foreground">
						{t("profile_badges.browse.title")}
					</DialogTitle>
					<DialogDescription className="mt-1 text-sm leading-relaxed">
						{t("profile_badges.browse.owner", { name: displayName })}
					</DialogDescription>
				</div>
				<DialogClose asChild>
					<Button
						type="button"
						variant="ghost"
						size="icon-xl"
						className="-mr-1 shrink-0"
						aria-label={t("profile_badges.browse.close")}
					>
						<IconCrossMedium />
					</Button>
				</DialogClose>
			</header>
			<div className="shrink-0 space-y-3 px-5 pt-4 pb-3 sm:px-6">
				<BadgeCollectionFilters filter={filter} />
				<p role="status" className="text-xs tabular-nums text-muted-foreground">
					{t("profile_badges.browse.results", {
						count: filter.filtered.length,
						total: ids.length,
					})}
				</p>
			</div>
			<div
				role="region"
				aria-label={t("profile_badges.browse.results_label")}
				tabIndex={0}
				className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6 sm:pb-6"
			>
				{filter.filtered.length ? (
					<BadgeShowcase ids={filter.filtered} />
				) : (
					<BadgeCollectionEmpty
						onReset={filter.reset}
						isFiltered={filter.isFiltered}
					/>
				)}
			</div>
		</DialogContent>
	);
}

/** The About me preview stays small; the dialog always receives the full collection. */
export function ProfileBadgeCollectionPreview({
	ids,
	displayName,
	open,
	onOpenChange,
}: {
	ids: ProfileBadgeId[];
	displayName: string;
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
}) {
	const { t } = useTranslation();
	if (!ids.length) return null;
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<section aria-label={t("profile_badges.title")}>
				<div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
					<h4 className="text-sm font-semibold">{t("profile_badges.title")}</h4>
					<DialogTrigger asChild>
						<Button
							type="button"
							variant="ghost"
							size="sm"
							aria-label={t("profile_badges.browse.view_all_label", {
								count: ids.length,
							})}
							className="-me-2 gap-1 text-foreground/70 hover:text-foreground pointer-coarse:min-h-11"
						>
							<span className="max-[23rem]:hidden">
								{t("profile_badges.browse.view_all")}
							</span>
							<span className="tabular-nums">{ids.length}</span>
							<IconChevronRight aria-hidden="true" />
						</Button>
					</DialogTrigger>
				</div>
				<ul
					className="mt-1 flex list-none flex-wrap items-center min-[23rem]:gap-1"
					aria-label={t("profile_badges.collection", "All badges")}
				>
					{ids.slice(0, PROFILE_BADGE_PREVIEW_LIMIT).map((id) => (
						<li key={id} className="m-0! flex p-0!">
							<BadgeTooltip id={id}>
								<span
									role="img"
									tabIndex={0}
									aria-label={t(
										`profile_badges.catalog.${id}.label`,
										PROFILE_BADGE_CATALOG[id].label,
									)}
									data-badge-id={id}
									className="inline-flex size-9 items-center justify-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-10 min-[23rem]:pointer-coarse:size-11"
								>
									<BadgeEmblem id={id} className="size-8" />
								</span>
							</BadgeTooltip>
						</li>
					))}
				</ul>
			</section>
			<BadgeCollectionContent ids={ids} displayName={displayName} />
		</Dialog>
	);
}
