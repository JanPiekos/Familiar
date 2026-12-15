import { forEachInOrder } from "@/lib/for-each-in-order";
import { useDialogSessionKey } from "@/hooks/use-dialog-session-key";
import { postPreview } from "@/api/media/preview";
import { IconMoveFolderInside } from "@central-icons-react/round-filled-radius-3-stroke-2/IconMoveFolderInside";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconImages1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImages1";
import { IconMagnifyingGlass } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMagnifyingGlass";
import { IconShieldCrossed } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconShieldCrossed";
import { IconVideoRoll } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconVideoRoll";
import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { PortfolioPostResponse } from "@/api/portfolio/posts/post-types";
import { CreationDialogLayout } from "@/components/layout/creation-dialog-layout";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { folderIcons, useFolderAppearance } from "@/lib/folder-icons";
import { cn } from "@/lib/utils";

function PostThumbnail({ post }: { post: PortfolioPostResponse }) {
	const { t } = useTranslation();
	const first = [...(post.images ?? [])].sort(
		(a, b) => (a.position ?? 0) - (b.position ?? 0),
	)[0];
	const isVideo = first?.mediaType === "VIDEO";
	const src = postPreview(first, 256);
	const [failedSrc, setFailedSrc] = useState<string>();

	if (post.contentWarnings?.length) {
		return (
			<span className="flex flex-col items-center gap-1.5 px-2 text-center text-xs font-medium text-foreground/70">
				<IconShieldCrossed aria-hidden="true" className="size-6" />
				{t("components.portfolio.content_warning.sensitive_content")}
			</span>
		);
	}

	if (src && src !== failedSrc) {
		return (
			<img
				src={src}
				alt=""
				loading="lazy"
				decoding="async"
				draggable={false}
				onError={() => setFailedSrc(src)}
				className="size-full object-cover"
			/>
		);
	}

	const Placeholder = isVideo ? IconVideoRoll : IconImages1;
	return (
		<Placeholder aria-hidden="true" className="size-7 text-muted-foreground" />
	);
}

interface AddFolderPostsModalProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	folderId: string;
	folderName: string;
	posts: PortfolioPostResponse[];
	onAddPost: (postId: string) => Promise<unknown>;
}

export function AddFolderPostsModal(props: AddFolderPostsModalProps) {
	const session = useDialogSessionKey(props.open);
	return (
		<AddFolderPostsModalContent
			key={`${session}:${props.folderId}`}
			{...props}
		/>
	);
}

function AddFolderPostsModalContent({
	open,
	onOpenChange,
	folderId,
	folderName,
	posts,
	onAddPost,
}: AddFolderPostsModalProps) {
	const { t } = useTranslation();
	const id = useId();
	const { icon } = useFolderAppearance(folderId);
	const FolderIcon = folderIcons[icon];
	const search = useRef<HTMLInputElement>(null);
	const results = useRef<HTMLDivElement>(null);
	const [searchHeight, setSearchHeight] = useState<number>();
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState<string[]>([]);
	const selectedIds = new Set(selected);
	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState(false);
	const available = posts.filter(
		(post): post is PortfolioPostResponse & { id: string } =>
			Boolean(post.id) && !post.catalogIds?.includes(folderId),
	);
	const normalizedQuery = query.trim().toLocaleLowerCase();
	const matches = available.filter(
		(post) =>
			!normalizedQuery ||
			[post.title, post.description, ...(post.tags ?? [])].some((value) =>
				value?.toLocaleLowerCase().includes(normalizedQuery),
			),
	);
	const submit = async () => {
		if (isSaving || !selected.length) return;
		setIsSaving(true);
		setError(false);
		try {
			await forEachInOrder(selected, async (postId) => {
				await onAddPost(postId);
				setSelected((current) => current.filter((value) => value !== postId));
			});
			onOpenChange(false);
		} catch {
			setError(true);
		} finally {
			setIsSaving(false);
		}
	};
	return (
		<CreationDialogLayout
			open={open}
			onOpenChange={onOpenChange}
			title={t("components.portfolio.folder.add.title")}
			description={
				<span className="flex items-center gap-1.5 text-foreground/70">
					<FolderIcon aria-hidden="true" className="size-4 shrink-0" />
					<span className="truncate">
						{folderName || t("components.portfolio.folder.add.description")}
					</span>
				</span>
			}
			isBusy={isSaving}
			className="max-w-xl sm:max-w-xl [@media(max-height:26rem)]:[&>header]:py-2"
			bodyClassName="flex flex-col overflow-hidden"
			footer={
				<div className="flex flex-wrap items-center justify-end gap-2 p-4 sm:px-6 [@media(max-height:26rem)]:py-2">
					{error && (
						<p role="alert" className="mb-1 w-full text-sm text-destructive">
							{t("components.portfolio.folder.add.error")}
						</p>
					)}
					<Button
						size="xl"
						variant="outline"
						className="max-sm:flex-1 max-[23rem]:px-2"
						disabled={isSaving}
						onClick={() => onOpenChange(false)}
					>
						<IconCrossMedium aria-hidden="true" />
						{t("ui.cancel")}
					</Button>
					<Button
						size="xl"
						className="tabular-nums max-sm:flex-1 max-[23rem]:px-2"
						disabled={isSaving || !selected.length}
						onClick={() => void submit()}
					>
						{isSaving ? (
							<Spinner aria-hidden="true" />
						) : (
							<IconMoveFolderInside aria-hidden="true" />
						)}
						{isSaving
							? t("components.portfolio.folder.add.saving")
							: selected.length
								? t("components.portfolio.folder.add.confirm", {
										count: selected.length,
									})
								: t("components.portfolio.folder.add.action")}
					</Button>
				</div>
			}
		>
			{available.length > 0 && (
				<div className="shrink-0 px-4 pt-4 pb-3 sm:px-6 [@media(max-height:26rem)]:py-2">
					<InputGroup>
						<InputGroupAddon>
							<IconMagnifyingGlass aria-hidden="true" />
						</InputGroupAddon>
						<InputGroupInput
							ref={search}
							value={query}
							onChange={(event) => {
								// Hold the grid's height so filtering never moves the search input.
								if (!query)
									setSearchHeight(
										results.current?.getBoundingClientRect().height,
									);
								if (results.current) results.current.scrollTop = 0;
								setQuery(event.target.value);
							}}
							disabled={isSaving}
							aria-label={t("components.portfolio.folder.add.search")}
							placeholder={t("components.portfolio.folder.add.search")}
						/>
						{query && (
							<InputGroupAddon align="inline-end">
								<Button
									type="button"
									size="icon-sm"
									variant="ghost"
									aria-label={t("ui.clear_search")}
									disabled={isSaving}
									onClick={() => {
										setQuery("");
										search.current?.focus();
									}}
								>
									<IconCrossMedium aria-hidden="true" />
								</Button>
							</InputGroupAddon>
						)}
					</InputGroup>
				</div>
			)}
			<div
				ref={results}
				style={{ height: query ? searchHeight : undefined }}
				className="min-h-0 overflow-y-auto overscroll-contain px-4 pt-1 pb-5 sm:px-6"
			>
				<div className="grid min-h-full grid-cols-2 content-start gap-x-3 gap-y-4 min-[32rem]:grid-cols-3 has-[[role=status]]:content-center">
					{matches.map((post) => {
						const title =
							post.title?.trim() ||
							t("components.portfolio.folder.add.untitled");
						const checked = selectedIds.has(post.id);
						return (
							<label
								key={post.id}
								htmlFor={id + post.id}
								className="group relative min-w-0 cursor-pointer select-none has-disabled:cursor-not-allowed"
							>
								<span
									className={cn(
										"grid aspect-square place-items-center overflow-hidden rounded-2xl bg-primary/6 ring-offset-2 ring-offset-background transition-shadow duration-150 group-has-focus-visible:ring-2 group-has-focus-visible:ring-primary [@media(max-height:26rem)]:aspect-video",
										checked
											? "ring-2 ring-primary"
											: "group-hover:ring-2 group-hover:ring-primary/35",
									)}
								>
									<PostThumbnail post={post} />
								</span>
								<span className="mt-2 block truncate px-0.5 text-sm font-medium">
									{title}
								</span>
								{post.description?.trim() &&
									post.description.trim() !== title && (
										<span className="block truncate px-0.5 text-xs text-foreground/65 [@media(max-height:26rem)]:hidden">
											{post.description}
										</span>
									)}
								<Checkbox
									id={id + post.id}
									aria-label={title}
									aria-description={
										post.contentWarnings?.length
											? t(
													"components.portfolio.content_warning.sensitive_content",
												)
											: undefined
									}
									className="absolute end-2 top-2 grid size-6 place-items-center rounded-full border-2 bg-black/35 shadow-sm backdrop-blur-sm dark:bg-black/35 data-[state=unchecked]:border-white! data-[state=checked]:border-primary-foreground! [&_svg]:size-4"
									checked={checked}
									disabled={isSaving}
									onCheckedChange={(checked) =>
										setSelected((current) =>
											checked
												? [...current, post.id]
												: current.filter((value) => value !== post.id),
										)
									}
								/>
							</label>
						);
					})}
					{!matches.length && (
						<p
							role="status"
							className="col-span-full flex flex-col items-center gap-3 py-8 text-center text-sm text-foreground/70"
						>
							{available.length ? (
								<IconMagnifyingGlass aria-hidden="true" className="size-6" />
							) : (
								<FolderIcon aria-hidden="true" className="size-6" />
							)}
							{t(
								available.length
									? "components.portfolio.folder.add.no_matches"
									: "components.portfolio.folder.add.none",
							)}
						</p>
					)}
				</div>
			</div>
		</CreationDialogLayout>
	);
}
