import { IconBookmarkPlus } from "@central-icons-react/round-outlined-radius-3-stroke-2/IconBookmarkPlus";

export function getBookmarkActionIcon(bookmarked: boolean) {
	return bookmarked ? BookmarkMinus : BookmarkPlus;
}

function BookmarkPlus({ className }: { className?: string }) {
	return <IconBookmarkPlus aria-hidden="true" mode="raw" className={className} />;
}

function BookmarkMinus({ className }: { className?: string }) {
	// BookmarkRemove uses a slash. Cut a minus out of the solid shape on any background.
	return (
		<svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
			<path
				fill="currentColor"
				fillRule="evenodd"
				d="M8 2a4 4 0 0 0-4 4v14a2 2 0 0 0 3.15 1.64l3.7-2.6a2 2 0 0 1 2.3 0l3.7 2.6A2 2 0 0 0 20 20V6a4 4 0 0 0-4-4H8ZM9 9a1 1 0 0 0 0 2h6a1 1 0 0 0 0-2H9Z"
			/>
		</svg>
	);
}
