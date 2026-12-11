import { IconTrashCan } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTrashCan";
import { HorizontalScrollShadow } from "@/components/ui/drag-scroll";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { IconAddImage } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconAddImage";
import { IconChevronBottom } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronBottom";
import { IconCrossLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossLarge";
import { IconPlusLarge } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPlusLarge";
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
import { cn } from "@/lib/utils";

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
					className="border-input data-placeholder:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 dark:hover:bg-input/50 flex min-h-12 w-full items-center justify-between gap-2 rounded-full border bg-transparent px-3 py-2 text-sm text-primary transition-[color] outline-none hover:bg-transparent focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50"
				>
					<div className="flex min-w-0 flex-wrap items-center gap-1.5">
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
					<IconChevronBottom className="size-4 shrink-0 opacity-50" />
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

	const [images, setImages] = useState<{ file: File; url: string }[]>([]);
	const [activeIndex, setActiveIndex] = useState(0);
	const activeImage = images[activeIndex];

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
			setActiveIndex(0);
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
				return { file, url };
			});
			setImages((previous) => [...previous, ...added]);
			e.target.value = "";
		}
	};

	const removeActiveImage = () => {
		if (isBusy || !activeImage) return;
		URL.revokeObjectURL(activeImage.url);
		previewUrls.current.delete(activeImage.url);
		setImages((previous) => previous.filter((image) => image.url !== activeImage.url));
		setActiveIndex(Math.max(0, Math.min(activeIndex, images.length - 2)));
		if (images.length === 1) addImagesButton.current?.focus();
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
				// Upload all selected images
				await Promise.all(
					images.map(({ file }) =>
						uploadMediaMutation.mutateAsync({ postId, file }),
					),
				);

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
						{t("components.portfolio.post.create.media.title", "Images")}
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
					{t("components.portfolio.post.create.media.upload", "Add images")}
				</Button>
				<input
					ref={fileInput}
					type="file"
					disabled={isBusy}
					className="hidden"
					tabIndex={-1}
					aria-label={t(
						"components.portfolio.post.create.media.upload",
						"Add images",
					)}
					accept="image/*"
					multiple
					onChange={handleImageChange}
				/>
			</div>
			<div className={cn("min-h-0", !isPage && "flex-1")}>
				<EditorScrollArea
					page={isPage}
					className={cn("flex flex-col", !isPage && "size-full md:[container-type:size] md:[scrollbar-width:none]")}
				>
					{!activeImage ? (
						<button
							type="button"
							disabled={isBusy}
							onClick={() => fileInput.current?.click()}
							className={cn(
								"flex min-h-40 w-full flex-col items-center justify-center gap-3 rounded-[calc(var(--media-panel-radius)-0.75rem)] border border-dashed border-muted-foreground/30 bg-background px-6 py-10 text-center transition-colors hover:bg-secondary/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
								!isPage && "flex-1",
							)}
						>
							<span className="flex size-14 items-center justify-center rounded-full bg-secondary text-muted-foreground">
								<IconAddImage aria-hidden="true" className="size-6" />
							</span>
							<span className="text-sm font-medium">
								{t(
									"components.portfolio.post.create.media.choose",
									"Choose images",
								)}
							</span>
							<span className="max-w-64 text-sm leading-relaxed text-muted-foreground">
								{t(
									"components.portfolio.post.create.media.hint",
									"Select one or more images to include in your post.",
								)}
							</span>
						</button>
					) : (
						<figure className={cn("@container/gallery flex min-w-0 shrink-0 flex-col gap-2", !isPage && "md:min-h-full")}>
							<div
								className={cn(
									"flex w-full shrink-0 items-center justify-center rounded-[calc(var(--media-panel-radius)-0.75rem)]",
									!isPage && "md:grow",
								)}
							>
								<img
									src={activeImage.url}
									alt={t("ui.preview_value0", { value0: activeImage.file.name })}
									className={cn(
										"block h-auto max-h-[48svh] w-auto max-w-full rounded-[inherit] object-contain",
										// Use the single-image viewport height, less its caption and gap.
										!isPage && "md:max-h-[calc(100cqh-3rem-var(--gallery-growth,0rem))]",
									)}
								/>
							</div>
							{images.length > 1 && (
								<HorizontalScrollShadow
									hideScrollBar
									size={28}
									role="group"
									aria-label={t("components.portfolio.post.create.media.title")}
									className="grid min-w-0 shrink-0 auto-cols-[calc((100%+0.5rem)/var(--visible-thumbnails)-0.5rem)] grid-flow-col gap-2 overflow-x-auto overscroll-x-contain p-1 [--visible-thumbnails:3.5] @xs/gallery:[--visible-thumbnails:4.5] @md/gallery:[--visible-thumbnails:5.5] @xl/gallery:[--visible-thumbnails:7.5]"
								>
									{images.map(({ file, url }, index) => (
										<button
											key={url}
											type="button"
											aria-label={t("ui.preview_value0", { value0: `${index + 1} · ${file.name}` })}
											aria-pressed={activeIndex === index}
											onClick={() => setActiveIndex(index)}
											className="aspect-square w-full min-w-0 cursor-pointer rounded-2xl border-2 border-transparent p-0.5 transition-colors hover:border-muted-foreground/50 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring aria-pressed:border-foreground"
										>
											<img src={url} alt="" draggable={false} className="block size-full rounded-xl bg-muted object-cover" />
										</button>
									))}
								</HorizontalScrollShadow>
							)}
							<figcaption className="flex min-w-0 shrink-0 items-center gap-2">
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
									onClick={removeActiveImage}
									className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
								>
									<IconTrashCan aria-hidden="true" />
								</Button>
							</figcaption>
						</figure>
					)}
				</EditorScrollArea>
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
											className="min-h-28 resize-y"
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
						<IconPlusLarge data-icon="inline-start" aria-hidden="true" />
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
				"h-[min(47rem,calc(100dvh-2rem))] max-w-5xl transition-[opacity,transform] sm:max-w-5xl",
				images.length > 1 && "md:[--gallery-growth:clamp(0rem,100dvh-49rem,6rem)] md:h-[min(53rem,calc(100dvh-2rem))]",
			)}
			bodyClassName="grid flex-1 md:grid-cols-[minmax(0,1fr)_minmax(22rem,1fr)] md:overflow-hidden"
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
