import { useDialogSessionKey } from "@/hooks/use-dialog-session-key";
import { BlobPreview } from "@/lib/blob-preview";
import { forEachInOrder } from "@/lib/for-each-in-order";
import { IconExclamationTriangle } from "@central-icons-react/round-filled-radius-3-stroke-2/IconExclamationTriangle";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { IconAddImage } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconAddImage";
import { IconChevronBottom } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconChevronBottom";
import { IconDotGrid2x3 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconDotGrid2x3";
import { IconGifSquare } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconGifSquare";
import { IconImages1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImages1";
import { IconVideoRoll } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconVideoRoll";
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
import { ProfileRemoveButton } from "@/components/layout/profile/profile-fields";
import {
	Sortable,
	SortableItem,
	SortableItemHandle,
} from "@/components/reui/sortable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HorizontalScrollShadow } from "@/components/ui/drag-scroll";
import { OptionCheck } from "@/components/ui/checkbox";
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
import { MorphingButtonContent } from "@/components/ui/morphing-button-content";
import { Spinner } from "@/components/ui/spinner";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { useUploadPortfolioPostMedia } from "@/hooks/portfolio/use-portfolio";
import { useSingleLineText } from "@/hooks/ui/use-single-line-text";
import { ApiFetchError } from "@/lib/fetch";
import {
	checkImageSize,
	mediaIssue,
	type MediaIssue,
} from "@/lib/profile-error";
import { cn } from "@/lib/utils";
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
	const triggerRef = useRef<HTMLButtonElement>(null);
	const optionsId = useId();
	const selectedValues = new Set(selected);
	const { textRef, fits } = useSingleLineText<HTMLDivElement>(
		selected.length ? "row" : "text",
	);

	const toggleOption = (value: string) => {
		const newSelected = selectedValues.has(value)
			? selected.filter((v) => v !== value)
			: [...selected, value];
		onChange(newSelected);
	};

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<div className="relative grid w-full min-w-0 text-sm">
				<PopoverTrigger asChild>
					<button
						ref={triggerRef}
						type="button"
						role="combobox"
						aria-controls={open ? optionsId : undefined}
						aria-haspopup="dialog"
						aria-label={title}
						aria-expanded={open}
						className={cn(
							"col-start-1 row-start-1 flex min-h-12 w-full cursor-pointer justify-end border border-input bg-transparent px-4 text-muted-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30 dark:hover:bg-input/50",
							fits
								? "items-center rounded-full"
								: "items-start rounded-2xl pt-3",
						)}
					>
						<IconChevronBottom aria-hidden="true" className="size-4 shrink-0" />
					</button>
				</PopoverTrigger>
				<div
					ref={textRef}
					className="pointer-events-none relative col-start-1 row-start-1 ms-[calc(1rem+1px)] me-11 flex min-h-12 min-w-0 flex-wrap content-center items-center gap-1.5 self-center py-2"
				>
					{selected.length > 0 ? (
						selected.map((val) => {
							const label =
								options.find((opt) => opt.value === val)?.label || val;
							return (
								<Badge
									key={val}
									asChild
									variant="secondary"
									className={cn(
										"group/chip pointer-events-auto h-7 max-w-full cursor-pointer items-center gap-1 bg-primary/8 py-0 pe-1.5 text-foreground outline-none [text-box-trim:none]",
										chipClassName,
									)}
								>
									<button
										type="button"
										aria-label={t("ui.remove_value0", { value0: label })}
										onClick={() => {
											toggleOption(val);
											triggerRef.current?.focus({ preventScroll: true });
										}}
									>
										<span className="truncate leading-5 [text-box-trim:none]">
											{label}
										</span>
										<span className="grid size-4 shrink-0 place-items-center rounded-full text-current opacity-65 transition-[background-color,opacity] duration-150 group-hover/chip:bg-current/15 group-hover/chip:opacity-100 group-focus-visible/chip:bg-current/15 group-focus-visible/chip:opacity-100">
											<IconCrossMedium aria-hidden="true" className="size-3" />
										</span>
									</button>
								</Badge>
							);
						})
					) : (
						<span className="text-muted-foreground">{placeholder}</span>
					)}
				</div>
			</div>
			<PopoverContent
				id={optionsId}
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
								const isSelected = selectedValues.has(option.value);
								return (
									<CommandItem
										key={option.value}
										value={option.value}
										keywords={[option.label]}
										aria-checked={isSelected}
										onSelect={() => toggleOption(option.value)}
										className="cursor-pointer"
									>
										<span>{option.label}</span>
										<OptionCheck checked={isSelected} />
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

const mediaKindIcons = {
	photo: IconImages1,
	gif: IconGifSquare,
	video: IconVideoRoll,
};

function MediaKindIcon({ kind }: { kind: DraftMediaKind }) {
	const Icon = mediaKindIcons[kind];
	return <Icon aria-hidden="true" className="size-4" />;
}

type DraftMedia = {
	file: File;
	url: string;
	kind: DraftMediaKind;
	checking: boolean;
	issue?: MediaIssue & { retryable?: boolean };
};

const acceptedMedia = "image/*,video/mp4,video/webm,.mp4,.webm";

function getDraftMediaKind(file: File): DraftMediaKind {
	if (
		file.type.startsWith("video/") ||
		(!file.type && /\.(mp4|webm)$/i.test(file.name))
	) {
		return "video";
	}
	return file.type === "image/gif" || (!file.type && /\.gif$/i.test(file.name))
		? "gif"
		: "photo";
}

const getDraftMediaId = (media: DraftMedia) => media.url;
const mediaStripAutoScroll = {
	canScroll: (element: Element) =>
		element.matches("[data-slot=sortable][data-drag-scroll]"),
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
	return (
		<img
			src={media.url}
			alt={label ?? ""}
			draggable={false}
			className={className}
		/>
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

export function CreatePostModal(props: CreatePostModalProps) {
	const session = useDialogSessionKey(props.open);
	return <CreatePostModalContent key={session} {...props} />;
}

function usePostDraft({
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
	const [previewUrls] = useState(() => new Map<string, () => void>());
	const fileInput = useRef<HTMLInputElement>(null);
	const addImagesButton = useRef<HTMLButtonElement>(null);
	const replaceInput = useRef<HTMLInputElement>(null);
	const replaceButton = useRef<HTMLButtonElement>(null);
	const issueId = useId();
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
	const checkingMedia = images.some((image) => image.checking);
	const invalidMedia = images.find(
		(image) => image.issue && !image.issue.retryable,
	);
	const activeImage =
		images.find((image) => image.url === activeUrl) ??
		invalidMedia ??
		images[0];
	const [createdPostId, setCreatedPostId] = useState<string>();
	const thumbnailRefs = useRef(new Map<string, HTMLButtonElement>());

	const [submitted, setSubmitted] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);

	const isBusy = isCreating || isSubmitting;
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
		if (!open) return;
		return () => {
			for (const release of previewUrls.values()) release();
			previewUrls.clear();
		};
	}, [open, previewUrls]);

	const releasePreview = (url: string) => {
		previewUrls.get(url)?.();
		previewUrls.delete(url);
	};

	const unreadableFile = () => ({
		title: t("components.portfolio.post.create.media.unsupported"),
		description: t("components.portfolio.post.create.media.unreadable"),
	});

	const handleImageChange = async (
		event: React.ChangeEvent<HTMLInputElement>,
		replaceUrl?: string,
	) => {
		const input = event.currentTarget;
		if (isBusy || !input.files?.length) return;
		const added = Array.from(input.files, (file): DraftMedia => {
			const { url, release } = new BlobPreview(file);
			previewUrls.set(url, release);
			const kind = getDraftMediaKind(file);
			return {
				file,
				url,
				kind,
				checking: kind !== "video" && file.size > 0,
				issue: file.size === 0 ? unreadableFile() : undefined,
			};
		});
		input.value = "";
		if (replaceUrl) {
			releasePreview(replaceUrl);
			setImages((current) =>
				current.map((image) => (image.url === replaceUrl ? added[0] : image)),
			);
			setActiveUrl(added[0].url);
			addImagesButton.current?.focus({ preventScroll: true });
		} else {
			setImages((current) => [...current, ...added]);
		}

		// Check one image at a time. A preview can be removed or replaced while decoding.
		await forEachInOrder(added, async ({ url, checking }) => {
			if (!checking || !previewUrls.has(url)) return;
			let issue: MediaIssue | undefined;
			try {
				await checkImageSize(url);
			} catch (error) {
				issue = mediaIssue(error, t) ?? unreadableFile();
			}
			if (!previewUrls.has(url)) return;
			setImages((current) =>
				current.map((image) =>
					image.url === url ? { ...image, checking: false, issue } : image,
				),
			);
		});
	};

	const removeImage = (url: string, fromThumbnail = false) => {
		if (isBusy) return;
		const index = images.findIndex((image) => image.url === url);
		if (index < 0) return;
		const remaining = images.filter((image) => image.url !== url);
		const neighbor = remaining[index] ?? remaining[index - 1];
		releasePreview(url);
		setImages(remaining);
		if (activeImage?.url === url) setActiveUrl(neighbor?.url);

		if (!neighbor) addImagesButton.current?.focus();
		else if (fromThumbnail) {
			// A single remaining item replaces the strip with the main preview.
			const target =
				remaining.length === 1
					? addImagesButton.current
					: thumbnailRefs.current.get(neighbor.url);
			target?.focus({ preventScroll: true });
		}
	};

	const uploadMediaMutation = useUploadPortfolioPostMedia();

	function showIssue(url: string) {
		setActiveUrl(url);
		requestAnimationFrame(() => {
			thumbnailRefs.current.get(url)?.scrollIntoView({
				block: "nearest",
				inline: "nearest",
			});
			replaceButton.current?.focus({ preventScroll: true });
			replaceButton.current?.scrollIntoView({ block: "center" });
		});
	}

	async function uploadMedia(postId: string) {
		let index = 0;
		try {
			await forEachInOrder(images, async (image) => {
				await uploadMediaMutation.mutateAsync({ postId, file: image.file });
				index++;
			});
			return true;
		} catch (error) {
			const image = images[index];
			// The post and earlier files are already saved. Resume at the failed file.
			setCreatedPostId(postId);
			for (const saved of images.slice(0, index)) releasePreview(saved.url);
			const issue =
				mediaIssue(error, t) ??
				(error instanceof ApiFetchError && [400, 415].includes(error.status)
					? unreadableFile()
					: {
							title: t("components.portfolio.post.create.media.upload_failed"),
							retryable: true,
						});
			setImages([{ ...image, issue }, ...images.slice(index + 1)]);
			showIssue(image.url);
			return false;
		}
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (isBusy || submitLock.current || checkingMedia) return;
		if (invalidMedia) {
			showIssue(invalidMedia.url);
			return;
		}
		setSubmitted(true);
		setSubmitError(null);
		if (!trimmedTitle) return;

		submitLock.current = true;
		setIsSubmitting(true);
		onBusyChange?.(true);
		try {
			let postId = createdPostId;
			if (!postId) {
				const createdPost = await onCreatePost({
					title: trimmedTitle,
					description: description.trim() || undefined,
					visibility,
					tagIds: Array.from(
						new Set([...selectedTags, ...selectedContentWarnings]),
					),
					catalogIds: selectedCatalogs,
				});
				postId = createdPost?.id;
			}

			if (postId && images.length > 0) {
				if (!(await uploadMedia(postId))) return;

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
			const message =
				error instanceof Error && !(error instanceof ApiFetchError)
					? error.message
					: t("components.portfolio.post.create.error");
			setSubmitError(message);
			toast.error(message);
		} finally {
			submitLock.current = false;
			setIsSubmitting(false);
			onBusyChange?.(false);
		}
	}

	return {
		t,
		isPage,
		checkingMedia,
		images,
		addImagesButton,
		isBusy,
		fileInput,
		handleImageChange,
		createdPostId,
		activeImage,
		issueId,
		replaceButton,
		replaceInput,
		captionId,
		removeImage,
		setActiveUrl,
		setImages,
		thumbnailRefs,
		formId,
		handleSubmit,
		titleInvalid,
		title,
		titleDescriptionId,
		setTitle,
		description,
		setDescription,
		visibility,
		setVisibility,
		availableTags,
		selectedTags,
		setSelectedTags,
		availableCWs,
		selectedContentWarnings,
		setSelectedContentWarnings,
		catalogs,
		selectedCatalogs,
		setSelectedCatalogs,
		submitError,
		submitErrorId,
		handleOpenChange,
		invalidMedia,
		trimmedTitle,
		showIssue,
		isSubmitting,
	};
}
type PostDraft = ReturnType<typeof usePostDraft>;

function MediaPicker({ draft }: { draft: PostDraft }) {
	const {
		t,
		isPage,
		checkingMedia,
		images,
		addImagesButton,
		isBusy,
		fileInput,
		handleImageChange,
		createdPostId,
		activeImage,
		issueId,
		replaceButton,
		replaceInput,
		captionId,
	} = draft;

	return (
		<section
			className={cn(
				"flex min-h-0 flex-col gap-3",
				isPage
					? "mx-4 rounded-(--media-panel-radius) bg-muted/50 p-3 [--media-panel-radius:1.5rem]"
					: "p-3 md:h-full md:overflow-y-auto",
			)}
		>
			<div className="flex shrink-0 items-center justify-between gap-3">
				<div className="min-w-0">
					<h2 className="flex items-center gap-2 text-sm font-semibold">
						{t("components.portfolio.post.create.media.title")}
						{checkingMedia && (
							<Spinner
								aria-label={t(
									"components.portfolio.post.create.media.checking",
								)}
							/>
						)}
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
					data-modal-action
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
					accept={acceptedMedia}
					multiple
					onChange={handleImageChange}
				/>
			</div>
			{createdPostId && (
				<p role="status" className="shrink-0 text-sm text-muted-foreground">
					{images.length
						? t("components.portfolio.post.create.media.post_created")
						: t("components.portfolio.post.create.success")}
				</p>
			)}
			{activeImage?.issue && (
				<div className="flex shrink-0 items-center gap-2 rounded-full bg-warning/10 p-3 ps-5 inset-ring inset-ring-warning/25">
					<div
						id={issueId}
						role="alert"
						className="icon-row-4 flex min-w-0 flex-1 gap-2 text-sm leading-5 text-[color:color-mix(in_oklab,var(--warning)_27%,var(--foreground))]"
					>
						<IconExclamationTriangle aria-hidden="true" className="size-4" />
						<div className="row-copy min-w-0 text-balance">
							<div className="font-semibold">{activeImage.issue.title}</div>
							{activeImage.issue.description && (
								<div className="mt-0.5 text-[0.8125rem] leading-[1.125rem] opacity-90">
									{activeImage.issue.description}
								</div>
							)}
						</div>
					</div>
					<Button
						type="button"
						size="lg"
						ref={replaceButton}
						className="font-medium focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
						aria-describedby={`${captionId} ${issueId}`}
						disabled={isBusy}
						onClick={() => replaceInput.current?.click()}
					>
						{t("components.portfolio.post.create.media.replace")}
					</Button>
					<input
						ref={replaceInput}
						type="file"
						hidden
						disabled={isBusy}
						accept={acceptedMedia}
						aria-label={t("components.portfolio.post.create.media.replace")}
						onChange={(event) => handleImageChange(event, activeImage.url)}
					/>
				</div>
			)}
			<MediaGallery draft={draft} />
		</section>
	);
}

function MediaGallery({ draft }: { draft: PostDraft }) {
	const {
		t,
		isPage,
		activeImage,
		createdPostId,
		isBusy,
		fileInput,
		images,
		captionId,
		removeImage,
	} = draft;

	return (
		<div
			className={cn(
				"flex min-h-0 flex-col",
				!isPage && "md:flex-1",
				!isPage && (activeImage?.issue || createdPostId) && "md:min-h-24",
			)}
		>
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
						{t("components.portfolio.post.create.media.choose")}
					</span>
					<span className="max-w-64 text-sm leading-relaxed text-muted-foreground">
						{t("components.portfolio.post.create.media.hint")}
					</span>
				</button>
			) : (
				<figure
					className={cn(
						"@container/gallery flex min-w-0 flex-col gap-2",
						!isPage && "post-media-gallery md:min-h-0 md:flex-1",
					)}
				>
					<div
						className={cn(
							"flex w-full shrink-0 items-center justify-center rounded-[calc(var(--media-panel-radius)-0.75rem)]",
							activeImage.issue ? "h-[min(32svh,60vw)]" : "h-[48svh]",
							!isPage && "md:min-h-0 md:flex-1",
						)}
					>
						<PostMediaPreview
							media={activeImage}
							label={t("ui.preview_value0", {
								value0: activeImage.file.name,
							})}
							className="block h-auto max-h-full w-auto max-w-full rounded-[inherit] object-contain"
						/>
					</div>
					{images.length > 1 && <MediaThumbnails draft={draft} />}
					<figcaption className="flex min-w-0 shrink-0 items-center gap-2">
						<Tooltip>
							<TooltipTrigger asChild>
								<span
									role="img"
									tabIndex={0}
									aria-label={t(
										`components.portfolio.post.create.media.kind.${activeImage.kind}`,
									)}
									className="grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
								>
									<MediaKindIcon kind={activeImage.kind} />
								</span>
							</TooltipTrigger>
							<TooltipContent>
								{t(
									`components.portfolio.post.create.media.kind.${activeImage.kind}`,
								)}
							</TooltipContent>
						</Tooltip>
						<span
							id={captionId}
							className="min-w-0 flex-1 truncate text-sm text-muted-foreground"
							title={activeImage.file.name}
						>
							{activeImage.file.name}
						</span>
						<ProfileRemoveButton
							size="icon-xl"
							label={t("components.portfolio.post.create.media.remove")}
							aria-describedby={captionId}
							disabled={isBusy}
							onRemove={() => removeImage(activeImage.url)}
						/>
					</figcaption>
				</figure>
			)}
		</div>
	);
}

function MediaThumbnails({ draft }: { draft: PostDraft }) {
	const {
		t,
		images,
		isBusy,
		activeImage,
		setActiveUrl,
		setImages,
		thumbnailRefs,
		removeImage,
	} = draft;
	if (!activeImage) return null;
	return (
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
				<PostMediaPreview
					media={image}
					className="block aspect-square w-full rounded-2xl border-2 border-primary bg-muted object-cover"
				/>
			)}
			render={
				<HorizontalScrollShadow
					hideScrollBar
					size={28}
					role="group"
					aria-label={t("components.portfolio.post.create.media.title")}
				/>
			}
			className="grid min-w-0 shrink-0 auto-cols-[max(5.5rem,calc((100%+0.5rem)/var(--visible-thumbnails)-0.5rem))] grid-flow-col gap-2 overflow-x-auto overscroll-x-contain p-1 [--visible-thumbnails:2.75] @xs/gallery:[--visible-thumbnails:3.5] @md/gallery:[--visible-thumbnails:4.5] @xl/gallery:[--visible-thumbnails:5.5]"
		>
			{images.map((image, index) => {
				const { file, kind, url } = image;
				return (
					<SortableItem
						key={url}
						value={url}
						disabled={isBusy}
						focusHandle
						className="group/thumbnail relative aspect-square min-w-0"
					>
						<button
							type="button"
							disabled={isBusy}
							ref={(element) => {
								if (!element) return;
								thumbnailRefs.current.set(url, element);
								return () => {
									if (thumbnailRefs.current.get(url) === element)
										thumbnailRefs.current.delete(url);
								};
							}}
							aria-label={t("ui.preview_value0", {
								value0: `${index + 1} · ${file.name}`,
							})}
							aria-invalid={image.issue ? true : undefined}
							aria-description={
								image.issue?.title ??
								t(`components.portfolio.post.create.media.kind.${kind}`)
							}
							aria-pressed={activeImage.url === url}
							onClick={() => setActiveUrl(url)}
							className="block size-full rounded-2xl border-2 border-transparent p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring aria-pressed:border-primary! aria-[pressed=false]:hover:border-muted-foreground/50"
						>
							<PostMediaPreview
								media={image}
								className="pointer-events-none block size-full rounded-xl bg-muted object-cover"
							/>
							{image.issue && (
								<span className="pointer-events-none absolute end-2 bottom-2 grid size-6 place-items-center rounded-full bg-black/75 text-white">
									<IconExclamationTriangle
										aria-hidden="true"
										className="size-4"
									/>
								</span>
							)}
							{kind !== "photo" && (
								<span className="pointer-events-none absolute start-2 bottom-2 grid size-6 place-items-center rounded-full bg-black/75 text-white">
									<MediaKindIcon kind={kind} />
								</span>
							)}
						</button>
						<SortableItemHandle
							render={
								<Button
									type="button"
									variant="on-media"
									size="icon-sm"
									disabled={isBusy}
								/>
							}
							aria-label={t(
								"components.portfolio.post.create.media.reorder_file",
								{ name: file.name },
							)}
							title={t("ui.drag_to_reorder")}
							className="absolute start-2 top-2 size-6 touch-none select-none active:translate-y-0! pointer-coarse:size-7"
						>
							<IconDotGrid2x3
								mode="raw"
								aria-hidden="true"
								className="size-4"
							/>
						</SortableItemHandle>
						<ProfileRemoveButton
							onMedia
							size="icon-sm"
							disabled={isBusy}
							label={t("components.portfolio.post.create.media.remove_file", {
								name: file.name,
							})}
							onRemove={() => removeImage(url, true)}
							className="pointer-events-none absolute end-2 top-2 size-6 opacity-0 transition-[opacity,color,background-color] duration-150 group-hover/thumbnail:pointer-events-auto group-hover/thumbnail:opacity-100 group-focus-within/thumbnail:pointer-events-auto group-focus-within/thumbnail:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100 pointer-coarse:size-7"
						/>
					</SortableItem>
				);
			})}
		</Sortable>
	);
}

function PostFields({ draft }: { draft: PostDraft }) {
	const {
		t,
		formId,
		isBusy,
		isPage,
		handleSubmit,
		createdPostId,
		titleInvalid,
		title,
		titleDescriptionId,
		setTitle,
		description,
		setDescription,
		visibility,
		setVisibility,
		availableTags,
		selectedTags,
		setSelectedTags,
		availableCWs,
		selectedContentWarnings,
		setSelectedContentWarnings,
		catalogs,
		selectedCatalogs,
		setSelectedCatalogs,
		submitError,
		submitErrorId,
	} = draft;

	return (
		<form
			id={formId}
			aria-busy={isBusy}
			className={cn("flex min-h-0 flex-col", !isPage && "h-full")}
			onSubmit={handleSubmit}
		>
			<fieldset disabled={isBusy || !!createdPostId} className="contents">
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

									<InputGroup className="rounded-2xl">
										<InputGroupTextArea
											resizable
											className="min-h-28"
											id="post-description"
											maxLength={4000}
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
}

function CreatePostActions({ draft }: { draft: PostDraft }) {
	const {
		t,
		isBusy,
		handleOpenChange,
		createdPostId,
		images,
		invalidMedia,
		formId,
		checkingMedia,
		trimmedTitle,
		showIssue,
		activeImage,
		issueId,
		submitError,
		submitErrorId,
		isSubmitting,
	} = draft;

	return (
		<div className="flex items-center justify-end gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
			<Button
				type="button"
				size={"xl"}
				variant="outline"
				disabled={isBusy}
				onClick={() => handleOpenChange(false)}
			>
				<IconCrossMedium aria-hidden="true" />
				{createdPostId
					? t("ui.close", "Close")
					: t("components.portfolio.post.create.actions.cancel", "Cancel")}
			</Button>

			<Button
				hidden={!!createdPostId && !images.length}
				type={invalidMedia ? "button" : "submit"}
				form={formId}
				size="xl"
				disabled={isBusy || checkingMedia || (!invalidMedia && !trimmedTitle)}
				onClick={invalidMedia ? () => showIssue(invalidMedia.url) : undefined}
				aria-describedby={
					activeImage?.issue ? issueId : submitError ? submitErrorId : undefined
				}
			>
				<MorphingButtonContent
					active={!!invalidMedia}
					from={{
						label: createdPostId
							? t("components.portfolio.post.create.media.finish")
							: isSubmitting
								? t(
										"components.portfolio.post.create.actions.creating",
										"Creating...",
									)
								: t(
										"components.portfolio.post.create.actions.create",
										"Create",
									),
						icon: isSubmitting ? <Spinner /> : <IconPlusLargeFilled />,
					}}
					to={{
						label: t("components.portfolio.post.create.media.review"),
						icon: <IconImages1 />,
					}}
				/>
			</Button>
		</div>
	);
}

function CreatePostModalContent(props: CreatePostModalProps) {
	const { open } = props;
	const draft = usePostDraft(props);
	const { t, isPage, handleOpenChange, isBusy, images } = draft;
	const mediaContent = <MediaPicker draft={draft} />;
	const detailsContent = <PostFields draft={draft} />;
	const footerContent = <CreatePostActions draft={draft} />;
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
