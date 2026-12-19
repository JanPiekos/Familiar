import { forEachInOrder } from "@/lib/for-each-in-order";
import { IconFloppyDisk1 } from "@central-icons-react/round-filled-radius-3-stroke-2/IconFloppyDisk1";
import { IconCrossMedium } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconCrossMedium";
import { IconFolderDelete } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFolderDelete";
import { IconTrashCan } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTrashCan";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { CatalogResponse } from "@/api/portfolio/catalogs/catalog-types";
import type {
	PortfolioPostResponse,
	PortfolioVisibility,
	UpdatePortfolioPostRequest,
} from "@/api/portfolio/posts/post-types";
import { CreationDialogLayout } from "@/components/layout/creation-dialog-layout";
import { AlertDialog } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	InputGroup,
	InputGroupInput,
	InputGroupTextArea,
} from "@/components/ui/input-group";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	useAddPortfolioPostToCatalog,
	useDeletePortfolioPost,
	useRemovePortfolioPostFromCatalog,
	useUpdatePortfolioPost,
} from "@/hooks/portfolio/use-portfolio";
import { PostConfirmationContent } from "./post-confirmation-content";

export type PostManagementAction = "edit" | "move" | "delete" | "remove";

interface ManagementProps {
	post: PortfolioPostResponse;
	action: PostManagementAction;
	folders: CatalogResponse[];
	folder?: CatalogResponse;
	onClose: () => void;
}

function usePostManagement({ post, action, folder }: ManagementProps) {
	const { t } = useTranslation();
	const id = useId();
	const [title, setTitle] = useState(post.title ?? "");
	const [description, setDescription] = useState(post.description ?? "");
	const [visibility, setVisibility] = useState<PortfolioVisibility>(
		post.visibility ?? "PUBLIC",
	);
	const [destination, setDestination] = useState("");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [open, setOpen] = useState(true);
	const mounted = useRef(false);
	const returnFocus = useRef<HTMLElement | null>(null);
	const lock = useRef(false);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);
	// Remember completed membership requests so retrying a partial move is safe.
	const [memberships, setMemberships] = useState(
		() => new Set(post.catalogIds ?? []),
	);
	const update = useUpdatePortfolioPost();
	const remove = useDeletePortfolioPost();
	const addToFolder = useAddPortfolioPostToCatalog();
	const removeFromFolder = useRemovePortfolioPostFromCatalog();
	const isConfirmation = action === "delete" || action === "remove";
	const confirmationPrefix = `components.portfolio.post.${action === "remove" ? "remove_from_folder" : "delete"}`;
	const changed = hasPostChanges({
		action,
		post,
		title,
		description,
		visibility,
		destination,
		memberships,
	});
	const finish = () => setOpen(false);
	const close = () => {
		if (!lock.current) finish();
	};
	const save = async () => {
		if (
			lock.current ||
			!open ||
			!post.id ||
			(action === "remove" && !folder?.id) ||
			(!isConfirmation && !changed) ||
			(action === "edit" && !title.trim())
		)
			return;
		lock.current = true;
		setBusy(true);
		setError("");
		const savedFolders = new Set(memberships);
		try {
			if (action === "delete") await remove.mutateAsync(post.id);
			else if (action === "remove" && folder) {
				await removeFromFolder.mutateAsync({
					postId: post.id,
					catalogId: folder.id,
				});
			} else if (action === "edit") {
				const data: UpdatePortfolioPostRequest = {};
				if (title.trim() !== (post.title ?? "").trim())
					data.title = title.trim();
				if (description !== (post.description ?? ""))
					data.description = description;
				if (visibility !== (post.visibility ?? "PUBLIC"))
					data.visibility = visibility;
				await update.mutateAsync({
					postId: post.id,
					data,
				});
			} else {
				// Keep the post in at least one folder if a later removal fails.
				if (!savedFolders.has(destination)) {
					await addToFolder.mutateAsync({
						postId: post.id,
						catalogId: destination,
					});
					savedFolders.add(destination);
				}
				const postId = post.id;
				await forEachInOrder([...savedFolders], async (catalogId) => {
					if (catalogId === destination) return;
					await removeFromFolder.mutateAsync({ postId, catalogId });
					savedFolders.delete(catalogId);
				});
			}
			toast.success(
				t(
					isConfirmation
						? `${confirmationPrefix}.success`
						: `components.portfolio.post.manage.${action}_success`,
				),
			);
			finish();
		} catch {
			if (action === "move") setMemberships(savedFolders);
			setError(
				t(
					isConfirmation
						? `${confirmationPrefix}.error`
						: action === "move" && savedFolders.has(destination)
							? "components.portfolio.post.manage.move_partial"
							: "components.portfolio.post.manage.save_error",
				),
			);
		} finally {
			lock.current = false;
			setBusy(false);
		}
	};
	return {
		open,
		close,
		busy,
		changed,
		mounted,
		returnFocus,
		save,
		id,
		title,
		setTitle,
		description,
		setDescription,
		visibility,
		setVisibility,
		destination,
		setDestination,
		error,
		isConfirmation,
		confirmationPrefix,
	};
}

function hasPostChanges({
	action,
	post,
	title,
	description,
	visibility,
	destination,
	memberships,
}: {
	action: PostManagementAction;
	post: PortfolioPostResponse;
	title: string;
	description: string;
	visibility: string;
	destination: string;
	memberships: Set<string>;
}) {
	const changed =
		action === "edit"
			? title.trim() !== (post.title ?? "").trim() ||
				description !== (post.description ?? "") ||
				visibility !== (post.visibility ?? "PUBLIC")
			: Boolean(destination) &&
				(!memberships.has(destination) || memberships.size !== 1);
	return changed;
}

export function PostManagementDialog(props: ManagementProps) {
	const { post, action, folders, onClose } = props;
	const { t } = useTranslation();
	const state = usePostManagement(props);
	if (state.isConfirmation)
		return <PostConfirmationDialog {...props} state={state} />;
	const {
		open,
		close,
		busy,
		changed,
		mounted,
		save,
		id,
		title,
		setTitle,
		description,
		setDescription,
		visibility,
		setVisibility,
		destination,
		setDestination,
		error,
	} = state;
	const errorMessage = error ? (
		<p role="alert" className="text-sm text-destructive">
			{error}
		</p>
	) : null;
	return (
		<CreationDialogLayout
			open={open}
			onCloseAutoFocus={() => {
				if (!open && mounted.current) onClose();
			}}
			onOpenChange={(open) => {
				if (!open) close();
			}}
			title={t(`components.portfolio.post.manage.${action}`)}
			description={t(`components.portfolio.post.manage.${action}_description`)}
			isBusy={busy}
			className="max-w-lg sm:max-w-lg"
			footer={
				<div className="flex justify-end gap-2 p-4 sm:px-6">
					<Button size="2xl" variant="outline" disabled={busy} onClick={close}>
						<IconCrossMedium aria-hidden="true" />
						{t("ui.cancel")}
					</Button>
					<Button
						size="2xl"
						type="submit"
						form={id}
						disabled={
							busy ||
							!changed ||
							!post.id ||
							(action === "edit" && !title.trim())
						}
					>
						<IconFloppyDisk1 aria-hidden="true" />
						{t(
							busy
								? "ui.saving"
								: action === "move"
									? "components.portfolio.post.manage.move"
									: "ui.save_changes",
						)}
					</Button>
				</div>
			}
		>
			<form
				id={id}
				className="space-y-5 p-5 sm:p-6"
				onSubmit={(event) => {
					event.preventDefault();
					void save();
				}}
			>
				<fieldset disabled={busy} className="space-y-5">
					<legend className="sr-only">
						{t(`components.portfolio.post.manage.${action}`)}
					</legend>
					{action === "edit" ? (
						<>
							<div className="space-y-2">
								<label htmlFor={`${id}-title`} className="text-sm font-medium">
									{t("components.portfolio.post.create.fields.title")}
								</label>
								<InputGroup>
									<InputGroupInput
										id={`${id}-title`}
										value={title}
										maxLength={100}
										required
										onChange={(event) => setTitle(event.target.value)}
									/>
								</InputGroup>
							</div>
							<div className="space-y-2">
								<label
									htmlFor={`${id}-description`}
									className="text-sm font-medium"
								>
									{t("components.portfolio.post.create.fields.description")}
								</label>
								<InputGroup className="rounded-2xl">
									<InputGroupTextArea
										id={`${id}-description`}
										maxLength={4000}
										value={description}
										className="min-h-28"
										onChange={(event) => setDescription(event.target.value)}
									/>
								</InputGroup>
							</div>
							<div className="space-y-2">
								<label
									htmlFor={`${id}-visibility`}
									className="text-sm font-medium"
								>
									{t("components.portfolio.post.create.fields.visibility")}
								</label>
								<Select
									value={visibility}
									onValueChange={(value) =>
										setVisibility(value as PortfolioVisibility)
									}
								>
									<SelectTrigger id={`${id}-visibility`} className="w-full">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{(["PUBLIC", "PRIVATE"] as const).map((value) => (
											<SelectItem key={value} value={value}>
												{t(
													`components.portfolio.post.create.visibility.${value.toLowerCase()}`,
												)}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						</>
					) : folders.length ? (
						<div className="space-y-2">
							<label htmlFor={`${id}-folder`} className="text-sm font-medium">
								{t("components.portfolio.post.manage.destination")}
							</label>
							<Select value={destination} onValueChange={setDestination}>
								<SelectTrigger id={`${id}-folder`} className="w-full">
									<SelectValue
										placeholder={t(
											"components.portfolio.post.manage.choose_folder",
										)}
									/>
								</SelectTrigger>
								<SelectContent>
									{folders.map((folder) => (
										<SelectItem key={folder.id} value={folder.id}>
											{folder.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					) : (
						<p className="text-sm text-muted-foreground">
							{t("components.portfolio.post.manage.no_folders")}
						</p>
					)}
				</fieldset>
				{errorMessage}
			</form>
		</CreationDialogLayout>
	);
}

function PostConfirmationDialog({
	post,
	action,
	folder,
	onClose,
	state,
}: ManagementProps & { state: ReturnType<typeof usePostManagement> }) {
	const { t } = useTranslation();
	const {
		open,
		close,
		busy,
		mounted,
		returnFocus,
		save,
		error,
		confirmationPrefix,
	} = state;
	const ConfirmationIcon =
		action === "remove" ? IconFolderDelete : IconTrashCan;
	const errorMessage = error ? (
		<p role="alert" className="text-sm text-destructive">
			{error}
		</p>
	) : null;
	return (
		<AlertDialog
			open={open}
			onOpenChange={(open) => {
				if (!open) close();
			}}
		>
			<PostConfirmationContent
				title={t(`${confirmationPrefix}.title`)}
				description={t(`${confirmationPrefix}.description`, {
					folder: folder?.name,
				})}
				postTitle={post.title}
				icon={<ConfirmationIcon className="size-5" />}
				error={errorMessage}
				disabled={busy || !open}
				confirmDisabled={!post.id || (action === "remove" && !folder?.id)}
				confirmText={t(
					busy
						? `${confirmationPrefix}.${action === "remove" ? "removing" : "deleting"}`
						: `${confirmationPrefix}.confirm`,
				)}
				onConfirm={() => {
					void save();
				}}
				onOpenAutoFocus={() => {
					returnFocus.current =
						document.activeElement instanceof HTMLElement
							? document.activeElement
							: null;
				}}
				onCloseAutoFocus={(event) => {
					if (open || !mounted.current) return;
					event.preventDefault();
					if (returnFocus.current?.isConnected)
						returnFocus.current.focus({ preventScroll: true });
					// Radix removes the content only after its exit animation ends.
					onClose();
				}}
			/>
		</AlertDialog>
	);
}
