import { useImageSource } from "@/hooks/use-image-source";
import { folderImage, mediaPreview } from "@/api/media/preview";
import type { CatalogResponse } from "@/api/portfolio/catalogs/catalog-types";
import { ContentWarningOverlay } from "@/components/layout/content-warning-overlay";
import { Badge } from "@/components/ui/badge";
import {
	folderIcons,
	type FolderAppearance,
	useFolderAppearance,
} from "@/lib/folder-icons";
import { cn } from "@/lib/utils";
import { FolderCardArtwork } from "./folder-artwork";

export interface FolderCoverPreview {
	coverPending?: boolean;
	coverSrc?: string;
	contentWarnings: string[];
}

interface FolderCardProps {
	folder: CatalogResponse;
	appearance?: FolderAppearance;
	className?: string;
	fallbackCoverSrc?: string;
	coverPending?: boolean;
	itemCount?: number;
	/** Warnings for the displayed cover, or folder warnings when its source is unknown. */
	contentWarnings: string[];
}

export function FolderCard({
	folder,
	appearance,
	className,
	fallbackCoverSrc,
	coverPending,
	itemCount,
	contentWarnings,
}: FolderCardProps) {
	const { name, description, thumbnail, fullSize } = folder;
	const coverSrc = coverPending
		? undefined
		: (folderImage(fullSize, thumbnail) ?? fallbackCoverSrc);
	const image = useImageSource(
		coverSrc,
		fullSize?.id ? mediaPreview(fullSize.id, 1024) : undefined,
	);
	const savedAppearance = useFolderAppearance(folder.id);
	const { icon: iconId, color } = appearance ?? savedAppearance;
	const TabIcon = folderIcons[iconId];

	return (
		<article
			className={cn("group flex h-full min-w-0 flex-col gap-3", className)}
		>
			<FolderCardArtwork
				color={color}
				tabIcon={<TabIcon data-folder-icon={iconId} className="size-6" />}
			>
				<ContentWarningOverlay
					warnings={contentWarnings}
					variant="folder"
					hasMedia={Boolean(coverSrc)}
					showHideButton={false}
					className="pointer-events-none size-full"
				>
					{coverSrc && (
						<img
							{...image}
							alt=""
							loading="lazy"
							decoding="async"
							draggable={false}
							className="size-full object-cover"
						/>
					)}
				</ContentWarningOverlay>
				{typeof itemCount === "number" ? (
					<Badge
						size="sm"
						className="absolute right-2 bottom-2 z-20 shrink-0 border border-border/60 bg-background/90 text-foreground tabular-nums shadow-sm backdrop-blur-md"
					>
						{itemCount}
					</Badge>
				) : null}
			</FolderCardArtwork>
			<div className="min-w-0 space-y-1 px-0.5">
				<h3 className="line-clamp-2 wrap-break-word text-sm leading-snug font-semibold text-foreground">
					{name}
				</h3>
				{description ? (
					<p className="line-clamp-2 wrap-break-word text-xs leading-relaxed text-muted-foreground">
						{description}
					</p>
				) : null}
			</div>
		</article>
	);
}
