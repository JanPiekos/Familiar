import { useMinuteClock } from "@/hooks/use-minute-clock";
import { formatTimestamp } from "@/lib/formatters";
import { IconSend } from "@central-icons-react/round-filled-radius-3-stroke-2/IconSend";
import { IconDotGrid1x3Horizontal } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconDotGrid1x3Horizontal";
import { IconPencil } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconPencil";
import { IconTrashCan } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconTrashCan";
import { ScrollShadow } from "@heroui/react";
import {
	useInfiniteQuery,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { Link, useHydrated } from "@tanstack/react-router";
import { type Ref, useImperativeHandle, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
	createComment,
	deleteComment,
	editComment,
	listComments,
	type PostComment,
} from "@/api/portfolio/posts/engagement";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { UserIdentityContent } from "@/components/layout/profile/user";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useUserById } from "@/hooks/user/use-user";
import { localizePath } from "@/lib/i18n";
import { activityTime } from "@/lib/notification-groups";
import { useAuth } from "@/providers/auth";

type Target = { action: "reply" | "edit" | "delete"; row: PostComment };
type ListProps = {
	now: Date | null;
	postId: string;
	parent?: string;
	select: (target: Target) => void;
};
function CommentAuthor({ id }: { id?: string }) {
	const { user } = useAuth();
	const { t, i18n } = useTranslation();
	const own = user && user.userId === id;
	const { user: profile, isPending } = useUserById(own ? "" : (id ?? ""));
	const author = own ? user : profile;
	if (author?.username) {
		return (
			<Link
				className="group/author flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:ring-2"
				to={localizePath(
					`/user/${encodeURIComponent(author.username)}`,
					i18n.language,
				)}
				preload={false}
			>
				<UserIdentityContent user={author} avatarSize="sm" />
			</Link>
		);
	}
	if (isPending && id && !own) {
		return (
			<div className="flex h-9 items-center gap-2.5" aria-hidden="true">
				<Skeleton className="size-8 rounded-full" />
				<Skeleton className="h-3 w-24 rounded-full" />
			</div>
		);
	}
	return (
		<span className="text-sm text-muted-foreground">{t("ui.unknown")}</span>
	);
}

function Row({
	row,
	now,
	select,
}: {
	row: PostComment;
	now: Date | null;
	select: ListProps["select"];
}) {
	const { t, i18n } = useTranslation();
	const { user } = useAuth();
	const [expanded, setExpanded] = useState(false);
	const hasReplies = !!row.replyCount && !row.parentCommentId;
	const editing = useRef(false);
	return (
		<li className="min-w-0 py-4 last:pb-0">
			{row.deleted ? (
				<p className="text-sm italic text-muted-foreground">
					{t("community.deleted")}
				</p>
			) : (
				<>
					<div className="flex min-w-0 items-center gap-2">
						<CommentAuthor id={row.authorId} />
						{user && user.userId === row.authorId && (
							<DropdownMenu modal={false}>
								<DropdownMenuTrigger asChild>
									<Button
										type="button"
										className="ms-auto text-muted-foreground"
										size="icon"
										variant="ghost"
										aria-label={t("community.commentOptions")}
									>
										<IconDotGrid1x3Horizontal />
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent
									align="end"
									onCloseAutoFocus={(event) => {
										if (editing.current) event.preventDefault();
										editing.current = false;
									}}
								>
									<DropdownMenuItem
										onSelect={() => {
											editing.current = true;
											select({ action: "edit", row });
										}}
									>
										<IconPencil />
										{t("ui.edit")}
									</DropdownMenuItem>
									<DropdownMenuItem
										variant="destructive"
										onSelect={() => select({ action: "delete", row })}
									>
										<IconTrashCan />
										{t("ui.delete")}
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						)}
					</div>
					<p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed wrap-anywhere">
						{row.text}
					</p>
				</>
			)}
			<div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
				{!row.deleted && (
					<time
						dateTime={row.createdAt}
						title={formatTimestamp(row.createdAt, i18n.language)}
					>
						{now
							? activityTime(row.createdAt, now, i18n.language)
							: row.createdAt}
						{row.editedAt && ` · ${t("community.edited")}`}
					</time>
				)}
				{user && !row.deleted && (
					<Button
						type="button"
						size="sm"
						className="-mx-1.5 px-1.5 text-xs font-medium text-foreground"
						variant="ghost"
						onClick={() => {
							setExpanded(true);
							select({ action: "reply", row });
						}}
					>
						{t("community.reply")}
					</Button>
				)}
				{hasReplies && (
					<Button
						type="button"
						variant="secondary"
						size="sm"
						className="text-xs"
						aria-expanded={expanded}
						onClick={() => setExpanded(!expanded)}
					>
						{t("community.replies", { count: row.replyCount })}
					</Button>
				)}
			</div>
			{expanded && hasReplies && (
				<div className="ms-3.5 border-s-2 ps-4">
					<CommentList
						now={now}
						postId={row.postId}
						parent={row.id}
						select={select}
					/>
				</div>
			)}
		</li>
	);
}
function CommentList({ postId, parent, select, now }: ListProps) {
	const { t } = useTranslation();
	const { user } = useAuth();
	const query = useInfiniteQuery({
		queryKey: ["comments", postId, user?.userId, parent],
		initialPageParam: 0,
		queryFn: ({ pageParam }) => listComments(postId, pageParam, parent),
		getNextPageParam: (page) => (page.last ? undefined : page.number + 1),
		retry: false,
	});
	const rows = query.data?.pages.flatMap((page) => page.content) ?? [];
	if (query.isPending)
		return (
			<p className="py-4 text-sm text-muted-foreground">{t("ui.loading")}</p>
		);
	return (
		<>
			<ul className="divide-y">
				{rows.map((row) => (
					<Row now={now} key={row.id} row={row} select={select} />
				))}
			</ul>
			{!rows.length && !query.error && (
				<p className="py-6 text-center text-sm text-muted-foreground">
					{t("community.emptyComments")}
				</p>
			)}
			{query.error ? (
				<div
					role="alert"
					className="flex flex-wrap items-center justify-between gap-2 py-4 text-sm text-muted-foreground"
				>
					{t("community.commentsError")}
					<Button
						variant="secondary"
						disabled={query.isFetching}
						onClick={() =>
							void (query.isFetchNextPageError
								? query.fetchNextPage()
								: query.refetch())
						}
					>
						{t("community.retry")}
					</Button>
				</div>
			) : (
				query.hasNextPage && (
					<Button
						variant="secondary"
						disabled={query.isFetchingNextPage}
						onClick={() => void query.fetchNextPage()}
					>
						{t("community.load")}
					</Button>
				)
			)}
		</>
	);
}
type ComposerHandle = {
	select: ListProps["select"];
	focus: () => void;
};

// The thread scrolls independently of its composer. Keep drafts local to the
// form so typing doesn't re-render the gallery or every comment.
export function usePostComments(postId: string) {
	const input = useRef<ComposerHandle>(null);
	const now = useMinuteClock();
	const hydrated = useHydrated();
	return {
		list: (
			<CommentList
				key={postId}
				now={hydrated ? now : null}
				postId={postId}
				select={(target) => input.current?.select(target)}
			/>
		),
		composer: <CommentComposer key={postId} postId={postId} ref={input} />,
		focus: () => input.current?.focus(),
	};
}

function CommentComposer({
	postId,
	ref,
}: {
	postId: string;
	ref: Ref<ComposerHandle>;
}) {
	const { t } = useTranslation();
	const { user } = useAuth();
	const input = useRef<HTMLTextAreaElement>(null);
	const [target, setTarget] = useState<Target>();
	const [draft, setDraft] = useState("");
	const [pendingDelete, setPendingDelete] = useState<PostComment>();
	const client = useQueryClient();
	const save = useMutation({
		mutationFn: async () => {
			if (pendingDelete) await deleteComment(pendingDelete.id);
			else if (target?.action === "edit")
				await editComment(target.row.id, draft);
			else await createComment(postId, draft, target?.row.id);
		},
		onSuccess: async () => {
			if (!pendingDelete || pendingDelete.id === target?.row.id) {
				setDraft("");
				setTarget(undefined);
			}
			setPendingDelete(undefined);
			await Promise.all(
				[
					["comments", postId],
					["portfolio"],
					["profile-content"],
					["bookmarks"],
				].map((queryKey) => client.invalidateQueries({ queryKey })),
			);
		},
		onError: () => toast.error(t("community.failed")),
	});
	function focus() {
		input.current?.focus({ preventScroll: true });
	}
	function select(next: Target) {
		if (save.isPending) return;
		if (next.action === "delete") {
			setPendingDelete(next.row);
			return;
		}
		setTarget(next);
		setDraft(next.action === "edit" ? (next.row.text ?? "") : "");
		focus();
	}
	useImperativeHandle(ref, () => ({ focus, select }));
	const form = user && (
		<form
			className="grid min-w-0 gap-2"
			onSubmit={(e) => {
				e.preventDefault();
				if (!save.isPending && draft.trim() && !pendingDelete) save.mutate();
			}}
		>
			{target && (
				<div className="flex min-w-0 items-center gap-2 text-sm">
					<span className="truncate">
						{t(target.action === "edit" ? "ui.edit" : "community.reply")} ·{" "}
						{target.row.text}
					</span>
					<Button
						type="button"
						className="ms-auto"
						size="sm"
						variant="ghost"
						onClick={() => {
							setTarget(undefined);
							setDraft("");
						}}
					>
						{t("ui.cancel")}
					</Button>
				</div>
			)}
			<div className="flex min-w-0 items-end gap-1 rounded-3xl bg-input p-1 focus-within:ring-2 focus-within:ring-ring/50">
				<Textarea
					ref={input}
					rows={1}
					className="max-h-[min(8rem,18dvh)] min-h-10 min-w-0 flex-1 rounded-none border-none bg-transparent px-3 py-2.5 leading-5 shadow-none focus-visible:ring-0"
					maxLength={2000}
					disabled={save.isPending}
					value={draft}
					aria-label={t("community.comment")}
					placeholder={t("community.comment")}
					onChange={(event) => setDraft(event.target.value)}
				/>
				<Button
					type="submit"
					size="icon-xl"
					className="rounded-full"
					disabled={!draft.trim() || save.isPending}
					aria-label={t("community.send")}
				>
					<IconSend />
				</Button>
			</div>
		</form>
	);
	const confirmation = (
		<ConfirmDialog
			open={!!pendingDelete}
			onOpenChange={(open) => {
				if (!open) setPendingDelete(undefined);
			}}
			isPending={save.isPending}
			onConfirm={() => save.mutate()}
			title={t("community.commentRemove")}
			description={t("community.commentHint")}
			confirmText={t("ui.delete")}
		/>
	);

	return (
		<>
			{form}
			{confirmation}
		</>
	);
}

export function PostComments({
	postId,
	onClose,
}: {
	postId: string;
	onClose: () => void;
}) {
	const { t } = useTranslation();
	const { user } = useAuth();
	const { list, composer } = usePostComments(postId);
	return (
		<Dialog
			open
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			<DialogContent
				aria-describedby={undefined}
				className="flex max-h-[85dvh] flex-col gap-0 overflow-hidden rounded-3xl p-0"
			>
				<DialogTitle className="border-b px-5 py-5">
					{t("community.comments")}
				</DialogTitle>
				<ScrollShadow
					size={24}
					className="min-h-0 overscroll-contain px-5 pb-4"
				>
					{list}
				</ScrollShadow>
				{user && <div className="shrink-0 border-t p-4">{composer}</div>}
			</DialogContent>
		</Dialog>
	);
}
