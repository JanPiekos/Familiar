import { IconTrashCan } from "@central-icons-react/round-filled-radius-3-stroke-2/IconTrashCan";
import { IconFolderDelete } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconFolderDelete";
import { IconImages } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconImages";
import type { ReactNode } from "react";
import { postPreview } from "@/api/media/preview";
import type { PortfolioPostResponse } from "@/api/portfolio/posts/post-types";
import {
	ConfirmDialog,
	type ConfirmDialogProps,
	ConfirmTarget,
} from "@/components/layout/confirm-dialog";

export function PostTarget({ post }: { post: PortfolioPostResponse }) {
	const first = post.images?.[0];
	if (!post.title) return null;
	return (
		<ConfirmTarget
			name={post.title}
			icon={<IconImages className="size-5" />}
			image={
				post.contentWarnings?.length
					? undefined
					: first?.thumbnail?.path || postPreview(first)
			}
		/>
	);
}

export function PostConfirmation({
	post,
	removeFromFolder,
	error,
	...props
}: ConfirmDialogProps & {
	post?: PortfolioPostResponse;
	removeFromFolder?: boolean;
	error?: ReactNode;
}) {
	return (
		<ConfirmDialog
			{...props}
			confirmIcon={
				removeFromFolder ? (
					<IconFolderDelete aria-hidden="true" />
				) : (
					<IconTrashCan aria-hidden="true" />
				)
			}
		>
			{post && <PostTarget post={post} />}
			{error}
		</ConfirmDialog>
	);
}
