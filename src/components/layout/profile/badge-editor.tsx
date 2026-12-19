import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { type ReactNode, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import {
	closestCenter,
	DndContext,
	KeyboardSensor,
	PointerSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import {
	horizontalListSortingStrategy,
	SortableContext,
	type SortingStrategy,
	sortableKeyboardCoordinates,
	useSortable,
	rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { IconChevronLeft } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronLeft";
import { IconChevronRight } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronRight";
import { IconCrossLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossLarge";
import { IconDotGrid2x3 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconDotGrid2x3";
import { IconDotGrid1x3HorizontalTight } from "@central-icons-react/round-filled-radius-3-stroke-2/IconDotGrid1x3HorizontalTight";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
	normalizeProfileBadges,
	PROFILE_BADGE_LIMIT,
	type ProfileBadgeId,
} from "@/lib/profile-badges";
import {
	BadgeEmblem,
	BadgeNameMarks,
	BadgeTooltip,
	useBadgeLabel,
} from "./badge-showcase";

import {
	BadgeCollectionEmpty,
	BadgeCollectionFilters,
	useBadgeCollectionFilter,
} from "./badge-collection";

const sortBadgeRows: SortingStrategy = (args) => {
	const first = args.rects[0];
	return first && args.rects.every((rect) => rect.top === first.top)
		? horizontalListSortingStrategy(args)
		: rectSortingStrategy(args);
};

function SortableBadgeRow({
	id,
	highlighted,
	disabled,
	children,
}: {
	id: ProfileBadgeId;
	highlighted: boolean;
	disabled: boolean;
	children: ReactNode;
}) {
	const { t } = useTranslation();
	const label = useBadgeLabel(id);
	const {
		attributes,
		listeners,
		setNodeRef,
		setActivatorNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({ id, disabled });
	return (
		<li
			ref={setNodeRef}
			style={{
				transform: CSS.Translate.toString(transform),
				transition,
				position: "relative",
				zIndex: isDragging ? 1 : undefined,
			}}
			className={cn(
				"flex min-h-10 min-w-0 max-w-full items-center gap-1 rounded-full border bg-card px-1 py-px",
				highlighted && "border-primary/50! bg-muted/40",
				isDragging && "shadow-md",
			)}
		>
			<button
				type="button"
				{...attributes}
				{...listeners}
				ref={setActivatorNodeRef}
				data-badge-dragging={isDragging || undefined}
				onPointerDownCapture={(event) => {
					if (event.isPrimary && event.button === 0)
						event.currentTarget.setPointerCapture(event.pointerId);
				}}
				disabled={disabled}
				aria-label={t("profile_badges.drag", { name: label })}
				className="flex size-8 shrink-0 touch-none cursor-grab! items-center justify-center rounded-full text-muted-foreground/60 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing! disabled:cursor-not-allowed! [&_svg]:pointer-events-none pointer-coarse:size-11"
			>
				<IconDotGrid2x3 mode="raw" className="size-5" />
			</button>
			{children}
		</li>
	);
}

type BadgePickerProps = {
	value: ProfileBadgeId[];
	available: ProfileBadgeId[];
	displayName: string;
	onChange: (ids: ProfileBadgeId[]) => void;
	disabled?: boolean;
	localPreview?: boolean;
};

export function ProfileBadgePicker({
	value,
	available,
	displayName,
	onChange,
	disabled = false,
	localPreview = false,
}: BadgePickerProps) {
	const { t } = useTranslation();
	const dndId = useId();
	const titleId = useId();
	const sensors = useSensors(
		useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		}),
	);
	const [replaceSlot, setReplaceSlot] = useState<ProfileBadgeId | null>(null);
	const [candidate, setCandidate] = useState<ProfileBadgeId | null>(null);
	const [announcement, setAnnouncement] = useState("");
	const selected = normalizeProfileBadges(value, available);
	const remaining = available.filter((id) => !selected.includes(id));
	const collectionFilter = useBadgeCollectionFilter(remaining);
	const replacing = replaceSlot !== null && selected.includes(replaceSlot);
	const pending = candidate !== null && remaining.includes(candidate);
	const full = selected.length === PROFILE_BADGE_LIMIT;
	const label = (id: ProfileBadgeId) => t(`profile_badges.catalog.${id}.label`);
	function resetReplacement() {
		setReplaceSlot(null);
		setCandidate(null);
	}
	function change(ids: ProfileBadgeId[]) {
		onChange(ids);
		resetReplacement();
	}
	function move(id: ProfileBadgeId, target: number) {
		const from = selected.indexOf(id);
		if (
			disabled ||
			from < 0 ||
			target < 0 ||
			target >= selected.length ||
			from === target
		)
			return;
		const next = [...selected];
		next.splice(from, 1);
		next.splice(target, 0, id);
		change(next);
		setAnnouncement(
			t("profile_badges.moved", { name: label(id), position: target + 1 }),
		);
	}
	function choose(id: ProfileBadgeId) {
		if (disabled || !remaining.includes(id)) return;
		if (replacing)
			change(
				selected.map((current) => (current === replaceSlot ? id : current)),
			);
		else if (full) {
			setCandidate(candidate === id ? null : id);
			setReplaceSlot(null);
		} else change([...selected, id]);
	}
	function selectSlot(id: ProfileBadgeId) {
		if (disabled) return;
		if (pending && candidate)
			change(selected.map((current) => (current === id ? candidate : current)));
		else {
			setReplaceSlot(replaceSlot === id ? null : id);
			setCandidate(null);
		}
	}
	return (
		<section className="space-y-4 border-t pt-6" aria-labelledby={titleId}>
			<div className="settings-copy flex items-start justify-between gap-4">
				<div>
					<h3 id={titleId} className="text-base font-semibold text-foreground">
						{t("profile_badges.title")}
					</h3>
					<p className="mt-1 text-sm leading-relaxed text-muted-foreground">
						{t("profile_badges.description")}
					</p>
				</div>
				<span className="shrink-0 text-xs leading-5 tabular-nums text-muted-foreground">
					{selected.length} / {PROFILE_BADGE_LIMIT}
				</span>
			</div>
			{!localPreview && (
				<div
					className="flex items-center gap-2 text-sm font-semibold"
					aria-label={t("profile_badges.name_preview")}
				>
					{displayName}
					<BadgeNameMarks ids={selected} />
				</div>
			)}
			<div
				data-slot="pinned-profile-badges"
				role="group"
				aria-label={t("profile_badges.browse.pinned")}
				className="space-y-2"
			>
				<p className="settings-copy text-xs font-medium text-muted-foreground">
					{t("profile_badges.browse.featured")}
				</p>
				{selected.length ? (
					<div className="@container">
						<DndContext
							id={dndId}
							sensors={sensors}
							collisionDetection={closestCenter}
							onDragEnd={({ active, over }) => {
								if (over)
									move(
										active.id as ProfileBadgeId,
										selected.indexOf(over.id as ProfileBadgeId),
									);
							}}
							accessibility={{
								screenReaderInstructions: {
									draggable: t("profile_badges.drag_instructions"),
								},
							}}
						>
							<SortableContext items={selected} strategy={sortBadgeRows}>
								<ol
									className="m-0! grid list-none! gap-2 p-0! @lg:grid-cols-2 @2xl:flex @2xl:items-center"
									aria-label={t("profile_badges.order")}
								>
									{selected.map((id, index) => (
										<SortableBadgeRow
											key={id}
											id={id}
											disabled={disabled}
											highlighted={replaceSlot === id || pending}
										>
											<BadgeTooltip id={id}>
												<button
													type="button"
													disabled={disabled}
													aria-pressed={replaceSlot === id}
													aria-label={t("profile_badges.replace", {
														name: label(id),
													})}
													onClick={() => selectSlot(id)}
													className="flex min-h-8 min-w-0 grow items-center gap-1.5 rounded-full text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11"
												>
													<BadgeEmblem id={id} className="size-6" />
													<span className="truncate">{label(id)}</span>
												</button>
											</BadgeTooltip>
											<DropdownMenu modal={false}>
												<DropdownMenuTrigger asChild>
													<Button
														type="button"
														variant="ghost"
														size="icon"
														disabled={disabled}
														aria-label={t("profile_badges.options", {
															name: label(id),
														})}
														className="text-muted-foreground hover:text-foreground aria-expanded:text-foreground pointer-coarse:size-11"
													>
														<IconDotGrid1x3HorizontalTight
															mode="raw"
															className="size-5"
														/>
													</Button>
												</DropdownMenuTrigger>
												<DropdownMenuContent align="end">
													<DropdownMenuItem
														disabled={index === 0}
														onSelect={() => move(id, index - 1)}
													>
														<IconChevronLeft />
														{t("profile_badges.move_earlier", {
															name: label(id),
														})}
													</DropdownMenuItem>
													<DropdownMenuItem
														disabled={index === selected.length - 1}
														onSelect={() => move(id, index + 1)}
													>
														<IconChevronRight />
														{t("profile_badges.move_later", {
															name: label(id),
														})}
													</DropdownMenuItem>
													<DropdownMenuSeparator />
													<DropdownMenuItem
														onSelect={() =>
															change(
																selected.filter((current) => current !== id),
															)
														}
													>
														<IconCrossLarge />
														{t("profile_badges.hide", { name: label(id) })}
													</DropdownMenuItem>
												</DropdownMenuContent>
											</DropdownMenu>
										</SortableBadgeRow>
									))}
								</ol>
							</SortableContext>
						</DndContext>
					</div>
				) : (
					<p className="settings-copy text-xs text-muted-foreground">
						{t("profile_badges.empty")}
					</p>
				)}
			</div>
			<div className="space-y-3">
				<div className="settings-copy flex items-baseline justify-between gap-3">
					<p className="text-sm font-medium text-foreground" aria-live="polite">
						<BadgePickerStatus
							candidate={pending ? candidate : null}
							replaceSlot={replacing ? replaceSlot : null}
							full={full}
						/>
					</p>
					{(pending || replacing) && (
						<button
							type="button"
							onClick={resetReplacement}
							className="icon-row-4 inline-flex shrink-0 gap-1 text-xs underline underline-offset-2"
						>
							<IconCrossMedium aria-hidden="true" className="size-4" />
							{t("common.cancel", "Cancel")}
						</button>
					)}
				</div>
				<BadgeCollectionFilters filter={collectionFilter} disabled={disabled} />
				<div
					role="region"
					aria-label={t("profile_badges.browse.available_results")}
					tabIndex={0}
					className="-m-1 max-h-72 overflow-y-auto overscroll-contain rounded-2xl p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					{collectionFilter.filtered.length ? (
						<div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2">
							{collectionFilter.filtered.map((id) => (
								<BadgeTooltip id={id} key={id}>
									<button
										type="button"
										disabled={disabled}
										aria-pressed={candidate === id}
										aria-label={t("profile_badges.show_badge", {
											name: label(id),
										})}
										onClick={() => choose(id)}
										className={cn(
											"icon-row-7 flex min-h-13 min-w-0 gap-2 text-sm leading-5 rounded-full border border-border bg-card px-3 py-1.5 text-left outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
											candidate === id &&
												"border-primary/50 bg-primary/6 ring-1 ring-primary/40",
										)}
									>
										<BadgeEmblem id={id} className="size-7" />
										<span className="row-copy min-w-0 [overflow-wrap:anywhere]">
											<span className="block text-sm font-semibold leading-5 text-foreground">
												{label(id)}
											</span>
											<span className="mt-0.5 block text-xs leading-4 text-muted-foreground">
												{t(`profile_badges.catalog.${id}.description`)}
											</span>
										</span>
									</button>
								</BadgeTooltip>
							))}
						</div>
					) : (
						<BadgeCollectionEmpty
							onReset={collectionFilter.reset}
							isFiltered={collectionFilter.isFiltered}
						/>
					)}
				</div>
			</div>
			<div className="space-y-1 text-xs leading-5 text-muted-foreground">
				{available.includes("premium") && (
					<p>{t("profile_badges.premium_hint")}</p>
				)}
				{localPreview && <p>{t("profile_badges.local_notice")}</p>}
			</div>
			<p role="status" className="sr-only">
				{announcement}
			</p>
		</section>
	);
}

function BadgePickerStatus({
	candidate,
	replaceSlot,
	full,
}: {
	candidate: ProfileBadgeId | null;
	replaceSlot: ProfileBadgeId | null;
	full: boolean;
}) {
	const { t } = useTranslation();
	const label = (id: ProfileBadgeId) => t(`profile_badges.catalog.${id}.label`);
	if (candidate)
		return t("profile_badges.replace_with", { name: label(candidate) });
	if (replaceSlot)
		return t("profile_badges.replacing", { name: label(replaceSlot) });
	return t(full ? "profile_badges.full" : "profile_badges.available");
}
