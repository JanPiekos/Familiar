import { folderImage, postPreview } from "@/api/media/preview";
import { IconEraser } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconEraser";
import { IconTrashCan as FilledIconTrashCan } from "@central-icons-react/round-filled-radius-3-stroke-2/IconTrashCan";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { EmptyPage } from "@/components/layout/empty-page";
import { IconMagnifyingGlass } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconMagnifyingGlass";
import { Surface } from "@heroui/react";
import {
	PortfolioEmptyActions,
	usePublishPortfolioCreation,
} from "@/components/layout/profile/portfolio-creation";
import { getCreationPageOptions } from "@/lib/portfolio-creation";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { IconDotGrid1x3Horizontal } from "@central-icons-react/round-filled-radius-3-stroke-2/IconDotGrid1x3Horizontal";
import { IconFolder1 } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFolder1";
import { IconPencil } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPencil";
import { IconTag } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTag";
import { IconTrashCan } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTrashCan";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
	CatalogResponse,
	CreateCatalogRequest,
	UpdateCatalogRequest,
} from "@/api/portfolio/catalogs/catalog-types";
import type {
	CreatePortfolioPostRequest,
	PortfolioPostResponse,
} from "@/api/portfolio/posts/post-types";
import {
	FilterBar,
	type FilterGroup,
	type FilterValue,
	type ManagedFilterValue,
} from "@/components/layout/filter-bar";
import { CreatePostModal } from "@/components/layout/modal/profile/portfolio/create-post-modal";
import {
	PostManagementDialog,
	type PostManagementAction,
} from "@/components/layout/modal/portfolio-post/post-management-dialog";
import { AddFolderPostsModal } from "@/components/layout/modal/profile/portfolio/add-folder-posts-modal";
import {
	CreateCatalogModal,
	RenameCatalogModal,
} from "@/components/layout/modal/profile/portfolio/portfolio";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	useAddPortfolioPostToCatalog,
	useDeleteCatalog,
	useUpdateCatalog,
} from "@/hooks/portfolio/use-portfolio";
import { useIsMobile, useIsTablet } from "@/hooks/ui/use-mobile";
import {
	defaultFolderAppearance,
	saveFolderAppearance,
} from "@/lib/folder-icons";
import {
	getStringFilterValues,
	matchesMultiOptionFilter,
	readPortfolioSearch,
	type PortfolioSearch,
} from "@/lib/portfolio-search";
import { getLocaleParam } from "@/lib/i18n";
import { FolderCard, type FolderCoverPreview } from "./folder-card";
import { PortfolioFolderStrip } from "./folder-strip";
import { PortfolioFolderView } from "./folder-view";
import { ProfileFeed } from "./profile-feed";
import {
	PortfolioPagination,
	type PortfolioPaginationState,
} from "./portfolio-pagination";

interface ProfilePortfolioProps {
	pagination?: PortfolioPaginationState;
	posts: PortfolioPostResponse[];
	folderId?: string;
	username?: string;
	folders: CatalogResponse[];
	currentFolder?: CatalogResponse;

	canManageCatalogs?: boolean;
	canCreatePosts?: boolean;

	onCreateCatalog?: (data: CreateCatalogRequest) => Promise<CatalogResponse>;
	isCreatingCatalog?: boolean;

	onCreatePost?: (
		data: CreatePortfolioPostRequest,
	) => Promise<PortfolioPostResponse | void>;
	isCreatingPost?: boolean;
}

type ManagedFiltersState = Record<string, ManagedFilterValue>;

function getFolderPreview(
	folder: CatalogResponse,
	posts: PortfolioPostResponse[],
	hasMorePosts: boolean,
): FolderCoverPreview {
	const folderSrc = folderImage(folder.fullSize, folder.thumbnail);
	const folderCoverPaths = new Set(
		[folder.fullSize?.path, folder.thumbnail?.path].filter(
			(path): path is string => Boolean(path),
		),
	);

	const folderCoverIds = new Set(
		[folder.fullSize?.id, folder.thumbnail?.id].filter(Boolean),
	);
	const postMatchingFolderCover = posts.find((post) =>
		(post.images ?? []).some(
			(image) =>
				[image.fullSize?.id, image.thumbnail?.id].some(
					(id) => id && folderCoverIds.has(id),
				) ||
				[image.fullSize?.path, image.thumbnail?.path].some((path) =>
					Boolean(path && folderCoverPaths.has(path)),
				),
		),
	);

	const previewPost =
		postMatchingFolderCover ??
		posts.find((post) =>
			(post.images ?? []).some((image) => postPreview(image)),
		);

	const previewImage = [...(previewPost?.images ?? [])]
		.sort(
			(a, b) =>
				(a.position ?? Number.MAX_SAFE_INTEGER) -
				(b.position ?? Number.MAX_SAFE_INTEGER),
		)
		.find((image) => postPreview(image));

	return {
		coverPending:
			hasMorePosts && Boolean(folderSrc) && !postMatchingFolderCover,
		coverSrc:
			folderSrc ??
			(previewImage?.mediaType === "IMAGE"
				? previewImage.fullSize?.path
				: undefined) ??
			postPreview(previewImage, 1024),
		contentWarnings:
			folderSrc && !postMatchingFolderCover
				? Array.from(
						new Set(posts.flatMap((post) => post.contentWarnings ?? [])),
					)
				: (previewPost?.contentWarnings ?? []),
	};
}

export function ProfilePortfolio(props: ProfilePortfolioProps) {
	const {
		folderId,
		username,
		posts,
		pagination,
		canManageCatalogs = false,
	} = props;
	const { t, i18n } = useTranslation();
	const locale = getLocaleParam(i18n.resolvedLanguage ?? i18n.language);
	const hasMorePosts = Boolean(pagination?.hasNextPage);
	const loadMore = pagination?.hasNextPage ? (
		<PortfolioPagination pagination={pagination} />
	) : null;
	const {
		currentFolder,
		currentFolderPosts,
		postsByCatalogId,
		filterSourcePosts,
	} = useFolderPosts(props);
	const filtersState = usePortfolioFilters(props, filterSourcePosts);
	const actions = usePortfolioActions(props, currentFolder, postsByCatalogId);
	const { managementDialog, managePost, handlePostClick } = actions;
	const creation = usePortfolioCreation(props);
	const { creationActions } = creation;
	const {
		filteredPosts,
		filters,
		filterGroups,
		handleFilterChange,
		searchQuery,
		setSearchQuery,
		handleClearAll,
		hasSearchOrFilters,
		filteredFolders,
		showFolders,
	} = filtersState;
	const managementDialogs = <FolderDialogs actions={actions} />;
	if (folderId && currentFolder) {
		return (
			<OpenedFolder
				{...{
					actions,
					filtersState,
					currentFolder,
					currentFolderPosts,
					posts,
					username,
					locale,
					pagination,
					canManageCatalogs,
					hasMorePosts,
					loadMore,
					managementDialogs,
				}}
			/>
		);
	}
	const emptyActions =
		!hasSearchOrFilters && filterSourcePosts.length === 0 && creationActions ? (
			<PortfolioEmptyActions
				onCreatePost={creationActions.onCreatePost}
				onCreateFolder={creationActions.onCreateFolder}
			/>
		) : undefined;
	const emptyDescription = emptyActions
		? t(
				"ui.empty_portfolio_owner_description",
				"Share your first artwork or organize your portfolio with a folder.",
			)
		: undefined;
	const showCatalogs = showFolders && filteredFolders.length > 0;
	return (
		<>
			<div className="flex min-h-0 flex-1 flex-col gap-6">
				<FilterBar
					className="px-4 lg:px-0 xl:px-4"
					data={posts}
					groups={filterGroups}
					values={filters}
					onFilterChange={handleFilterChange}
					searchQuery={searchQuery}
					onSearchChange={setSearchQuery}
					onClearAll={handleClearAll}
					searchPlaceholder={t(
						"components.portfolio.filters.search_placeholder",
						"Search portfolio...",
					)}
				/>

				{showCatalogs && (
					<PortfolioCatalogs
						{...{
							filteredFolders,
							postsByCatalogId,
							hasMorePosts,
							locale,
							username,
							actions,
						}}
					/>
				)}
				{hasSearchOrFilters && !hasMorePosts && filteredPosts.length === 0 ? (
					showCatalogs ? null : (
						<EmptyPage
							icon={IconMagnifyingGlass}
							title={t("components.portfolio.folder.empty.search_title")}
							description={t(
								"components.portfolio.folder.empty.search_description",
							)}
							className="min-h-80 px-6 py-12"
						>
							<Button
								type="button"
								variant="secondary"
								size="xl"
								onClick={handleClearAll}
							>
								<IconEraser aria-hidden="true" />
								{t("components.portfolio.folder.empty.clear")}
							</Button>
						</EmptyPage>
					)
				) : (
					<ProfileFeed
						pagination={pagination}
						posts={filteredPosts}
						emptyActions={emptyActions}
						emptyDescription={emptyDescription}
						onPostClick={handlePostClick}
						variant="portfolio"
						isOwner={canManageCatalogs}
						onManagePost={managePost}
						className="lg:mx-0 xl:mx-4"
					/>
				)}
			</div>

			{managementDialogs}
			{creation.dialogs}
			{managementDialog}
		</>
	);
}

function useFolderPosts({
	posts,
	folders,
	currentFolder: propCurrentFolder,
	folderId,
}: ProfilePortfolioProps) {
	const postsByCatalogId = useMemo(() => {
		const result = new Map<string, PortfolioPostResponse[]>();

		for (const post of posts) {
			for (const catalogId of post.catalogIds ?? []) {
				const catalogPosts = result.get(catalogId);

				if (catalogPosts) {
					catalogPosts.push(post);
				} else {
					result.set(catalogId, [post]);
				}
			}
		}

		return result;
	}, [posts]);

	const currentFolder =
		propCurrentFolder ??
		(folderId ? folders.find((folder) => folder.id === folderId) : undefined);
	const currentFolderPosts = useMemo(
		() => (currentFolder ? (postsByCatalogId.get(currentFolder.id) ?? []) : []),
		[currentFolder, postsByCatalogId],
	);

	const filterSourcePosts =
		folderId && currentFolder ? currentFolderPosts : posts;
	return {
		currentFolder,
		currentFolderPosts,
		postsByCatalogId,
		filterSourcePosts,
	};
}

function usePortfolioFilters(
	{ folders, folderId }: ProfilePortfolioProps,
	filterSourcePosts: PortfolioPostResponse[],
) {
	const { t, i18n } = useTranslation();
	const locale = getLocaleParam(i18n.resolvedLanguage ?? i18n.language);
	const location = useLocation();
	const navigate = useNavigate();
	const search = useMemo(
		() => readPortfolioSearch(location.search),
		[location.search],
	);
	const searchQuery = search.q ?? "";
	const filters = useMemo<ManagedFiltersState>(
		() => ({
			tags: { value: search.tags ?? [], operator: search.tagMode },
			folders: {
				value: folderId ? [] : (search.folders ?? []),
				operator: search.folderMode,
			},
		}),
		[search, folderId],
	);
	const collator = useMemo(
		() =>
			new Intl.Collator(locale ?? "en", { sensitivity: "base", numeric: true }),
		[locale],
	);
	function updateSearch(patch: PortfolioSearch) {
		void navigate({
			to: ".",
			replace: true,
			resetScroll: false,
			search: (previous) => ({
				...previous,
				...patch,
			}),
		});
	}
	function setSearchQuery(value: string) {
		updateSearch({ q: value || undefined });
	}
	const folderFilterOptions = useMemo(() => {
		const folderNames = folders.map((folder) =>
			folder.name.trim().replace(/\s+/g, " "),
		);
		const totalByName = new Map<string, number>();

		for (const name of folderNames) {
			const key = name.toLocaleLowerCase();
			totalByName.set(key, (totalByName.get(key) ?? 0) + 1);
		}

		const occurrenceByName = new Map<string, number>();

		const options = folders.map((folder, index) => {
			const name = folderNames[index] || folder.name;
			const key = name.toLocaleLowerCase();
			const occurrence = (occurrenceByName.get(key) ?? 0) + 1;
			const total = totalByName.get(key) ?? 1;

			occurrenceByName.set(key, occurrence);

			return {
				id: folder.id,
				label: total > 1 ? `${name} (${occurrence})` : name,
			};
		});
		for (const id of search.folders ?? []) {
			if (!options.some((option) => option.id === id)) {
				options.push({
					id,
					label: t("components.portfolio.filters.missing_folder"),
				});
			}
		}
		return options.sort((a, b) => collator.compare(a.label, b.label));
	}, [folders, search.folders, collator, t]);
	const availableTags = useMemo(
		() =>
			Array.from(
				new Set([
					...filterSourcePosts.flatMap((post) => post.tags ?? []),
					...(search.tags ?? []),
				]),
			).sort(collator.compare),
		[filterSourcePosts, collator, search.tags],
	);

	const filterGroups = useMemo<FilterGroup<PortfolioPostResponse>[]>(() => {
		const groups: FilterGroup<PortfolioPostResponse>[] = [];

		if (availableTags.length > 0) {
			groups.push({
				id: "tags",
				label: t("components.portfolio.filters.tags", "Tags"),
				type: "multiselect",
				icon: IconTag,
				getItemValue: (post) => post.tags ?? [],
				options: availableTags.map((tag) => ({
					id: tag,
					label: tag,
				})),
			});
		}

		if (!folderId && folderFilterOptions.length > 0) {
			groups.push({
				id: "folders",
				label: t("components.portfolio.filters.folders", "Folders"),
				type: "multiselect",
				icon: IconFolder1,
				getItemValue: (post) => post.catalogIds ?? [],
				options: folderFilterOptions,
			});
		}

		return groups.sort((a, b) => collator.compare(a.label, b.label));
	}, [availableTags, folderFilterOptions, folderId, t, collator]);

	const filteredPosts = useMemo(() => {
		let result = [...filterSourcePosts];
		const query = searchQuery.trim().toLowerCase();

		if (query) {
			result = result.filter((post) => {
				const titleMatches = post.title?.toLowerCase().includes(query);
				const descriptionMatches = post.description
					?.toLowerCase()
					.includes(query);
				const tagMatches = post.tags?.some((tag) =>
					tag.toLowerCase().includes(query),
				);

				return Boolean(titleMatches || descriptionMatches || tagMatches);
			});
		}

		const selectedTags = getStringFilterValues(filters.tags?.value);

		if (selectedTags.length > 0) {
			result = result.filter((post) =>
				matchesMultiOptionFilter(
					post.tags ?? [],
					selectedTags,
					filters.tags?.operator,
				),
			);
		}

		const selectedFolderIds = getStringFilterValues(filters.folders?.value);

		if (selectedFolderIds.length > 0) {
			result = result.filter((post) =>
				matchesMultiOptionFilter(
					post.catalogIds ?? [],
					selectedFolderIds,
					filters.folders?.operator,
				),
			);
		}

		return result;
	}, [filterSourcePosts, filters, searchQuery]);

	const handleFilterChange = (
		groupId: string,
		value: FilterValue,
		operator?: ManagedFilterValue["operator"],
	) => {
		if (groupId !== "tags" && groupId !== "folders") return;
		const ids = getStringFilterValues(value);
		const mode = groupId === "tags" ? "tagMode" : "folderMode";
		updateSearch({
			[groupId]: ids.length ? ids : undefined,
			[mode]: ids.length ? operator : undefined,
		});
	};

	const handleClearAll = () => {
		updateSearch({
			q: undefined,
			tags: undefined,
			folders: undefined,
			tagMode: undefined,
			folderMode: undefined,
		});
	};

	const hasSearchOrFilters =
		Boolean(searchQuery.trim()) ||
		Object.values(filters).some(
			(filter) => getStringFilterValues(filter.value).length > 0,
		);
	const normalizedSearchQuery = searchQuery.trim().toLowerCase();

	const filteredFolders = folders.filter((folder) =>
		folder.name.toLowerCase().includes(normalizedSearchQuery),
	);

	const selectedTags = getStringFilterValues(filters.tags?.value);
	const selectedFolderIds = getStringFilterValues(filters.folders?.value);
	const hasActiveFilters =
		selectedTags.length > 0 || selectedFolderIds.length > 0;
	const showFolders = !hasActiveFilters && !folderId;
	return {
		filteredPosts,
		filters,
		filterGroups,
		handleFilterChange,
		searchQuery,
		setSearchQuery,
		handleClearAll,
		hasSearchOrFilters,
		filteredFolders,
		showFolders,
	};
}

function usePortfolioCreation({
	username,
	canManageCatalogs = false,
	canCreatePosts = false,
	onCreatePost,
	onCreateCatalog,
	isCreatingPost = false,
	isCreatingCatalog = false,
	folders,
}: ProfilePortfolioProps) {
	const { i18n } = useTranslation();
	const locale = getLocaleParam(i18n.resolvedLanguage ?? i18n.language);
	const isCompact = useIsTablet();
	const location = useLocation();
	const navigate = useNavigate();
	const [createCatalogOpen, setCreateCatalogOpen] = useState(false);
	const [createPostOpen, setCreatePostOpen] = useState(false);
	const canCreateCatalog = canManageCatalogs && Boolean(onCreateCatalog);
	const canCreatePost = canCreatePosts && Boolean(onCreatePost);
	const hasCreateActions = canCreateCatalog || canCreatePost;
	const openCreation = useCallback(
		(kind: "post" | "folder") => {
			if (!isCompact) {
				if (kind === "post") setCreatePostOpen(true);
				else setCreateCatalogOpen(true);
				return;
			}
			void navigate(getCreationPageOptions(kind, locale, location.href));
		},
		[isCompact, locale, location.href, navigate],
	);
	const creationActions = useMemo(
		() =>
			hasCreateActions && username
				? {
						username,
						pathname: location.pathname,
						onCreatePost: canCreatePost
							? () => openCreation("post")
							: undefined,
						onCreateFolder: canCreateCatalog
							? () => openCreation("folder")
							: undefined,
					}
				: null,
		[
			hasCreateActions,
			username,
			location.pathname,
			canCreatePost,
			canCreateCatalog,
			openCreation,
		],
	);
	usePublishPortfolioCreation(creationActions);
	const dialogs = (
		<>
			{canManageCatalogs && onCreateCatalog && (
				<CreateCatalogModal
					open={createCatalogOpen}
					onOpenChange={setCreateCatalogOpen}
					onCreateCatalog={onCreateCatalog}
					isCreating={isCreatingCatalog}
				/>
			)}

			{canCreatePosts && onCreatePost && (
				<CreatePostModal
					open={createPostOpen}
					onOpenChange={setCreatePostOpen}
					onCreatePost={onCreatePost}
					isCreating={isCreatingPost}
					catalogs={folders}
				/>
			)}
		</>
	);
	return { creationActions, dialogs };
}

type PostsByCatalog = ReturnType<typeof useFolderPosts>["postsByCatalogId"];
function usePortfolioActions(
	{
		folderId,
		username,
		canManageCatalogs = false,
		posts,
		folders,
		pagination,
	}: ProfilePortfolioProps,
	currentFolder: CatalogResponse | undefined,
	postsByCatalogId: PostsByCatalog,
) {
	const { t, i18n } = useTranslation();
	const locale = getLocaleParam(i18n.resolvedLanguage ?? i18n.language);
	const isMobile = useIsMobile();
	const navigate = useNavigate();
	const hasMorePosts = Boolean(pagination?.hasNextPage);
	const [renameCatalogOpen, setRenameCatalogOpen] = useState(false);
	const [deleteCatalogOpen, setDeleteCatalogOpen] = useState(false);
	const [managedCatalog, setManagedCatalog] = useState<CatalogResponse>();
	const [deleteCatalogFailed, setDeleteCatalogFailed] = useState(false);
	const deletingCatalog = useRef<{
		active: boolean;
		returnToPortfolio: boolean;
		onExited?: () => void;
	} | null>(null);
	const [addPostsOpen, setAddPostsOpen] = useState(false);
	const [management, setManagement] = useState<{
		post: PortfolioPostResponse;
		action: PostManagementAction;
		folder?: CatalogResponse;
	} | null>(null);
	const managePost = useCallback(
		(post: PortfolioPostResponse, action: PostManagementAction) => {
			if (canManageCatalogs && post.id) setManagement({ post, action });
		},
		[canManageCatalogs],
	);
	// Keep the dialog mounted if a refetch removes the last visible post.
	const managementDialog =
		canManageCatalogs && management ? (
			<PostManagementDialog
				key={`${management.post.id}-${management.action}`}
				{...management}
				folders={folders}
				onClose={() => setManagement(null)}
			/>
		) : null;

	const updateCatalogMutation = useUpdateCatalog();
	const deleteCatalogMutation = useDeleteCatalog(() => {
		const pending = deletingCatalog.current;
		if (!pending?.active) return;
		return new Promise<void>((resolve) => {
			pending.onExited = resolve;
			// Keep cached folder content until the confirmation has finished closing.
			setDeleteCatalogOpen(false);
		}).then(async () => {
			if (pending.active && pending.returnToPortfolio) {
				await navigate({
					to: "/{-$locale}/user/$username/$tab",
					params: { locale, username: username ?? "", tab: "portfolio" },
				});
			}
		});
	});
	const addPostMutation = useAddPortfolioPostToCatalog();
	const managedFolder = managedCatalog ?? currentFolder;
	const managedFolderPreview = useMemo(
		() =>
			managedFolder
				? getFolderPreview(
						managedFolder,
						postsByCatalogId.get(managedFolder.id) ?? [],
						hasMorePosts,
					)
				: undefined,
		[managedFolder, postsByCatalogId, hasMorePosts],
	);
	// biome-ignore lint/correctness/useExhaustiveDependencies: Changing profiles or folders must reset their management dialogs.
	useEffect(() => {
		setRenameCatalogOpen(false);
		setDeleteCatalogOpen(false);
		setManagedCatalog(undefined);
		return () => {
			const pending = deletingCatalog.current;
			if (pending) {
				pending.active = false;
				pending.onExited?.();
			}
		};
	}, [folderId, username]);

	const handleRenameCatalog = async (
		catalogId: string,
		data: UpdateCatalogRequest,
	) => {
		return updateCatalogMutation.mutateAsync({
			catalogId,
			data,
		});
	};

	const handleDeleteCatalog = async () => {
		if (!managedFolder || !deleteCatalogOpen || deleteCatalogMutation.isPending)
			return;
		const pending = {
			active: true,
			returnToPortfolio: managedFolder.id === currentFolder?.id,
		};
		deletingCatalog.current = pending;
		setDeleteCatalogFailed(false);
		try {
			await deleteCatalogMutation.mutateAsync(managedFolder.id);
			saveFolderAppearance(managedFolder.id, defaultFolderAppearance);
			if (!pending.active) return;
			setDeleteCatalogOpen(false);
		} catch {
			if (pending.active) setDeleteCatalogFailed(true);
		} finally {
			if (deletingCatalog.current === pending) deletingCatalog.current = null;
		}
	};

	const handleRemovePostFromCatalog = (postId: string) => {
		const post = posts.find((item) => item.id === postId);
		if (!canManageCatalogs || !currentFolder || !post) return;
		setManagement({ post, action: "remove", folder: currentFolder });
	};
	const handlePostClick = (post: PortfolioPostResponse) => {
		if (!post.id) return;

		const postNavigation = {
			search: true as const,
			state: { isModal: !isMobile },
			resetScroll: isMobile,
		};
		if (folderId) {
			navigate({
				to: "/{-$locale}/user/$username/$tab/folder/$folderSlug/$postId",
				params: {
					locale,
					username: username ?? "",
					tab: "portfolio",
					folderSlug: folderId,
					postId: post.id,
				},
				...postNavigation,
			});
		} else {
			navigate({
				to: "/{-$locale}/user/$username/$tab/$postId",
				params: {
					locale,
					username: username ?? "",
					tab: "portfolio",
					postId: post.id,
				},
				...postNavigation,
			});
		}
	};

	function folderMenu(folder: CatalogResponse, onCard = false) {
		return (
			<DropdownMenu modal={false}>
				<DropdownMenuTrigger asChild>
					<Button
						type="button"
						variant={onCard ? "on-media" : "ghost"}
						size={onCard ? "icon-sm" : "icon-xl"}
						className={
							onCard
								? "absolute right-2.5 top-12 z-20 transition-opacity duration-150 ease-out portfolio-folder-options pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-11 pointer-coarse:after:-translate-x-1/2 pointer-coarse:after:-translate-y-1/2 pointer-coarse:after:rounded-full"
								: undefined
						}
						aria-label={
							onCard
								? t("components.portfolio.folder.manage.options", {
										name: folder.name,
									})
								: t("ui.manage_folder", "Manage folder")
						}
						onPointerDown={(event) => event.stopPropagation()}
						onClick={(event) => event.stopPropagation()}
					>
						<IconDotGrid1x3Horizontal
							aria-hidden="true"
							mode="raw"
							className="size-4.5"
						/>
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent
					align="end"
					onPointerDown={(event) => event.stopPropagation()}
					onClick={(event) => event.stopPropagation()}
					onCloseAutoFocus={(event) => {
						if (renameCatalogOpen || deleteCatalogOpen) event.preventDefault();
					}}
				>
					<DropdownMenuItem
						onSelect={() => {
							setManagedCatalog(folder);
							setRenameCatalogOpen(true);
						}}
					>
						<IconPencil />
						{t("components.portfolio.folder.manage.edit")}
					</DropdownMenuItem>
					<DropdownMenuSeparator />
					<DropdownMenuItem
						variant="destructive"
						onSelect={() => {
							setManagedCatalog(folder);
							setDeleteCatalogFailed(false);
							setDeleteCatalogOpen(true);
						}}
					>
						<IconTrashCan />
						{t("components.portfolio.folder.manage.delete", "Delete folder")}
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		);
	}
	return {
		t,
		folderMenu,
		managedFolder,
		canManageCatalogs,
		renameCatalogOpen,
		setRenameCatalogOpen,
		managedFolderPreview,
		handleRenameCatalog,
		updateCatalogMutation,
		deleteCatalogOpen,
		deleteCatalogMutation,
		setDeleteCatalogOpen,
		deletingCatalog,
		deleteCatalogFailed,
		handleDeleteCatalog,
		addPostsOpen,
		setAddPostsOpen,
		addPostMutation,
		handlePostClick,
		managePost,
		handleRemovePostFromCatalog,
		managementDialog,
	};
}

type PortfolioActions = ReturnType<typeof usePortfolioActions>;
function FolderDialogs({ actions }: { actions: PortfolioActions }) {
	const {
		t,
		managedFolder,
		canManageCatalogs,
		renameCatalogOpen,
		setRenameCatalogOpen,
		managedFolderPreview,
		handleRenameCatalog,
		updateCatalogMutation,
		deleteCatalogOpen,
		deleteCatalogMutation,
		setDeleteCatalogOpen,
		deletingCatalog,
		deleteCatalogFailed,
		handleDeleteCatalog,
	} = actions;
	return canManageCatalogs && managedFolder ? (
		<>
			<RenameCatalogModal
				open={renameCatalogOpen}
				onOpenChange={setRenameCatalogOpen}
				catalog={managedFolder}
				preview={managedFolderPreview}
				onRenameCatalog={handleRenameCatalog}
				isRenaming={updateCatalogMutation.isPending}
			/>
			<AlertDialog
				open={deleteCatalogOpen}
				onOpenChange={(open) => {
					if (!deleteCatalogMutation.isPending) setDeleteCatalogOpen(open);
				}}
			>
				<AlertDialogContent
					className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden rounded-3xl bg-background p-0 outline-none data-[size=default]:sm:max-w-md"
					onCloseAutoFocus={() => deletingCatalog.current?.onExited?.()}
				>
					<Surface className="min-h-0 overflow-y-auto p-5 text-left sm:p-6">
						<div
							className="mb-4 flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive"
							aria-hidden="true"
						>
							<IconTrashCan className="size-5" />
						</div>
						<AlertDialogTitle className="text-xl leading-snug text-foreground">
							{t("components.portfolio.folder.delete.title", "Delete folder?")}
						</AlertDialogTitle>

						<AlertDialogDescription className="mt-2 text-pretty leading-relaxed text-foreground/70">
							{t(
								"components.portfolio.folder.delete.description",
								"Are you sure you want to delete this folder? Posts inside it will not be deleted.",
							)}
						</AlertDialogDescription>
						<Surface
							variant="secondary"
							className="mt-4 rounded-2xl border border-border px-4 py-3"
						>
							<p className="line-clamp-2 break-words text-sm font-medium text-foreground">
								{managedFolder.name}
							</p>
						</Surface>
						{deleteCatalogFailed && (
							<p role="alert" className="mt-4 text-sm text-destructive">
								{t(
									"components.portfolio.folder.delete.error",
									"The folder could not be deleted. Please try again.",
								)}
							</p>
						)}
					</Surface>

					<Surface className="shrink-0">
						<AlertDialogFooter className="flex-row p-4 sm:px-6">
							<AlertDialogCancel
								size="2xl"
								className="flex-1 sm:flex-none"
								disabled={deleteCatalogMutation.isPending || !deleteCatalogOpen}
							>
								<IconCrossMedium aria-hidden="true" />
								{t("components.portfolio.folder.delete.cancel", "Cancel")}
							</AlertDialogCancel>

							<AlertDialogAction
								variant="destructive"
								size="2xl"
								className="flex-1 sm:flex-none"
								disabled={deleteCatalogMutation.isPending || !deleteCatalogOpen}
								onClick={(event) => {
									event.preventDefault();
									void handleDeleteCatalog();
								}}
							>
								<FilledIconTrashCan aria-hidden="true" />
								{deleteCatalogMutation.isPending
									? t(
											"components.portfolio.folder.delete.deleting",
											"Deleting...",
										)
									: t("components.portfolio.folder.delete.confirm", "Delete")}
							</AlertDialogAction>
						</AlertDialogFooter>
					</Surface>
				</AlertDialogContent>
			</AlertDialog>
		</>
	) : null;
}

function OpenedFolder({
	actions,
	filtersState,
	currentFolder,
	currentFolderPosts,
	posts,
	username,
	locale,
	pagination,
	canManageCatalogs,
	hasMorePosts,
	loadMore,
	managementDialogs,
}: {
	actions: PortfolioActions;
	filtersState: ReturnType<typeof usePortfolioFilters>;
	currentFolder: CatalogResponse;
	currentFolderPosts: PortfolioPostResponse[];
	posts: PortfolioPostResponse[];
	username?: string;
	locale: ReturnType<typeof getLocaleParam>;
	pagination?: PortfolioPaginationState;
	canManageCatalogs: boolean;
	hasMorePosts: boolean;
	loadMore: React.ReactElement | null;
	managementDialogs: React.ReactElement;
}) {
	const {
		t,
		folderMenu,
		addPostsOpen,
		setAddPostsOpen,
		addPostMutation,
		handlePostClick,
		managePost,
		handleRemovePostFromCatalog,
		managementDialog,
	} = actions;
	const {
		filteredPosts,
		filters,
		filterGroups,
		handleFilterChange,
		searchQuery,
		setSearchQuery,
		handleClearAll,
		hasSearchOrFilters,
	} = filtersState;
	const folderActions = canManageCatalogs ? (
		<div className="flex shrink-0 items-center">
			{folderMenu(currentFolder)}

			<AddFolderPostsModal
				open={addPostsOpen}
				onOpenChange={setAddPostsOpen}
				folderId={currentFolder.id}
				folderName={currentFolder.name}
				posts={posts}
				onAddPost={(postId) =>
					addPostMutation.mutateAsync({ postId, catalogId: currentFolder.id })
				}
			/>
			{managementDialogs}
		</div>
	) : undefined;

	return (
		<>
			<PortfolioFolderView
				folder={currentFolder}
				username={username ?? ""}
				locale={locale}
				postCount={hasMorePosts ? undefined : currentFolderPosts.length}
				isOwner={canManageCatalogs}
				actions={folderActions}
				isFiltered={hasSearchOrFilters}
				onClearFilters={handleClearAll}
				onAddPosts={
					canManageCatalogs &&
					posts.some(
						(post) => post.id && !post.catalogIds?.includes(currentFolder.id),
					)
						? () => setAddPostsOpen(true)
						: undefined
				}
				toolbar={
					<FilterBar
						data={currentFolderPosts}
						groups={filterGroups}
						values={filters}
						onFilterChange={handleFilterChange}
						searchQuery={searchQuery}
						onSearchChange={setSearchQuery}
						onClearAll={handleClearAll}
						searchPlaceholder={t(
							"components.portfolio.folder.filters.search_placeholder",
							"Search this folder...",
						)}
					/>
				}
			>
				{filteredPosts.length > 0 ? (
					<ProfileFeed
						pagination={pagination}
						posts={filteredPosts}
						onPostClick={handlePostClick}
						variant="portfolio"
						isOwner={canManageCatalogs}
						onManagePost={managePost}
						onRemoveFromCatalog={
							canManageCatalogs ? handleRemovePostFromCatalog : undefined
						}
					/>
				) : (
					(loadMore ?? undefined)
				)}
			</PortfolioFolderView>
			{managementDialog}
		</>
	);
}

function PortfolioCatalogs({
	filteredFolders,
	postsByCatalogId,
	hasMorePosts,
	locale,
	username,
	actions,
}: {
	filteredFolders: CatalogResponse[];
	postsByCatalogId: PostsByCatalog;
	hasMorePosts: boolean;
	locale: ReturnType<typeof getLocaleParam>;
	username?: string;
	actions: PortfolioActions;
}) {
	const { t, canManageCatalogs, folderMenu } = actions;
	return (
		<section
			aria-label={t(
				"components.portfolio.folder.catalogs",
				"Portfolio folders",
			)}
			className="min-w-0 lg:px-0 xl:px-4"
		>
			<PortfolioFolderStrip>
				{filteredFolders.map((folder) => {
					const catalogPosts = postsByCatalogId.get(folder.id) ?? [];
					const preview = getFolderPreview(folder, catalogPosts, hasMorePosts);

					return (
						// biome-ignore lint/a11y/useSemanticElements: This groups folder navigation and management controls, not form fields.
						<div
							key={folder.id}
							role="group"
							aria-label={folder.name}
							tabIndex={-1}
							className="group portfolio-folder-item relative"
						>
							<Link
								to="/{-$locale}/user/$username/$tab/folder/$folderSlug"
								params={{
									locale,
									username: username ?? "",
									tab: "portfolio",
									folderSlug: folder.id,
								}}
								className="block h-full cursor-inherit rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
							>
								<FolderCard
									folder={folder}
									fallbackCoverSrc={preview.coverSrc}
									coverPending={preview.coverPending}
									contentWarnings={preview.contentWarnings}
									itemCount={hasMorePosts ? undefined : catalogPosts.length}
								/>
							</Link>
							{canManageCatalogs && folderMenu(folder, true)}
						</div>
					);
				})}
			</PortfolioFolderStrip>
		</section>
	);
}
