import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconTrashCan } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTrashCan";
import { HorizontalScrollShadow } from "@/components/ui/drag-scroll";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { IconAddImage } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconAddImage";
import { IconChevronBottom } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronBottom";
import { IconCrossLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossLarge";
import { IconPlusLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlusLarge";
import { IconPlusLarge as IconPlusLargeFilled } from "@central-icons-react/round-filled-radius-3-stroke-2/IconPlusLarge";
import {
	type FormEvent,
	type ReactNode,
	useEffect,
	useId,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { getTags } from "@/api/commissions";
import type { CatalogResponse } from "@/api/portfolio/catalogs/catalog-types";
import type {
	CreatePortfolioPostRequest,
	PortfolioPostResponse,
} from "@/api/portfolio/posts/post-types";
import { CreationDialogLayout } from "@/components/layout/creation-dialog-layout";
import { CreationPageLayout } from "@/components/layout/creation-page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "@/components/ui/command";
import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import {
	InputGroup,
	InputGroupInput,
	InputGroupTextArea,
} from "@/components/ui/input-group";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { useUploadPortfolioPostMedia } from "@/hooks/portfolio/use-portfolio";
import { useSingleLineText } from "@/hooks/ui/use-single-line-text";
import { cn } from "@/lib/utils";
import { IconDotGrid2x3 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconDotGrid2x3";
import { IconGifSquare } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconGifSquare";
import { IconImages1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImages1";
import { IconVideoRoll } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconVideoRoll";
import { Sortable, SortableItem, SortableItemHandle } from "@/components/reui/sortable";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import "./create-post-modal.css";

function MultiSelectPopover({
	title,
	options,
	selected,
	onChange,
	placeholder,
	emptyText,
	chipClassName,
}: {
	title: string;
	options: { label: string; value: string }[];
	selected: string[];
	onChange: (values: string[]) => void;
	placeholder: string;
	emptyText: string;
	chipClassName?: string;
}) {
	const { t } = useTranslation();
	const [open, setOpen] = useState(false);
	const { textRef, fits } = useSingleLineText<HTMLDivElement>(
		selected.length ? "row" : "text",
	);

	const toggleOption = (value: string) => {
		const newSelected = selected.includes(value)
			? selected.filter((v) => v !== value)
			: [...selected, value];
		onChange(newSelected);
	};

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<button
					type="button"
					role="combobox"
					aria-label={title}
					aria-expanded={open}
					className={cn(
						"border-input data-placeholder:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 dark:hover:bg-input/50 flex min-h-12 w-full items-center justify-between gap-2 border bg-transparent px-3 py-2 text-sm text-primary transition-[color] outline-none hover:bg-transparent focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
						fits ? "rounded-full" : "items-start rounded-2xl",
					)}
				>
					<div ref={textRef} className="flex min-w-0 flex-wrap items-center gap-1.5">
						{selected.length > 0 ? (
							selected.map((val) => {
								const label =
									options.find((opt) => opt.value === val)?.label || val;
								return (
									<Badge
										key={val}
										variant="secondary"
										className={cn(chipClassName)}
										onClick={(e) => {
											e.stopPropagation();
											toggleOption(val);
										}}
									>
										{label}
										<IconCrossLarge className="size-3 hover:text-foreground/80 cursor-pointer" />
									</Badge>
								);
							})
						) : (
							<span className="text-muted-foreground">{placeholder}</span>
						)}
					</div>
					<span className={cn(!fits && "icon-row-4 flex", !fits && selected.length > 0 && "border-y border-transparent py-0.5")}>
						<IconChevronBottom className="size-4 shrink-0 opacity-50" />
					</span>
				</button>
			</PopoverTrigger>
			<PopoverContent
				className="w-(--radix-popover-trigger-width) p-0"
				align="start"
			>
				<Command>
					<CommandInput
						placeholder={t("ui.search_value0", {
							defaultValue: "Search {{value0}}...",
							value0: title.toLowerCase(),
						})}
					/>
					<CommandEmpty>{emptyText}</CommandEmpty>
					<CommandList>
						<CommandGroup>
							{options.map((option) => {
								const isSelected = selected.includes(option.value);
								return (
									<CommandItem
										key={option.value}
										value={option.value}
										onSelect={() => toggleOption(option.value)}
										className="cursor-pointer flex items-center gap-2 group"
									>
										<Checkbox
											checked={isSelected}
											className={cn(
												"opacity-0 border-primary/12 transition-opacity",
												isSelected && "opacity-100",
												"group-hover:opacity-100",
											)}
										/>
										<span>{option.label}</span>
									</CommandItem>
								);
							})}
						</CommandGroup>
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	);
}

type DraftMediaKind = "photo" | "gif" | "video";

const mediaKindIcons = { photo: IconImages1, gif: IconGifSquare, video: IconVideoRoll };

function MediaKindIcon({ kind }: { kind: DraftMediaKind }) {
	const Icon = mediaKindIcons[kind];
	return <Icon aria-hidden="true" className="size-4" />;
}

type DraftMedia = { file: File; url: string; kind: DraftMediaKind };

function getDraftMediaKind(file: File): DraftMediaKind {
	if (file.type.startsWith("video/") || (!file.type && /\.(mp4|webm)$/i.test(file.name))) {
		return "video";
	}
	return file.type === "image/gif" || (!file.type && /\.gif$/i.test(file.name))
		? "gif"
		: "photo";
}

const getDraftMediaId = (media: DraftMedia) => media.url;
const mediaStripAutoScroll = {
	canScroll: (element: Element) => element.matches("[data-slot=sortable][data-drag-scroll]"),
	threshold: { x: 0.08, y: 0.1 },
	layoutShiftCompensation: false,
};

function PostMediaPreview({
	media,
	className,
	label,
}: {
	media: DraftMedia;
	className: string;
	label?: string;
}) {
	if (media.kind === "video") {
		return (
			<video
				key={media.url}
				src={label ? media.url : `${media.url}#t=0.1`}
				aria-label={label}
				aria-hidden={!label || undefined}
				className={className}
				preload="metadata"
				muted={!label}
				controls={Boolean(label)}
				playsInline
				draggable={false}
			/>
		);
	}
	return <img src={media.url} alt={label ?? ""} draggable={false} className={className} />;
}

interface CreatePostModalProps {
	layout?: "dialog" | "page";
	onBusyChange?: (busy: boolean) => void;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onCreatePost: (
		data: CreatePortfolioPostRequest,
	) => Promise<PortfolioPostResponse | void>;
	isCreating: boolean;
	catalogs: CatalogResponse[];
}

export function CreatePostModal({
	layout = "dialog",
	onBusyChange,
	open,
	onOpenChange,
	onCreatePost,
	isCreating,
	catalogs,
}: CreatePostModalProps) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const titleDescriptionId = useId();
	const formId = useId();
	const submitLock = useRef(false);
	const previewUrls = useRef(new Set<string>());
	const fileInput = useRef<HTMLInputElement>(null);
	const addImagesButton = useRef<HTMLButtonElement>(null);
	const captionId = useId();
	const isPage = layout === "page";
	const submitErrorId = useId();

	const [title, setTitle] = useState("");
	const [description, setDescription] = useState("");
	const [visibility, setVisibility] = useState<"PUBLIC" | "PRIVATE">("PUBLIC");
	const [selectedTags, setSelectedTags] = useState<string[]>([]);
	const [selectedContentWarnings, setSelectedContentWarnings] = useState<
		string[]
	>([]);
	const [selectedCatalogs, setSelectedCatalogs] = useState<string[]>([]);

	const [images, setImages] = useState<DraftMedia[]>([]);
	const [activeUrl, setActiveUrl] = useState<string>();
	const activeImage = images.find((image) => image.url === activeUrl) ?? images[0];
	const thumbnailRefs = useRef(new Map<string, HTMLButtonElement>());

	const [submitted, setSubmitted] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);

	const isBusy = isCreating || isSubmitting;
	useEffect(() => {
		onBusyChange?.(isBusy);
		return () => onBusyChange?.(false);
	}, [isBusy, onBusyChange]);
	const handleOpenChange = (nextOpen: boolean) => {
		if (!isBusy) onOpenChange(nextOpen);
	};
	const trimmedTitle = title.trim();
	const titleInvalid = submitted && trimmedTitle.length === 0;

	// Fetch tags from API
	const { data: allTags = [] } = useQuery({
		queryKey: ["tags"],
		queryFn: () => getTags(true),
	});

	const availableTags = allTags.filter((tag) => !tag.hasContentWarning);
	const availableCWs = allTags.filter((tag) => tag.hasContentWarning);

	useEffect(() => {
		if (!open) {
			for (const url of previewUrls.current) URL.revokeObjectURL(url);
			previewUrls.current.clear();
			setTitle("");
			setDescription("");
			setVisibility("PUBLIC");
			setSelectedTags([]);
			setSelectedContentWarnings([]);
			setSelectedCatalogs([]);
			setImages([]);
			setActiveUrl(undefined);
			setSubmitted(false);
			setSubmitError(null);
		}
	}, [open]);

	useEffect(
		() => () => {
			for (const url of previewUrls.current) URL.revokeObjectURL(url);
			previewUrls.current.clear();
		},
		[],
	);

	const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		if (isBusy) return;
		if (e.target.files && e.target.files.length > 0) {
			const added = Array.from(e.target.files, (file) => {
				const url = URL.createObjectURL(file);
				previewUrls.current.add(url);
				return { file, url, kind: getDraftMediaKind(file) };
			});
			setImages((previous) => [...previous, ...added]);
			e.target.value = "";
		}
	};

	const removeImage = (url: string, fromThumbnail = false) => {
		if (isBusy) return;
		const index = images.findIndex((image) => image.url === url);
		if (index < 0) return;
		const remaining = images.filter((image) => image.url !== url);
		const neighbor = remaining[index] ?? remaining[index - 1];
		URL.revokeObjectURL(url);
		previewUrls.current.delete(url);
		setImages(remaining);
		if (activeImage?.url === url) setActiveUrl(neighbor?.url);

		if (!neighbor) addImagesButton.current?.focus();
		else if (fromThumbnail) {
			// A single remaining item replaces the strip with the main preview.
			const target = remaining.length === 1 ? addImagesButton.current : thumbnailRefs.current.get(neighbor.url);
			target?.focus({ preventScroll: true });
		}
	};

	const uploadMediaMutation = useUploadPortfolioPostMedia();

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (isBusy || submitLock.current) return;
		setSubmitted(true);
		setSubmitError(null);

		if (!trimmedTitle) {
			return;
		}

		submitLock.current = true;
		setIsSubmitting(true);
		try {
			const createdPost = await onCreatePost({
				title: trimmedTitle,
				description: description.trim() || undefined,
				visibility,
				tagIds: Array.from(
					new Set([...selectedTags, ...selectedContentWarnings]),
				),
				catalogIds: selectedCatalogs,
			});

			const postId = createdPost?.id;

			if (postId && images.length > 0) {
				// The upload endpoint appends each finished media job to the post.
				for (const { file } of images) {
					await uploadMediaMutation.mutateAsync({ postId, file });
				}

				// Invalidate portfolio so the newly uploaded images appear in the grid
				await queryClient.invalidateQueries({ queryKey: ["portfolio"] });
				await queryClient.invalidateQueries({ queryKey: ["profile-content"] });
			}

			toast.success(
				t(
					"components.portfolio.post.create.success",
					"Post created successfully!",
				),
			);
			onOpenChange(false);
		} catch (error) {
			setSubmitError(
				error instanceof Error
					? error.message
					: t(
							"components.portfolio.post.create.error",
							"Failed to create post.",
						),
			);
			toast.error(
				t("components.portfolio.post.create.error", "Failed to create post."),
			);
		} finally {
			submitLock.current = false;
			setIsSubmitting(false);
		}
	}

	const mediaContent = (
		<section
			className={cn(
				"flex min-h-0 flex-col gap-3",
				isPage ? "mx-4 rounded-(--media-panel-radius) bg-muted/50 p-3 [--media-panel-radius:1.5rem]" : "p-3 md:h-full",
			)}
		>
			<div className="flex shrink-0 items-center justify-between gap-3">
				<div className="min-w-0">
					<h2 className="text-sm font-semibold">
						{t("components.portfolio.post.create.media.title")}
					</h2>
					{images.length > 1 && (
						<p
							className="mt-1 text-xs text-muted-foreground"
							aria-live="polite"
						>
							{t("components.portfolio.post.create.media.selected", {
								count: images.length,
							})}
						</p>
					)}
				</div>
				<Button
					type="button"
					ref={addImagesButton}

					variant="secondary"
					size="xl"
					disabled={isBusy}
					onClick={() => fileInput.current?.click()}
				>
					<IconPlusLarge aria-hidden="true" />
					{t("components.portfolio.post.create.media.upload")}
				</Button>
				<input
					ref={fileInput}
					type="file"
					disabled={isBusy}
					className="hidden"
					tabIndex={-1}
					aria-label={t("components.portfolio.post.create.media.upload")}
					accept="image/*,video/mp4,video/webm,.mp4,.webm"
					multiple
					onChange={handleImageChange}
				/>
			</div>
			<div className={cn("flex min-h-0 flex-col", !isPage && "md:flex-1")}>
				{!activeImage ? (
					<button
						type="button"
						disabled={isBusy}
						onClick={() => fileInput.current?.click()}
						className={cn(
							"flex min-h-40 w-full flex-col items-center justify-center gap-3 rounded-[calc(var(--media-panel-radius)-0.75rem)] border border-dashed border-muted-foreground/30 bg-background px-6 py-10 text-center transition-colors hover:bg-secondary/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
							!isPage && "flex-1 md:min-h-0 md:py-2",
						)}
					>
						<span className="flex size-14 items-center justify-center rounded-full bg-secondary text-muted-foreground">
							<IconAddImage aria-hidden="true" className="size-6" />
						</span>
						<span className="text-sm font-medium">
							{t(
								"components.portfolio.post.create.media.choose",
							)}
						</span>
						<span className="max-w-64 text-sm leading-relaxed text-muted-foreground">
							{t(
								"components.portfolio.post.create.media.hint",
							)}
						</span>
					</button>
				) : (
					<figure className={cn("@container/gallery flex min-w-0 flex-col gap-2", !isPage && "post-media-gallery md:min-h-0 md:flex-1")}>
						<div
							className={cn(
								"flex h-[48svh] w-full shrink-0 items-center justify-center rounded-[calc(var(--media-panel-radius)-0.75rem)]",
								!isPage && "md:min-h-0 md:flex-1",
							)}
						>
							<PostMediaPreview
								media={activeImage}
								label={t("ui.preview_value0", { value0: activeImage.file.name })}
								className="block h-auto max-h-full w-auto max-w-full rounded-[inherit] object-contain"
							/>
						</div>
						{images.length > 1 && (
							<Sortable
								value={images}
								getItemValue={getDraftMediaId}
								onValueChange={(ordered) => {
									setActiveUrl(activeImage.url);
									setImages(ordered);
								}}
								strategy="horizontal"
								tiltOnDrag
								touchActivationConstraint={{ distance: { x: 6 } }}
								autoScroll={mediaStripAutoScroll}
								renderOverlay={(image) => (
									<PostMediaPreview media={image} className="block aspect-square w-full rounded-2xl border-2 border-primary bg-muted object-cover" />
								)}
								render={<HorizontalScrollShadow hideScrollBar size={28} role="group" aria-label={t("components.portfolio.post.create.media.title")} />}
								className="grid min-w-0 shrink-0 auto-cols-[max(5.5rem,calc((100%+0.5rem)/var(--visible-thumbnails)-0.5rem))] grid-flow-col gap-2 overflow-x-auto overscroll-x-contain p-1 [--visible-thumbnails:2.75] @xs/gallery:[--visible-thumbnails:3.5] @md/gallery:[--visible-thumbnails:4.5] @xl/gallery:[--visible-thumbnails:5.5]"
							>
								{images.map((image, index) => {
									const { file, kind, url } = image;
									return (
										<SortableItem key={url} value={url} disabled={isBusy} focusHandle className="group/thumbnail relative aspect-square min-w-0">
											<button
												type="button"
												disabled={isBusy}
												ref={(element) => {
													if (!element) return;
													thumbnailRefs.current.set(url, element);
													return () => {
														if (thumbnailRefs.current.get(url) === element) thumbnailRefs.current.delete(url);
													};
												}}
												aria-label={t("ui.preview_value0", { value0: `${index + 1} · ${file.name}` })}
												aria-description={t(`components.portfolio.post.create.media.kind.${kind}`)}
												aria-pressed={activeImage.url === url}
												onClick={() => setActiveUrl(url)}
												className="block size-full rounded-2xl border-2 border-transparent p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring aria-pressed:border-primary! aria-[pressed=false]:hover:border-muted-foreground/50"
											>
												<PostMediaPreview media={image} className="pointer-events-none block size-full rounded-xl bg-muted object-cover" />
												{kind !== "photo" && (
													<span className="pointer-events-none absolute start-2 bottom-2 grid size-6 place-items-center rounded-full bg-black/75 text-white">
														<MediaKindIcon kind={kind} />
													</span>
												)}
											</button>
											<SortableItemHandle
												render={<Button type="button" variant="on-media" size="icon-sm" disabled={isBusy} />}
												aria-label={t("components.portfolio.post.create.media.reorder_file", { name: file.name })}
												title={t("ui.drag_to_reorder")}
												className="absolute start-2 top-2 size-6 touch-none select-none active:translate-y-0! pointer-coarse:size-7"
											>
												<IconDotGrid2x3 mode="raw" aria-hidden="true" className="size-4" />
											</SortableItemHandle>
											<Button
												type="button"
												variant="on-media"
												size="icon-sm"
												disabled={isBusy}
												aria-label={t("components.portfolio.post.create.media.remove_file", { name: file.name })}
												onClick={() => removeImage(url, true)}
												className="pointer-events-none absolute end-2 top-2 size-6 opacity-0 transition-[opacity,color,background-color] duration-150 group-hover/thumbnail:pointer-events-auto group-hover/thumbnail:opacity-100 group-focus-within/thumbnail:pointer-events-auto group-focus-within/thumbnail:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100 hover:text-destructive pointer-coarse:size-7"
											>
												<IconTrashCan aria-hidden="true" className="size-3.5" />
											</Button>
										</SortableItem>
									);
								})}
							</Sortable>
						)}
						<figcaption className="flex min-w-0 shrink-0 items-center gap-2">
							<Tooltip>
								<TooltipTrigger asChild>
									<span
										role="img"
										tabIndex={0}
										aria-label={t(`components.portfolio.post.create.media.kind.${activeImage.kind}`)}
										className="grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
									>
										<MediaKindIcon kind={activeImage.kind} />
									</span>
								</TooltipTrigger>
								<TooltipContent>{t(`components.portfolio.post.create.media.kind.${activeImage.kind}`)}</TooltipContent>
							</Tooltip>
							<span id={captionId} className="min-w-0 flex-1 truncate text-sm text-muted-foreground" title={activeImage.file.name}>
								{activeImage.file.name}
							</span>
							<Button
								type="button"
								variant="ghost"
								size="icon-xl"
								aria-label={t("components.portfolio.post.create.media.remove")}
								aria-describedby={captionId}
								disabled={isBusy}
								onClick={() => removeImage(activeImage.url)}
								className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
							>
								<IconTrashCan aria-hidden="true" />
							</Button>
						</figcaption>
					</figure>
				)}
			</div>
		</section>
	);
	const detailsContent = (
		<form
			id={formId}
			aria-busy={isBusy}
			className={cn("flex min-h-0 flex-col", !isPage && "h-full")}
			onSubmit={handleSubmit}
		>
			<fieldset disabled={isBusy} className="contents">
				<div className="min-h-0 flex-1">
					<EditorScrollArea
						page={isPage}
						className={isPage ? "p-4" : "h-full p-5 sm:p-6"}
					>
						<div className="flex flex-col gap-6">
							<FieldGroup>
								<Field data-invalid={titleInvalid || undefined}>
									<FieldLabel htmlFor="post-title">
										{t(
											"components.portfolio.post.create.fields.title",
											"TITLE *",
										)}
									</FieldLabel>

									<InputGroup
										className="h-12"
										data-invalid={titleInvalid || undefined}
									>
										<InputGroupInput
											id="post-title"
											value={title}
											maxLength={100}
											required
											aria-invalid={titleInvalid || undefined}
											aria-describedby={titleDescriptionId}
											placeholder={t(
												"components.portfolio.post.create.placeholders.title",
												"e.g. Character portrait",
											)}
											onChange={(event) => setTitle(event.target.value)}
										/>
									</InputGroup>

									<FieldDescription id={titleDescriptionId}>
										{titleInvalid
											? t(
													"components.portfolio.post.create.errors.title_required",
													"Title is required.",
												)
											: t(
													"components.portfolio.post.create.hints.title_length",
													"Maximum 100 characters.",
												)}
									</FieldDescription>
								</Field>

								<Field>
									<FieldLabel htmlFor="post-description">
										{t(
											"components.portfolio.post.create.fields.description",
											"DESCRIPTION",
										)}
									</FieldLabel>

									<InputGroup className="rounded-xl">
										<InputGroupTextArea
											resizable
											className="min-h-28"
											id="post-description"
											value={description}
											rows={5}
											placeholder={t(
												"components.portfolio.post.create.placeholders.description",
												"Optional description...",
											)}
											onChange={(event) => setDescription(event.target.value)}
										/>
									</InputGroup>
								</Field>

								<Field>
									<FieldLabel htmlFor="post-visibility">
										{t(
											"components.portfolio.post.create.fields.visibility",
											"VISIBILITY",
										)}
									</FieldLabel>
									<Select
										value={visibility}
										onValueChange={(value: "PUBLIC" | "PRIVATE") =>
											setVisibility(value)
										}
									>
										<SelectTrigger
											id="post-visibility"
											size="xl"
											className="w-full"
										>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="PUBLIC">
												{t(
													"components.portfolio.post.create.visibility.public",
													"Public",
												)}
											</SelectItem>
											<SelectItem value="PRIVATE">
												{t(
													"components.portfolio.post.create.visibility.private",
													"Private",
												)}
											</SelectItem>
										</SelectContent>
									</Select>
								</Field>

								<Field>
									<FieldLabel>
										{t(
											"components.portfolio.post.create.fields.categories",
											"CATEGORIES (TAGS)",
										)}
									</FieldLabel>
									<MultiSelectPopover
										title={t("ui.tags", "Tags")}
										options={availableTags.map((c) => ({
											label: c.name,
											value: c.id,
										}))}
										selected={selectedTags}
										onChange={setSelectedTags}
										placeholder={t(
											"components.portfolio.post.create.placeholders.tags",
											"Select tags...",
										)}
										emptyText={t(
											"components.portfolio.post.create.no_tags",
											"No tags found.",
										)}
									/>
									<FieldDescription>
										{t(
											"components.portfolio.post.create.hints.categories",
											"Select from available categories.",
										)}
									</FieldDescription>
								</Field>

								<Field>
									<FieldLabel>
										{t(
											"components.portfolio.post.create.fields.cws",
											"CONTENT WARNINGS",
										)}
									</FieldLabel>
									<MultiSelectPopover
										title={t("ui.warnings", "Warnings")}
										options={availableCWs.map((cw) => ({
											label: cw.name,
											value: cw.id,
										}))}
										selected={selectedContentWarnings}
										onChange={setSelectedContentWarnings}
										placeholder={t("ui.select_warnings", "Select warnings...")}
										emptyText={t("ui.no_warnings_found", "No warnings found.")}
										chipClassName="bg-destructive/10 text-destructive hover:bg-destructive/20"
									/>
									<FieldDescription>
										{t(
											"components.portfolio.post.create.hints.cws",
											"Select applicable content warnings.",
										)}
									</FieldDescription>
								</Field>

								<Field>
									<FieldLabel>
										{t(
											"components.portfolio.post.create.fields.catalogs",
											"ADD TO CATALOGS",
										)}
									</FieldLabel>
									<MultiSelectPopover
										title={t("ui.catalogs", "Folders")}
										options={catalogs.map((c) => ({
											label: c.name,
											value: c.id,
										}))}
										selected={selectedCatalogs}
										onChange={setSelectedCatalogs}
										placeholder={t("ui.select_catalogs", "Select folders...")}
										emptyText={t("ui.no_folders_found", "No folders found.")}
									/>
								</Field>
							</FieldGroup>

							{submitError && (
								<p
									id={submitErrorId}
									role="alert"
									className="text-sm text-destructive"
								>
									{submitError}
								</p>
							)}
						</div>
					</EditorScrollArea>
				</div>
			</fieldset>
		</form>
	);
	const footerContent = (
		<div className="flex items-center justify-end gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
			<Button
				type="button"
				size={"xl"}
				variant="outline"
				disabled={isBusy}
				onClick={() => handleOpenChange(false)}
			>
				<IconCrossMedium aria-hidden="true" />
				{t("components.portfolio.post.create.actions.cancel", "Cancel")}
			</Button>

			<Button
				type="submit"
				form={formId}
				size={"xl"}
				disabled={isBusy || !trimmedTitle}
				aria-describedby={submitError ? submitErrorId : undefined}
			>
				{isSubmitting ? (
					<Spinner data-icon="inline-start" />
				) : (
					<span aria-hidden="true" data-icon="inline-start">
						<IconPlusLargeFilled data-icon="inline-start" aria-hidden="true" />
					</span>
				)}

				{isSubmitting
					? t(
							"components.portfolio.post.create.actions.creating",
							"Creating...",
						)
					: t("components.portfolio.post.create.actions.create", "Create")}
			</Button>
		</div>
	);
	const editorTitle = t(
		"components.portfolio.post.create.title",
		"Create post",
	);
	const editorDescription = t("components.portfolio.post.create.description");
	if (isPage)
		return open ? (
			<CreationPageLayout
				title={editorTitle}
				description={editorDescription}
				onBack={() => handleOpenChange(false)}
				isBusy={isBusy}
				footer={footerContent}
			>
				{mediaContent}
				{detailsContent}
			</CreationPageLayout>
		) : null;

	return (
		<CreationDialogLayout
			open={open}
			onOpenChange={handleOpenChange}
			title={editorTitle}
			description={editorDescription}
			isBusy={isBusy}
			className={cn(
				"create-post-dialog h-[min(47rem,calc(100dvh-2rem))] max-w-5xl transition-[opacity,transform] sm:max-w-5xl",
				images.length > 1 && "md:h-[min(53rem,calc(100dvh-2rem))]",
			)}
			bodyClassName="grid flex-1 md:grid-cols-[minmax(0,1fr)_minmax(22rem,1fr)] md:grid-rows-[minmax(0,1fr)] md:overflow-hidden"
			footer={footerContent}
		>
			<div className="m-3 mb-0 min-h-0 rounded-(--media-panel-radius) bg-muted/50 [--media-panel-radius:1.5rem] md:me-0 md:mb-3">
				{mediaContent}
			</div>
			<div className="min-h-0">{detailsContent}</div>
		</CreationDialogLayout>
	);
}

function EditorScrollArea({
	page,
	className,
	children,
}: {
	page: boolean;
	className: string;
	children: ReactNode;
}) {
	return (
		<div
			className={cn(!page && "overflow-y-auto overscroll-contain", className)}
		>
			{children}
		</div>
	);
}
